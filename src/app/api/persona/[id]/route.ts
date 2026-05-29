import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { TOTAL_QUESTIONS } from '@/lib/plan';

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
  return NextResponse.json({
    id: persona.id,
    displayName: persona.displayName,
    status: persona.status,
    answeredCount: persona.answeredCount,
    total: TOTAL_QUESTIONS,
    publicId: persona.publicId,
  });
}
