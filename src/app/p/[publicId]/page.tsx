'use client';

import { useEffect, useRef, useState } from 'react';
import { useParams } from 'next/navigation';

interface Msg { role: 'user' | 'assistant'; content: string; }

function newSessionId(): string {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export default function ChatPage() {
  const params = useParams<{ publicId: string }>();
  const publicId = params.publicId;

  // 每次打开页面都是新会话（不用 localStorage，避免串台、带上次话题）
  const [sessionId] = useState(newSessionId);

  const [name, setName] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch(`/api/public/${publicId}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => {
        setName(d.displayName);
        setMessages([{ role: 'assistant', content: `嗨，我是${d.displayName}。想聊点什么都行。` }]);
      })
      .catch(() => setNotFound(true));
  }, [publicId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  function startNewChat() {
    window.location.reload();
  }

  async function send() {
    const text = input.trim();
    if (!text || sending) return;
    // 发给服务端的上下文 = 当前屏幕上已有、带内容的轮次（不含本条）
    const historyForApi = messages.filter((m) => m.content.trim());
    setInput('');
    setSending(true);
    setMessages((m) => [...m, { role: 'user', content: text }, { role: 'assistant', content: '' }]);

    try {
      const res = await fetch(`/api/chat/${publicId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId, message: text, history: historyForApi }),
      });
      if (!res.ok || !res.body) throw new Error();
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        setMessages((m) => {
          const copy = [...m];
          copy[copy.length - 1] = {
            role: 'assistant',
            content: copy[copy.length - 1].content + chunk,
          };
          return copy;
        });
      }
    } catch {
      setMessages((m) => {
        const copy = [...m];
        copy[copy.length - 1] = { role: 'assistant', content: '（我这会儿走神了，再说一次？）' };
        return copy;
      });
    } finally {
      setSending(false);
    }
  }

  if (notFound) {
    return (
      <main className="min-h-screen flex flex-col items-center justify-center text-neutral-400 px-6 text-center">
        <p>这个分身不存在，或还没蒸馏完成。</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen flex flex-col max-w-xl mx-auto w-full px-4">
      <header className="flex items-center gap-3 py-4 border-b border-neutral-100">
        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-neutral-200 to-neutral-400" />
        <div className="flex-1 min-w-0">
          <div className="font-semibold text-sm">{name ?? '…'}</div>
          <div className="text-xs text-neutral-400">由 100 个问题蒸馏而成</div>
        </div>
        <button
          type="button"
          onClick={startNewChat}
          className="text-xs text-neutral-500 border border-neutral-200 rounded-full px-3 py-1.5 hover:border-neutral-400 transition shrink-0"
        >
          新对话
        </button>
      </header>

      <div className="flex-1 overflow-y-auto py-4 flex flex-col gap-3">
        {messages.map((m, i) => (
          <div
            key={i}
            className={
              m.role === 'user'
                ? 'self-end bg-[#1d1d1f] text-white rounded-2xl rounded-br-md px-4 py-2.5 max-w-[78%]'
                : 'self-start bg-neutral-100 rounded-2xl rounded-bl-md px-4 py-2.5 max-w-[78%] whitespace-pre-wrap'
            }
          >
            {m.content || (m.role === 'assistant' && sending ? '…' : '')}
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      <div className="flex items-center gap-2 border border-neutral-200 rounded-full pl-5 pr-2 py-2 mb-4">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && send()}
          placeholder="说点什么…"
          className="flex-1 outline-none bg-transparent text-sm"
        />
        <button
          onClick={send}
          disabled={sending}
          className="w-9 h-9 rounded-full bg-[#1d1d1f] text-white flex items-center justify-center disabled:opacity-40"
        >
          ↑
        </button>
      </div>
    </main>
  );
}
