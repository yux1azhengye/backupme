import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getLLMClient } from '@/lib/llm';
import { distill, type AnswerInput } from '@/lib/pipeline';
import { TOTAL_QUESTIONS } from '@/lib/plan';
import type { Dimension } from '@/lib/types';

/** 蒸馏 + thinking 可能较慢 */
export const maxDuration = 300;

function cleanOptionalText(v: unknown): string | null {
  if (v == null) return null;
  const s = String(v).trim();
  return s.length > 0 ? s : null;
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const body = await req.json().catch(() => ({}));
    const token = body?.token ?? '';
    const force = body?.force === true;
    const easterEggTrigger = cleanOptionalText(body?.easterEggTrigger);
    const easterEggReply = cleanOptionalText(body?.easterEggReply);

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

    if (easterEggTrigger && !easterEggReply) {
      return NextResponse.json({ error: '设置了彩蛋触发词时，请填写彩蛋回应' }, { status: 400 });
    }
    if (easterEggReply && !easterEggTrigger) {
      return NextResponse.json({ error: '设置了彩蛋回应时，请填写触发词' }, { status: 400 });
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
      console.error('[distill] LLM or profile parse failed', e);
      return NextResponse.json(
        { error: '蒸馏失败，请稍后重试', detail: (e as Error).message },
        { status: 502 },
      );
    }

    if (easterEggTrigger && easterEggReply) {
      profile._easterEgg = { trigger: easterEggTrigger, reply: easterEggReply };
    }

    const updateData: {
      profile: string;
      status: string;
      completedAt: Date;
      easterEggTrigger?: string | null;
      easterEggReply?: string | null;
    } = {
      profile: JSON.stringify(profile),
      status: 'completed',
      completedAt: new Date(),
    };

    // 双写：profile._easterEgg 为主；DB 列为辅（旧 Prisma Client 可能不支持列字段）
    if (easterEggTrigger && easterEggReply) {
      updateData.easterEggTrigger = easterEggTrigger;
      updateData.easterEggReply = easterEggReply;
    }

    try {
      await prisma.persona.update({ where: { id }, data: updateData });
    } catch (e) {
      console.error('[distill] persona update with easterEgg columns failed, retrying without', e);
      await prisma.persona.update({
        where: { id },
        data: {
          profile: JSON.stringify(profile),
          status: 'completed',
          completedAt: new Date(),
        },
      });
    }

    return NextResponse.json({ publicId: persona.publicId });
  } catch (e) {
    console.error('[distill] unhandled error', e);
    return NextResponse.json(
      { error: '蒸馏失败，请稍后重试', detail: (e as Error).message },
      { status: 500 },
    );
  }
}
