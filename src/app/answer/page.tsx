'use client';

import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { slotAt } from '@/lib/plan';

interface Question {
  index: number;
  kind: 'backbone' | 'followup';
  dimension: string;
  type: 'choice' | 'text';
  text: string;
  options?: string[];
  hint?: string;
  questionKey?: string;
}

const DIM_LABEL: Record<string, string> = {
  background: '基本背景', personality: '性格', values: '价值观', experiences: '人生经历',
  relationships: '人际关系', tastes: '喜好品味', voice: '说话风格', stances: '观点态度',
};

function draftKey(personaId: string, index: number) {
  return `dy_draft_${personaId}_${index}`;
}

function LoadingPanel({ mode }: { mode: 'backbone' | 'followup' | 'unknown' }) {
  const title =
    mode === 'followup'
      ? '正在根据你的回答想一个追问…'
      : mode === 'backbone'
        ? '加载下一题…'
        : '正在准备题目…';
  const hint =
    mode === 'followup'
      ? 'AI 在翻你刚才写的内容，通常几秒到半分钟'
      : '每答一题都会自动保存，可随时退出';

  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-6 text-center gap-4">
      <div className="spinner" aria-hidden />
      <p className="text-neutral-600 font-medium">{title}</p>
      <p className="text-xs text-neutral-400 max-w-xs">{hint}</p>
    </main>
  );
}

function AnswerInner() {
  const router = useRouter();
  const sp = useSearchParams();
  const id = sp.get('id') ?? '';
  const token = sp.get('token') ?? '';

  const [question, setQuestion] = useState<Question | null>(null);
  const [value, setValue] = useState('');
  const [count, setCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMode, setLoadingMode] = useState<'backbone' | 'followup' | 'unknown'>('unknown');
  const [submitting, setSubmitting] = useState(false);
  const [loadSlow, setLoadSlow] = useState(false);
  const slowTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const loadNext = useCallback(async () => {
    setLoading(true);
    setLoadSlow(false);
    setValue('');

    if (slowTimer.current) clearTimeout(slowTimer.current);
    slowTimer.current = setTimeout(() => setLoadSlow(true), 12_000);

    try {
      const metaRes = await fetch(`/api/persona/${id}?token=${token}`);
      if (!metaRes.ok) {
        router.push('/');
        return;
      }
      const meta = await metaRes.json();
      const upcoming = slotAt(meta.answeredCount);
      setLoadingMode(upcoming?.kind === 'followup' ? 'followup' : 'backbone');

      const res = await fetch(`/api/persona/${id}/next?token=${token}`);
      if (!res.ok) {
        router.push('/');
        return;
      }
      const data = await res.json();
      if (data.done) {
        router.push(`/manage?id=${id}&token=${token}`);
        return;
      }
      const q = data.question as Question;
      setQuestion(q);
      setCount(q.index);
      setLoadingMode(q.kind === 'followup' ? 'followup' : 'backbone');

      if (q.type === 'text' && typeof window !== 'undefined') {
        const saved = localStorage.getItem(draftKey(id, q.index));
        if (saved) setValue(saved);
      }
    } finally {
      if (slowTimer.current) clearTimeout(slowTimer.current);
      setLoading(false);
    }
  }, [id, token, router]);

  useEffect(() => {
    if (!id || !token) {
      router.push('/');
      return;
    }
    loadNext();
  }, [id, token, loadNext, router]);

  useEffect(() => {
    if (!question || question.type !== 'text' || !id) return;
    const key = draftKey(id, question.index);
    if (!value) {
      localStorage.removeItem(key);
      return;
    }
    localStorage.setItem(key, value);
  }, [value, question, id]);

  async function submit(answerText: string) {
    if (!question || !answerText.trim() || submitting) return;
    setSubmitting(true);
    const res = await fetch(`/api/persona/${id}/answer`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        token,
        index: question.index,
        kind: question.kind,
        dimension: question.dimension,
        questionKey: question.questionKey ?? null,
        questionText: question.text,
        type: question.type,
        answerText: answerText.trim(),
      }),
    });
    setSubmitting(false);
    if (res.ok) {
      if (question.type === 'text') {
        localStorage.removeItem(draftKey(id, question.index));
      }
      const data = await res.json();
      if (data.done) router.push(`/manage?id=${id}&token=${token}`);
      else loadNext();
    }
  }

  if (loading || !question) {
    return (
      <>
        <LoadingPanel mode={loadingMode} />
        {loadSlow && (
          <p className="fixed bottom-6 left-0 right-0 text-center text-xs text-amber-600 px-6">
            等待有点久？服务可能繁忙，请稍候或刷新页面（已保存的进度不会丢）。
          </p>
        )}
      </>
    );
  }

  const progress = Math.round(((count + 1) / 100) * 100);

  return (
    <main className="min-h-screen flex flex-col px-6 py-10 max-w-xl mx-auto w-full">
      <div className="flex justify-between text-xs text-neutral-400">
        <span>{DIM_LABEL[question.dimension] ?? question.dimension}</span>
        <span>{count + 1} / 100</span>
      </div>
      <div className="mt-2 h-[3px] bg-neutral-100 rounded-full overflow-hidden">
        <div className="h-full bg-[#1d1d1f] transition-all" style={{ width: `${progress}%` }} />
      </div>
      <p className="mt-2 text-xs text-neutral-400">每题自动保存 · 可随时退出，用创建者链接继续</p>

      {question.kind === 'followup' && (
        <p className="mt-4 text-xs text-neutral-500 bg-neutral-50 rounded-xl px-3 py-2">
          这是根据你前面回答生成的追问，怎么答都可以，越自然越好。
        </p>
      )}

      <h2 className="mt-8 text-2xl font-semibold leading-relaxed tracking-tight">
        {question.text}
      </h2>

      {question.type === 'text' ? (
        <>
          <textarea
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder={question.hint || '用你自己的话写…'}
            className="mt-6 flex-1 min-h-[160px] rounded-2xl border border-neutral-200 p-4
              outline-none focus:border-neutral-400 transition resize-none"
          />
          <div className="mt-6 flex gap-3 self-end">
            <button
              type="button"
              onClick={() => router.push(`/manage?id=${id}&token=${token}`)}
              className="btn-ghost px-6"
            >
              保存并退出
            </button>
            <button onClick={() => submit(value)} disabled={submitting} className="btn-ink px-8">
              {submitting ? '保存中…' : '下一题'}
            </button>
          </div>
        </>
      ) : (
        <div className="mt-8 flex flex-col gap-3">
          {question.options?.map((opt) => (
            <button
              key={opt}
              onClick={() => submit(opt)}
              disabled={submitting}
              className="text-left rounded-2xl border border-neutral-200 px-5 py-4
                hover:border-[#1d1d1f] hover:bg-neutral-50 transition"
            >
              {opt}
            </button>
          ))}
          <button
            type="button"
            onClick={() => router.push(`/manage?id=${id}&token=${token}`)}
            className="btn-ghost mt-2 self-center"
          >
            保存并退出
          </button>
        </div>
      )}
    </main>
  );
}

export default function AnswerPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen flex items-center justify-center text-neutral-400">加载中…</main>
      }
    >
      <AnswerInner />
    </Suspense>
  );
}
