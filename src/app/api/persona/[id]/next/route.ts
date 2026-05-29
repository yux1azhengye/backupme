import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getLLMClient } from '@/lib/llm';
import { resolveNextQuestion, type AnswerInput } from '@/lib/pipeline';
import type { Dimension } from '@/lib/types';

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const token = new URL(req.url).searchParams.get('token') ?? '';
  const persona = await prisma.persona.findUnique({ where: { id } });
  if (!persona || persona.creatorToken !== token) {
    return NextResponse.json({ error: 'not found' }, { status: 404 });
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

  const next = await resolveNextQuestion(getLLMClient(), answers);
  if (!next) return NextResponse.json({ done: true });
  return NextResponse.json({ done: false, question: next });
}
