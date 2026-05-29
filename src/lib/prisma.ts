import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
  sqliteConfigured?: boolean;
};

export const prisma =
  globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;

/** 减轻 SQLite 并发读写时的锁等待超时 */
async function configureSqlite() {
  if (globalForPrisma.sqliteConfigured) return;
  globalForPrisma.sqliteConfigured = true;
  try {
    await prisma.$executeRawUnsafe('PRAGMA journal_mode=WAL;');
    await prisma.$executeRawUnsafe('PRAGMA busy_timeout=10000;');
  } catch {
    // 非 SQLite 或首次连接尚未就绪时忽略
  }
}

void configureSqlite();
