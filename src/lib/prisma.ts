import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import { attachDatabasePool } from "@vercel/functions";
import { Pool } from "pg";

/**
 * Neon Postgres via node-postgres (pg) + Prisma driver adapter.
 * Uses the pooled DATABASE_URL (Neon `-pooler` host). On Vercel Fluid compute,
 * `attachDatabasePool` lets idle pool clients close before the instance suspends.
 */
const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
  pgPool?: Pool;
};

function createPool(): Pool {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not set (run `neon env pull` to populate .env.local).");
  }
  const pool = new Pool({ connectionString });
  attachDatabasePool(pool);
  return pool;
}

function createClient(): PrismaClient {
  const pool = globalForPrisma.pgPool ?? createPool();
  globalForPrisma.pgPool = pool;
  return new PrismaClient({
    adapter: new PrismaPg(pool),
    log:
      process.env.NODE_ENV === "development"
        ? ["query", "error", "warn"]
        : ["error"],
  });
}

export const prisma = globalForPrisma.prisma ?? createClient();

globalForPrisma.prisma = prisma;

export default prisma;
