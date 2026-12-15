import { execSync } from 'node:child_process';
import { PrismaClient } from '@prisma/client';

/** Base de test dédiée (booky_test) : migrations à jour, puis tables vidées. */
export default async function setup() {
  const url = process.env.TEST_DATABASE_URL ?? 'postgresql://booky:booky@localhost:54329/booky_test';
  if (!url.includes('booky_test')) throw new Error('Les tests ne tournent que sur la base booky_test');
  execSync('npx prisma migrate deploy', { env: { ...process.env, DATABASE_URL: url }, stdio: 'ignore' });
  const db = new PrismaClient({ datasourceUrl: url });
  const tables = await db.$queryRaw<{ tablename: string }[]>`
    SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'`;
  await db.$executeRawUnsafe(`TRUNCATE ${tables.map((t) => `"${t.tablename}"`).join(', ')} CASCADE`);
  await db.$disconnect();
}
