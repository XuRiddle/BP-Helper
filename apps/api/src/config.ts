import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

export function readPort(value: string | undefined, fallback: number): number {
  if (value === undefined) return fallback;
  if (!/^\d+$/.test(value) || Number(value) < 1 || Number(value) > 65535) {
    throw new Error('Port must be an integer between 1 and 65535');
  }
  return Number(value);
}

export function databaseConfig(env: NodeJS.ProcessEnv = process.env) {
  const passwordFile = env.PGPASSWORD_FILE;
  if (!passwordFile) throw new Error('PGPASSWORD_FILE is required. Run the setup script first.');
  const filePath = resolve(import.meta.dirname, '../../..', passwordFile);
  const password = readFileSync(filePath, 'utf8').trim();
  if (!password) throw new Error('Database password file must not be empty');
  return {
    host: env.PGHOST ?? '127.0.0.1',
    port: readPort(env.PGPORT, 55432),
    database: env.PGDATABASE ?? 'bp_helper',
    user: env.PGUSER ?? 'bph_app',
    password,
    max: 4,
    connectionTimeoutMillis: 3000,
    idleTimeoutMillis: 10000,
    statement_timeout: 5000,
  };
}
