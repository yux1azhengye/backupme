'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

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

function AnswerInner() {
  const router = useRouter();
  const sp = useSearchParams();
  const id = sp.get('id') ?? '';
  const token = sp.get('token') ?? '';

  const [question, setQuestion] = useState<Question | null>(null);
  const [value, setValue] = useState('');
  const [count, setCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const loadNext = useCallback(async () => {
    setLoading(true);
    setValue('');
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
    setQuestion(data.question);
    setCount(data.question.index);
    setLoading(false);
  }, [id, token, router]);

  useEffect(() => {
    if (!id || !token) {
      router.push('/');
      return;
    }
    loadNext();
  }, [id, token, loadNext, router]);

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
      const data = await res.json();
      if (data.done) router.push(`/manage?id=${id}&token=${token}`);
      else loadNext();
    }
  }

  if (loading || !question) {
    return (
      <main className="min-h-screen flex items-center justify-center text-neutral-400">
        正在准备题目…
      </main>
    );
  }

  const progress = Math.round((count / 100) * 100);

  return (
    <main className="min-h-screen flex flex-col px-6 py-10 max-w-xl mx-auto w-full">
      <div className="flex justify-between text-xs text-neutral-400">
        <span>{DIM_LABEL[question.dimension] ?? question.dimension}</span>
        <span>{count} / 100</span>
      </div>
      <div className="mt-2 h-[3px] bg-neutral-100 rounded-full overflow-hidden">
        <div className="h-full bg-[#1d1d1f] transition-all" style={{ width: `${progress}%` }} />
      </div>

      <h2 className="mt-12 text-2xl font-semibold leading-relaxed tracking-tight">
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
          <button onClick={() => submit(value)} disabled={submitting} className="btn-ink mt-6 self-end px-8">
            {submitting ? '保存中…' : '下一题'}
          </button>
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
