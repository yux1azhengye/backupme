'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function Home() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function start() {
    if (!name.trim()) {
      setError('先给你的分身起个名字吧');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/persona', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ displayName: name.trim() }),
      });
      if (!res.ok) throw new Error('创建失败');
      const data = await res.json();
      localStorage.setItem('dy_creator', JSON.stringify({ id: data.id, token: data.creatorToken }));
      router.push(`/answer?id=${data.id}&token=${data.creatorToken}`);
    } catch (e) {
      setError((e as Error).message);
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-6 text-center">
      <h1 className="text-4xl font-semibold tracking-tight">蒸馏你自己</h1>
      <p className="mt-4 text-neutral-500 max-w-sm">
        用 100 个问题，提炼出一个能和别人对话的你。
      </p>

      <div className="mt-10 w-full max-w-sm">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="给分身起个名字（显示名）"
          className="w-full rounded-2xl border border-neutral-200 px-4 py-3 text-center
            outline-none focus:border-neutral-400 transition"
          onKeyDown={(e) => e.key === 'Enter' && start()}
        />
        {error && <p className="mt-3 text-sm text-red-500">{error}</p>}
        <button onClick={start} disabled={loading} className="btn-ink mt-5 w-full">
          {loading ? '正在创建…' : '开始蒸馏'}
        </button>
      </div>

      <p className="mt-8 text-xs text-neutral-400">
        已有分身？用你保存的创建者链接继续。
      </p>
    </main>
  );
}
