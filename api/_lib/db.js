/* اتصال به دیتابیس PostgreSQL (سازگار با Neon / Vercel Postgres / Supabase / هر Postgres دیگری)
   متغیر محیطی: DATABASE_URL (یا POSTGRES_URL که Vercel برای Neon می‌سازد) */
import pg from 'pg';

const { Pool } = pg;

export const CONNECTION = process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.POSTGRES_PRISMA_URL || '';

let pool = null;

export function hasDb() {
  return !!CONNECTION;
}

export function getPool() {
  if (!CONNECTION) {
    const err = new Error('DATABASE_URL is not configured');
    err.code = 'NO_DB';
    throw err;
  }
  if (!pool) {
    const local = /localhost|127\.0\.0\.1/.test(CONNECTION);
    const noSsl = local || /sslmode=disable/.test(CONNECTION);
    pool = new Pool({
      connectionString: CONNECTION,
      max: 3,                      // هر نمونهٔ سرورلس حداکثر ۳ اتصال؛ مناسب Pooler نئون/سوپابیس
      idleTimeoutMillis: 10000,
      connectionTimeoutMillis: 10000,
      ssl: noSsl ? false : { rejectUnauthorized: false },
    });
    pool.on('error', (e) => console.error('[db] idle client error:', e.message));
  }
  return pool;
}
