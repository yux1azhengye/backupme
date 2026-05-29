import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getLLMClient } from '@/lib/llm';
import { distill, type AnswerInput } from '@/lib/pipeline';
import { TOTAL_QUESTIONS } from '@/lib/plan';
import type { Dimension } from '@/lib/types';

/** 蒸馏 + thinking 可能较慢 */
export const maxDuration = 300;

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const token = body?.token ?? '';
  const force = body?.force === true;

  const persona = await prisma.persona.findUnique({ where: { id } });
  if (!persona || persona.creatorToken !== token) {
    return NextResponse.json({ error: 'not found' }, { status: 404 });
  }
  if (persona.status === 'completed' && persona.profile && !force) {
    return NextResponse.json({ publicId: persona.publicId });
  }
  if (persona.answeredCount < TOTAL_QUESTIONS) {
    return NextResponse.json({ error: '还没答满 100 题' }, { status: 400 });
  }

  const rows = await prisma.answer.findMany({
    where: { personaId: id },
    orderBy: { order: 'asc' },
  });
  const answers: AnswerInput[] = rows.map((r) => ({
    dimension: r.dimension as Dimension,
    questionText: r.questionText,
    answerText: r.answerText,
  }));

  let profile;
  try {
    profile = await distill(getLLMClient(), answers);
  } catch (e) {
    return NextResponse.json(
      { error: '蒸馏失败，请稍后重试', detail: (e as Error).message },
      { status: 502 },
    );
  }

  await prisma.persona.update({
    where: { id },
    data: {
      profile: JSON.stringify(profile),
      status: 'completed',
      completedAt: new Date(),
    },
  });

  return NextResponse.json({ publicId: persona.publicId });
}
