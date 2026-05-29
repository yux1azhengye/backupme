'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

interface Meta {
  id: string;
  displayName: string;
  status: 'answering' | 'completed';
  answeredCount: number;
  total: number;
  publicId: string;
}

function ManageInner() {
  const router = useRouter();
  const sp = useSearchParams();
  const id = sp.get('id') ?? '';
  const token = sp.get('token') ?? '';

  const [meta, setMeta] = useState<Meta | null>(null);
  const [distilling, setDistilling] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch(`/api/persona/${id}?token=${token}`);
    if (!res.ok) {
      router.push('/');
      return;
    }
    setMeta(await res.json());
  }, [id, token, router]);

  useEffect(() => {
    if (!id || !token) {
      router.push('/');
      return;
    }
    load();
  }, [id, token, load, router]);

  async function distill() {
    setDistilling(true);
    setError('');
    const res = await fetch(`/api/persona/${id}/distill`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token }),
    });
    setDistilling(false);
    if (res.ok) load();
    else setError((await res.json().catch(() => ({})))?.error ?? '蒸馏失败，请稍后重试');
  }

  function shareUrl() {
    return `${location.origin}/p/${meta?.publicId}`;
  }
  async function copy() {
    await navigator.clipboard.writeText(shareUrl());
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  if (!meta) {
    return <main className="min-h-screen flex items-center justify-center text-neutral-400">加载中…</main>;
  }

  // 答满 100 但尚未蒸馏
  const readyToDistill = meta.status === 'answering' && meta.answeredCount >= meta.total;

  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-6 text-center max-w-md mx-auto">
      <h1 className="text-2xl font-semibold tracking-tight">{meta.displayName}</h1>

      {meta.status === 'completed' ? (
        <>
          <div className="mt-6 w-24 h-24 rounded-full border-[3px] border-[#1d1d1f] flex items-center justify-center text-xl font-semibold">
            100
          </div>
          <p className="mt-4 text-neutral-500">「另一个你」已经准备好和别人对话了。</p>
          <button onClick={copy} className="btn-ink mt-8 w-full max-w-xs">
            {copied ? '已复制链接' : '复制分享链接'}
          </button>
          <button onClick={() => router.push(`/p/${meta.publicId}`)} className="btn-ghost mt-3 w-full max-w-xs">
            先和 TA 聊两句
          </button>
          <p className="mt-6 text-xs text-neutral-400 break-all">{shareUrl()}</p>
        </>
      ) : readyToDistill ? (
        <>
          <p className="mt-6 text-neutral-500">100 题已答完，开始蒸馏出你的分身。</p>
          {error && <p className="mt-3 text-sm text-red-500">{error}</p>}
          <button onClick={distill} disabled={distilling} className="btn-ink mt-8 w-full max-w-xs">
            {distilling ? '正在蒸馏…' : '生成分身'}
          </button>
        </>
      ) : (
        <>
          <p className="mt-6 text-neutral-500">
            已回答 {meta.answeredCount} / {meta.total} 题。
          </p>
          <button
            onClick={() => router.push(`/answer?id=${id}&token=${token}`)}
            className="btn-ink mt-8 w-full max-w-xs"
          >
            继续答题
          </button>
        </>
      )}

      <p className="mt-10 text-xs text-neutral-400 break-all">
        创建者专属链接（请保存）：{`${typeof window !== 'undefined' ? location.origin : ''}/manage?id=${id}&token=${token}`}
      </p>
    </main>
  );
}

export default function ManagePage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen flex items-center justify-center text-neutral-400">加载中…</main>
      }
    >
      <ManageInner />
    </Suspense>
  );
}
