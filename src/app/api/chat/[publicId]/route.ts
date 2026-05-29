import { prisma } from '@/lib/prisma';
import { getLLMClient, type ChatMsg } from '@/lib/llm';
import { parseProfile } from '@/lib/profile';
import { buildChatSystemPrompt } from '@/lib/prompts';

export async function POST(
  req: Request,
  { params }: { params: Promise<{ publicId: string }> },
) {
  const { publicId } = await params;
  const body = await req.json().catch(() => ({}));
  const sessionId = (body?.sessionId ?? '').toString();
  const message = (body?.message ?? '').toString().trim();

  if (!sessionId || !message) {
    return new Response(JSON.stringify({ error: 'bad request' }), { status: 400 });
  }

  const persona = await prisma.persona.findUnique({ where: { publicId } });
  if (!persona || persona.status !== 'completed' || !persona.profile) {
    return new Response(JSON.stringify({ error: 'not found' }), { status: 404 });
  }

  const profile = parseProfile(persona.profile);
  const history = await prisma.chatMessage.findMany({
    where: { personaId: persona.id, sessionId },
    orderBy: { createdAt: 'asc' },
    take: 20,
  });

  const messages: ChatMsg[] = [
    { role: 'system', content: buildChatSystemPrompt(persona.displayName, profile) },
    ...history.map((m) => ({ role: m.role as 'user' | 'assistant', content: m.content })),
    { role: 'user', content: message },
  ];

  // 先持久化访客消息
  await prisma.chatMessage.create({
    data: { personaId: persona.id, sessionId, role: 'user', content: message },
  });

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
      } catch {
        const fallback = '（我这会儿走神了，再说一次？）';
        if (full === '') controller.enqueue(encoder.encode(fallback));
        full = full || fallback;
      } finally {
        controller.close();
        // 流结束后持久化分身回复
        await prisma.chatMessage.create({
          data: { personaId: persona.id, sessionId, role: 'assistant', content: full },
        });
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
