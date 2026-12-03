import pg from 'pg';
import { attachDatabasePool } from '@vercel/functions';

let pool;
export function databaseConfigured() { return Boolean(process.env.DATABASE_URL?.trim()); }
export function getPool() {
  if (!databaseConfigured()) throw Object.assign(new Error('تخزين المنصة غير مجهز على السيرفر بعد.'), { status: 503 });
  if (!pool) {
    pool = new pg.Pool({ connectionString: process.env.DATABASE_URL.replace(/sslmode=require(?=&|$)/, 'sslmode=verify-full'), max: 3, idleTimeoutMillis: 10000, connectionTimeoutMillis: 10000 });
    attachDatabasePool(pool);
  }
  return pool;
}
export async function transaction(work) {
  const client = await getPool().connect();
  try {
    await client.query('BEGIN');
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (error) { await client.query('ROLLBACK'); throw error; }
  finally { client.release(); }
}

