# 蒸馏你自己（Distill Yourself）

用 100 个问题把自己蒸馏成一个会对话的数字分身，并生成可分享的链接。

## 本地运行

1. `npm install`
2. 复制 `.env.example` 为 `.env`，填入 `DEEPSEEK_API_KEY`
3. `npx prisma migrate dev`
4. `npm run dev`，打开 http://localhost:3000

## 技术栈

Next.js · TypeScript · Tailwind · Prisma + SQLite · DeepSeek（服务端调用，`deepseek-v4-pro` 蒸馏 / `deepseek-v4-flash` 对话）

## 测试

`npm run test`
