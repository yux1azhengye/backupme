import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { genPublicId, genCreatorToken } from '@/lib/ids';

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const displayName = (body?.displayName ?? '').toString().trim();
  if (!displayName) {
    return NextResponse.json({ error: '请先给分身起个名字' }, { status: 400 });
  }
  const persona = await prisma.persona.create({
    data: {
      displayName,
      publicId: genPublicId(),
      creatorToken: genCreatorToken(),
    },
  });
  return NextResponse.json({
    id: persona.id,
    publicId: persona.publicId,
    creatorToken: persona.creatorToken,
  });
}
