# 线上部署 Checklist

适用于 Linux 服务器（Ubuntu 22.04+ / Debian 12+）。域名示例：`distill.example.com`。

---

## 一、部署前检查

- [ ] 服务器已安装 **Node.js 20+**（`node -v`）
- [ ] 已准备域名 DNS 指向服务器公网 IP
- [ ] 已获取 **DeepSeek API Key**
- [ ] **不要**上传本地 `prisma/dev.db`、`.env`、`.next/`
- [ ] 代码已通过 `npm run test`（可选，建议在 CI 或本地跑过）

---

## 二、服务器初始化（一次性）

```bash
# 1. 系统依赖
sudo apt update
sudo apt install -y git nginx certbot python3-certbot-nginx

# 2. Node.js 20（若未安装，用 nvm 或 NodeSource）
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs

# 3. 应用目录与数据目录
sudo mkdir -p /opt/distill-yourself
sudo mkdir -p /var/lib/distill-yourself
sudo chown -R $USER:$USER /opt/distill-yourself /var/lib/distill-yourself
```

---

## 三、拉代码并构建

```bash
cd /opt/distill-yourself

# 克隆（或 rsync / scp 上传后解压）
git clone <你的仓库地址> .
# 若已有目录：git pull

npm ci
npx prisma generate
npx prisma migrate deploy
npm run build
```

---

## 四、环境变量

```bash
cp .env.example .env
chmod 600 .env
nano .env
```

生产 `.env` 示例：

```env
NODE_ENV=production

# SQLite 必须用绝对路径；目录需对运行用户可写
DATABASE_URL="file:/var/lib/distill-yourself/prod.db"

DEEPSEEK_API_KEY="sk-xxxxxxxx"

# 可选，默认值如下
DEEPSEEK_MODEL="deepseek-v4-pro"
DEEPSEEK_CHAT_MODEL="deepseek-v4-flash"
```

验证数据库可写：

```bash
touch /var/lib/distill-yourself/.write-test && rm /var/lib/distill-yourself/.write-test
```

---

## 五、systemd 守护进程

创建 `/etc/systemd/system/distill-yourself.service`：

```ini
[Unit]
Description=Distill Yourself (Next.js)
After=network.target

[Service]
Type=simple
User=www-data
Group=www-data
WorkingDirectory=/opt/distill-yourself
Environment=NODE_ENV=production
EnvironmentFile=/opt/distill-yourself/.env
ExecStart=/usr/bin/node /opt/distill-yourself/node_modules/next/dist/bin/next start -H 127.0.0.1 -p 3000
Restart=on-failure
RestartSec=5

# 蒸馏接口最长约 300s，对话流式约 120s
TimeoutStopSec=30

[Install]
WantedBy=multi-user.target
```

权限与启动：

```bash
# 让 www-data 能读代码、写数据库目录
sudo chown -R www-data:www-data /var/lib/distill-yourself
sudo chown -R www-data:www-data /opt/distill-yourself
sudo chmod 600 /opt/distill-yourself/.env

sudo systemctl daemon-reload
sudo systemctl enable distill-yourself
sudo systemctl start distill-yourself
sudo systemctl status distill-yourself

# 本机探活
curl -I http://127.0.0.1:3000
```

---

## 六、Nginx 反代 + HTTPS

创建 `/etc/nginx/sites-available/distill-yourself`：

```nginx
upstream distill_yourself {
    server 127.0.0.1:3000;
    keepalive 32;
}

server {
    listen 80;
    server_name distill.example.com;

    location / {
        return 301 https://$host$request_uri;
    }
}

server {
    listen 443 ssl http2;
    server_name distill.example.com;

    # certbot 会自动填充 ssl_certificate 行；首次可先注释 SSL 块用 HTTP 测通
    ssl_certificate     /etc/letsencrypt/live/distill.example.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/distill.example.com/privkey.pem;

    client_max_body_size 2m;

    location / {
        proxy_pass http://distill_yourself;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header Connection "";

        # 对话 API 为 text/plain 流式输出，必须关闭缓冲
        proxy_buffering off;
        proxy_cache off;
        chunked_transfer_encoding on;

        # 蒸馏 /api/persona/*/distill 最长约 300s
        proxy_connect_timeout 60s;
        proxy_send_timeout 360s;
        proxy_read_timeout 360s;
    }
}
```

启用站点并申请证书：

```bash
sudo ln -sf /etc/nginx/sites-available/distill-yourself /etc/nginx/sites-enabled/
sudo nginx -t

# 首次：先用 HTTP 80 跑通，再签证书
sudo certbot --nginx -d distill.example.com

sudo systemctl reload nginx
```

---

## 七、上线验证 Checklist

- [ ] 首页 `https://distill.example.com` 可打开
- [ ] 创建 persona → 答题 → **蒸馏**成功（约 1–5 分钟，观察 `journalctl -u distill-yourself -f`）
- [ ] 分享页 `/p/{slug}` 可访问
- [ ] 访客对话**逐字流式**输出（若整段才出现，检查 Nginx `proxy_buffering off`）
- [ ] 自定义 slug、彩蛋触发正常
- [ ] `sudo systemctl restart distill-yourself` 后服务自动恢复

---

## 八、更新发布流程

```bash
cd /opt/distill-yourself
git pull
npm ci
npx prisma generate
npx prisma migrate deploy   # 有新 migration 时执行
npm run build
sudo systemctl restart distill-yourself
```

---

## 九、SQLite 备份

应用运行中简单拷贝可能不一致，推荐：

```bash
# 方式 A：停服务后备份（最简单）
sudo systemctl stop distill-yourself
sudo cp /var/lib/distill-yourself/prod.db \
        /var/lib/distill-yourself/backups/prod-$(date +%F).db
sudo systemctl start distill-yourself

# 方式 B：在线备份（需安装 sqlite3）
sqlite3 /var/lib/distill-yourself/prod.db \
  ".backup '/var/lib/distill-yourself/backups/prod-$(date +%F).db'"
```

建议 cron 每日备份并保留 7–30 天。

---

## 十、常见问题

| 现象 | 排查 |
|------|------|
| 蒸馏 502 / 504 | Nginx `proxy_read_timeout` 是否 ≥ 360s；看 `journalctl -u distill-yourself` |
| 对话不流式、等很久才出字 | Nginx 是否 `proxy_buffering off` |
| Prisma 写库失败 | `DATABASE_URL` 是否绝对路径；`/var/lib/distill-yourself` 是否 www-data 可写 |
| `DEEPSEEK_API_KEY` 报错 | `.env` 权限与 `EnvironmentFile` 路径；重启 systemd |
| 构建失败缺 Prisma Client | 部署顺序：`prisma generate` → `migrate deploy` → `build` |

---

## 十一、可选：Caddy 替代 Nginx

若偏好自动 HTTPS，可用 Caddyfile：

```caddy
distill.example.com {
    reverse_proxy 127.0.0.1:3000 {
        flush_interval -1
        transport http {
            read_timeout 360s
            write_timeout 360s
        }
    }
}
```

`flush_interval -1` 等价于关闭对流式响应的缓冲。
