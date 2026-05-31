import { prisma } from '@/lib/prisma';
import { getLLMClient, type ChatMsg } from '@/lib/llm';
import { parseProfile, extractEasterEgg } from '@/lib/profile';
import { buildChatSystemPrompt, selectFewShotSamples } from '@/lib/prompts';
import type { Dimension } from '@/lib/types';

export const maxDuration = 120;

type Turn = { role: 'user' | 'assistant'; content: string };

async function persistMessage(
  personaId: string,
  sessionId: string,
  role: 'user' | 'assistant',
  content: string,
) {
  const text = content.trim();
  if (!text) return;
  await prisma.chatMessage.create({
    data: { personaId, sessionId, role, content: text },
  });
}

function parseClientHistory(raw: unknown): Turn[] {
  if (!Array.isArray(raw)) return [];
  const out: Turn[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const role = (item as { role?: string }).role;
    const content = (item as { content?: string }).content;
    if ((role !== 'user' && role !== 'assistant') || typeof content !== 'string') continue;
    const text = content.trim();
    if (!text) continue;
    out.push({ role, content: text });
  }
  return out;
}

function buildTurns(dbRows: { role: string; content: string }[], clientTurns: Turn[]): Turn[] {
  if (clientTurns.length > 0) return clientTurns;
  return dbRows
    .filter((m) => m.role === 'user' || m.role === 'assistant')
    .map((m) => ({ role: m.role as 'user' | 'assistant', content: m.content }));
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ publicId: string }> },
) {
  const { publicId } = await params;
  const body = await req.json().catch(() => ({}));
  const sessionId = (body?.sessionId ?? '').toString();
  const message = (body?.message ?? '').toString().trim();
  const clientHistory = parseClientHistory(body?.history);

  if (!sessionId || !message) {
    return new Response(JSON.stringify({ error: 'bad request' }), { status: 400 });
  }

  const persona = await prisma.persona.findUnique({ where: { publicId } });
  if (!persona || persona.status !== 'completed' || !persona.profile) {
    return new Response(JSON.stringify({ error: 'not found' }), { status: 404 });
  }

  const profile = parseProfile(persona.profile);

  const easterEgg =
    extractEasterEgg(profile) ??
    (persona.easterEggTrigger && persona.easterEggReply
      ? { trigger: persona.easterEggTrigger, reply: persona.easterEggReply }
      : null);

  let voiceSamples: { q: string; a: string }[] = [];
  try {
    const answerRows = await prisma.answer.findMany({
      where: { personaId: persona.id },
      orderBy: { order: 'asc' },
      select: { questionText: true, answerText: true, dimension: true, kind: true },
    });
    voiceSamples = selectFewShotSamples(
      answerRows.map((r) => ({
        q: r.questionText,
        a: r.answerText,
        dimension: r.dimension as Dimension,
        kind: r.kind,
      })),
    );
  } catch (e) {
    console.error('[chat] load voice samples failed', e);
  }

  // 先落库本条用户消息，再拉历史（同一会话内按时间顺序）
  try {
    await persistMessage(persona.id, sessionId, 'user', message);
  } catch (e) {
    console.error('[chat] persist user failed', e);
  }

  let dbRows: { role: string; content: string }[] = [];
  try {
    dbRows = await prisma.chatMessage.findMany({
      where: { personaId: persona.id, sessionId },
      orderBy: { createdAt: 'asc' },
      take: 40,
    });
  } catch (e) {
    console.error('[chat] load history failed', e);
  }

  const priorTurns = buildTurns(dbRows, clientHistory).filter((t) => t.content !== message);

  const messages: ChatMsg[] = [
    { role: 'system', content: buildChatSystemPrompt(persona.displayName, profile, voiceSamples, easterEgg) },
    ...priorTurns.map((t) => ({ role: t.role, content: t.content })),
    { role: 'user', content: message },
  ];

  const llm = getLLMClient();
  const encoder = new TextEncoder();
  let full = '';

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        for await (const chunk of llm.stream(messages)) {
          full += chunk;
          controller.enqueue(encoder.encode(chunk));
        }
        if (!full.trim()) {
          throw new Error('empty stream from DeepSeek');
        }
      } catch (e) {
        console.error('[chat] stream error', e);
        const fallback = '（我这会儿走神了，再说一次？）';
        if (full === '') controller.enqueue(encoder.encode(fallback));
        full = full || fallback;
      } finally {
        controller.close();
        try {
          await persistMessage(persona.id, sessionId, 'assistant', full);
        } catch (e) {
          console.error('[chat] persist assistant failed', e);
        }
      }
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}
