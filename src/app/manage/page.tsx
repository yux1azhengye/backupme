'use client';

import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

interface Meta {
  id: string;
  displayName: string;
  status: 'answering' | 'completed';
  answeredCount: number;
  total: number;
  publicId: string;
}

const DISTILL_STEPS = [
  '整理 100 题回答',
  '提炼说话风格与记忆',
  '生成 Persona 文档',
  '写入分身档案',
];

function ManageInner() {
  const router = useRouter();
  const sp = useSearchParams();
  const id = sp.get('id') ?? '';
  const token = sp.get('token') ?? '';

  const [meta, setMeta] = useState<Meta | null>(null);
  const [distilling, setDistilling] = useState(false);
  const [distillStep, setDistillStep] = useState(0);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [easterEggTrigger, setEasterEggTrigger] = useState('');
  const [easterEggReply, setEasterEggReply] = useState('');
  const stepTimer = useRef<ReturnType<typeof setInterval> | null>(null);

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

  useEffect(() => {
    if (!distilling) {
      if (stepTimer.current) clearInterval(stepTimer.current);
      setDistillStep(0);
      return;
    }
    setDistillStep(0);
    stepTimer.current = setInterval(() => {
      setDistillStep((s) => Math.min(s + 1, DISTILL_STEPS.length - 1));
    }, 8000);
    return () => {
      if (stepTimer.current) clearInterval(stepTimer.current);
    };
  }, [distilling]);

  async function distill() {
    setDistilling(true);
    setError('');
    const res = await fetch(`/api/persona/${id}/distill`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        token,
        easterEggTrigger: easterEggTrigger.trim() || undefined,
        easterEggReply: easterEggReply.trim() || undefined,
      }),
    });
    setDistilling(false);
    if (res.ok) load();
    else {
      const data = await res.json().catch(() => ({}));
      const detail = data?.detail ? `（${data.detail}）` : '';
      setError((data?.error ?? '蒸馏失败，请稍后重试') + detail);
    }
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
    return (
      <main className="min-h-screen flex flex-col items-center justify-center text-neutral-400 gap-3">
        <div className="spinner" aria-hidden />
        <p>加载中…</p>
      </main>
    );
  }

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
      ) : distilling ? (
        <>
          <div className="mt-8 spinner mx-auto" aria-hidden />
          <p className="mt-6 text-neutral-600 font-medium">正在蒸馏你的分身…</p>
          <p className="mt-2 text-sm text-neutral-500">{DISTILL_STEPS[distillStep]}</p>
          <p className="mt-4 text-xs text-neutral-400">通常需要 1–3 分钟，请勿关闭页面</p>
          <div className="mt-6 w-full max-w-xs h-[3px] bg-neutral-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-[#1d1d1f] transition-all duration-700"
              style={{ width: `${((distillStep + 1) / DISTILL_STEPS.length) * 100}%` }}
            />
          </div>
        </>
      ) : readyToDistill ? (
        <>
          <p className="mt-6 text-neutral-500">100 题已答完，可以设置隐藏彩蛋并开始蒸馏。</p>
          <p className="mt-2 text-xs text-neutral-400 break-all">分享链接：{shareUrl()}</p>

          <div className="mt-8 w-full max-w-xs text-left space-y-3">
            <p className="text-sm font-medium text-neutral-700">隐藏彩蛋（可选）</p>
            <p className="text-xs text-neutral-400">
              熟人说出触发词时，分身会用你预设的话回应。不会写进公开档案摘要。
            </p>
            <input
              value={easterEggTrigger}
              onChange={(e) => setEasterEggTrigger(e.target.value)}
              placeholder="触发词，如：天王盖地虎"
              className="w-full rounded-2xl border border-neutral-200 px-4 py-3 text-sm outline-none focus:border-neutral-400"
            />
            <textarea
              value={easterEggReply}
              onChange={(e) => setEasterEggReply(e.target.value)}
              placeholder="触发后你要说的话"
              className="w-full min-h-[80px] rounded-2xl border border-neutral-200 px-4 py-3 text-sm outline-none focus:border-neutral-400 resize-none"
            />
          </div>

          {error && <p className="mt-3 text-sm text-red-500">{error}</p>}
          <button onClick={distill} disabled={distilling} className="btn-ink mt-8 w-full max-w-xs">
            生成分身
          </button>
        </>
      ) : (
        <>
          <p className="mt-6 text-neutral-500">
            已回答 {meta.answeredCount} / {meta.total} 题。每题自动保存，可随时继续。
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
