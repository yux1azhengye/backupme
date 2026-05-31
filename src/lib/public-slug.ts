import { randomBytes } from 'node:crypto';
import type { PrismaClient } from '@prisma/client';

export const RESERVED_PUBLIC_SLUGS = new Set([
  'api',
  'manage',
  'answer',
  'p',
  'admin',
  'www',
  'app',
  'static',
  'public',
  'chat',
  'new',
  'create',
]);

/** 用户自定义分享路径：3–32 位小写字母、数字、连字符 */
export function normalizePublicSlug(raw: string): string | null {
  const s = raw.trim().toLowerCase().replace(/_/g, '-');
  if (s.length < 3 || s.length > 32) return null;
  if (!/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(s)) return null;
  if (RESERVED_PUBLIC_SLUGS.has(s)) return null;
  return s;
}

function randomSuffix(): string {
  return randomBytes(2).toString('hex');
}

/** 优先使用用户 slug；冲突则追加随机后缀；无效则回退随机 id */
export async function allocatePublicId(
  prisma: PrismaClient,
  fallbackGen: () => string,
  preferred?: string,
): Promise<string> {
  const slug = preferred ? normalizePublicSlug(preferred) : null;
  if (!slug) return fallbackGen();

  const taken = await prisma.persona.findUnique({ where: { publicId: slug } });
  if (!taken) return slug;

  for (let i = 0; i < 5; i++) {
    const candidate = `${slug}-${randomSuffix()}`;
    const clash = await prisma.persona.findUnique({ where: { publicId: candidate } });
    if (!clash) return candidate;
  }

  return fallbackGen();
}
