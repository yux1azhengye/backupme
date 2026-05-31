# 蒸馏你自己（Distill Yourself）

用 100 个问题把自己蒸馏成一个会对话的数字分身，并生成可分享的链接。

## 生产部署

完整步骤见 **[DEPLOY.md](./DEPLOY.md)**（含 systemd、Nginx 流式反代、HTTPS、备份与排错）。

快速命令：

```bash
npm ci
npx prisma generate
npx prisma migrate deploy
npm run build
npm run start   # 生产建议用 systemd，见 DEPLOY.md
```

## 本地开发

1. `npm install`
2. 复制 `.env.example` 为 `.env`，填入 `DEEPSEEK_API_KEY`
3. `npx prisma migrate dev`
4. `npm run dev` → http://localhost:3000

## 技术栈

Next.js · TypeScript · Tailwind · Prisma + SQLite · DeepSeek（`deepseek-v4-pro` 蒸馏 / `deepseek-v4-flash` 对话）

## 测试

`npm run test`
