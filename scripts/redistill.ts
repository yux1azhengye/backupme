/**
 * 使用当前 DEEPSEEK_MODEL（默认 deepseek-v4-pro）对已有答案重新蒸馏。
 * 用法: npx tsx --env-file=.env scripts/redistill.ts [personaId]
 */
import { writeFileSync } from 'node:fs';
import { PrismaClient } from '@prisma/client';
import { prisma } from '../src/lib/prisma';
import { getLLMClient } from '../src/lib/llm';
import { distill } from '../src/lib/pipeline';
import type { Dimension } from '../src/lib/types';

const personaId = process.argv[2] ?? 'cmpqonxt90000t7lwkev9dem1';

async function main() {
  const persona = await prisma.persona.findUnique({ where: { id: personaId } });
  if (!persona) throw new Error(`Persona not found: ${personaId}`);

  const rows = await prisma.answer.findMany({
    where: { personaId },
    orderBy: { order: 'asc' },
  });
  if (rows.length === 0) throw new Error('No answers in database');

  console.log(`Re-distilling「${persona.displayName}」(${rows.length} answers) with ${process.env.DEEPSEEK_MODEL ?? 'deepseek-v4-pro'}...`);

  const answers = rows.map((r) => ({
    dimension: r.dimension as Dimension,
    questionText: r.questionText,
    answerText: r.answerText,
  }));

  // 避免在长时间 LLM 调用期间占用 SQLite 连接导致超时
  await prisma.$disconnect();

  const profile = await distill(getLLMClient(), answers);
  const profileJson = JSON.stringify(profile);
  writeFileSync('scripts/last-profile.json', profileJson, 'utf-8');

  // 用 node:sqlite 写入，避免 Prisma 长连接与 dev 服务争用锁
  const { execFileSync } = await import('node:child_process');
  const dbPath = process.env.DATABASE_URL?.replace(/^file:/, '') ?? 'dev.db';
  execFileSync(process.execPath, ['scripts/apply-profile-sqlite.mjs', personaId, dbPath], {
    stdio: 'inherit',
    cwd: process.cwd(),
  });

  console.log('Done.');
  console.log('publicId:', persona.publicId);
  console.log('summary:', profile.summary.slice(0, 200));
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
