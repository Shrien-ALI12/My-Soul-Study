import { readFile } from 'node:fs/promises';
import pg from 'pg';
import { loadEnv } from 'vite';

const env = { ...loadEnv(process.argv.includes('--test') ? 'test' : 'development', process.cwd(), ''), ...process.env };
const connectionString = env.DATABASE_URL_UNPOOLED || env.DATABASE_URL;
if (!connectionString) throw Error('Set DATABASE_URL_UNPOOLED before applying migrations.');
const client = new pg.Client({ connectionString: connectionString.replace(/sslmode=require(?=&|$)/, 'sslmode=verify-full'), connectionTimeoutMillis: 15000 });
try {
  await client.connect();
  await client.query('BEGIN');
  await client.query('SELECT pg_advisory_xact_lock(9326341)');
  await client.query('CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())');
  for (const name of ['001_shared_data.sql', '002_shared_files.sql', '003_audit_history_controls.sql', '004_audit_clear_receipts.sql', '005_rewards.sql', '006_direct_messages.sql', '007_repeatable_rewards.sql', '008_android_push.sql']) {
    if ((await client.query('SELECT name FROM schema_migrations WHERE name=$1', [name])).rowCount) continue;
    await client.query(await readFile(new URL(`../migrations/${name}`, import.meta.url), 'utf8'));
    await client.query('INSERT INTO schema_migrations(name) VALUES($1)', [name]);
    console.log(`Applied ${name}`);
  }
  await client.query('COMMIT');
  console.log('Database schema is ready.');
} catch { await client.query('ROLLBACK').catch(() => {}); console.error('Migration failed; no partial changes were committed. Check database access.'); process.exitCode = 1; }
finally { await client.end(); }
