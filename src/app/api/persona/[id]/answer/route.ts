import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { TOTAL_QUESTIONS } from '@/lib/plan';

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const {
    token, index, kind, dimension, questionKey, questionText, type, answerText,
  } = body ?? {};

  const persona = await prisma.persona.findUnique({ where: { id } });
  if (!persona || persona.creatorToken !== token) {
    return NextResponse.json({ error: 'not found' }, { status: 404 });
  }
  if (typeof index !== 'number' || index !== persona.answeredCount) {
    // 防重复/乱序提交：只接受"当前进度"那一题
    return NextResponse.json(
      { error: 'stale answer', answeredCount: persona.answeredCount },
      { status: 409 },
    );
  }
  if (!answerText || answerText.toString().trim() === '') {
    return NextResponse.json({ error: '答案不能为空' }, { status: 400 });
  }

  const [, updated] = await prisma.$transaction([
    prisma.answer.create({
      data: {
        personaId: id,
        order: index,
        dimension: String(dimension),
        kind: String(kind),
        questionKey: questionKey ?? null,
        questionText: String(questionText),
        type: String(type),
        answerText: String(answerText),
      },
    }),
    prisma.persona.update({
      where: { id },
      data: { answeredCount: { increment: 1 } },
    }),
  ]);

  return NextResponse.json({
    answeredCount: updated.answeredCount,
    done: updated.answeredCount >= TOTAL_QUESTIONS,
  });
}
