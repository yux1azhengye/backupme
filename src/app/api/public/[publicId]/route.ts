import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ publicId: string }> },
) {
  const { publicId } = await params;
  const persona = await prisma.persona.findUnique({ where: { publicId } });
  if (!persona || persona.status !== 'completed') {
    return NextResponse.json({ error: 'not found' }, { status: 404 });
  }
  // 只暴露访客需要的字段，绝不返回原始回答或 profile 内部
  return NextResponse.json({ displayName: persona.displayName });
}
