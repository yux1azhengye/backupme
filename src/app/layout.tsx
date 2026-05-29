import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: '蒸馏你自己',
  description: '用 100 个问题，提炼出一个能和别人对话的你。',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
