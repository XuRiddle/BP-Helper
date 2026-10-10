import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import pg from 'pg';
import { databaseConfig } from './config.js';

const client = new pg.Client(databaseConfig());
const directory = resolve(import.meta.dirname, '../../../infra/postgres/migrations');
let locked = false;
try {
  await client.connect();
  // Serializes migration runners without coupling unrelated projects to this lock.
  await client.query('SELECT pg_advisory_lock(42710001)');
  locked = true;
  await client.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
    filename text PRIMARY KEY, checksum text NOT NULL, applied_at timestamptz NOT NULL DEFAULT now()
  )`);
  const files = (await readdir(directory)).filter(file => /^\d+_[a-z0-9_]+\.sql$/.test(file)).sort();
  for (const filename of files) {
    const sql = await readFile(resolve(directory, filename), 'utf8');
    const checksum = createHash('sha256').update(sql).digest('hex');
    const previous = await client.query<{ checksum: string }>('SELECT checksum FROM schema_migrations WHERE filename = $1', [filename]);
    if (previous.rows[0]) {
      if (previous.rows[0].checksum !== checksum) throw new Error(`Applied migration was modified: ${filename}`);
      console.log(`Already applied: ${filename}`);
      continue;
    }
    await client.query('BEGIN');
    try {
      await client.query(sql);
      await client.query('INSERT INTO schema_migrations (filename, checksum) VALUES ($1, $2)', [filename, checksum]);
      await client.query('COMMIT');
      console.log(`Applied: ${filename}`);
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    }
  }
} catch (error) {
  const message = error instanceof Error && error.message.startsWith('Applied migration was modified:')
    ? error.message : 'Migration failed. Check database access and migration SQL.';
  console.error(message);
  process.exitCode = 1;
} finally {
  if (locked) await client.query('SELECT pg_advisory_unlock(42710001)').catch(() => {});
  await client.end();
}
