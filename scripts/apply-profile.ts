import { readFileSync } from 'node:fs';
import { PrismaClient } from '@prisma/client';

async function main() {
  const personaId = process.argv[2] ?? 'cmpqonxt90000t7lwkev9dem1';
  const profileJson = readFileSync('scripts/last-profile.json', 'utf-8');

  const db = new PrismaClient();
  await db.persona.update({
    where: { id: personaId },
    data: {
      profile: profileJson,
      status: 'completed',
      completedAt: new Date(),
    },
  });
  const p = await db.persona.findUnique({
    where: { id: personaId },
    select: { publicId: true, displayName: true },
  });
  console.log('Updated:', p);
  await db.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
