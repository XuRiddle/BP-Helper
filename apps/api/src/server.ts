import pg from 'pg';
import { buildApp } from './app.js';
import { databaseConfig, readPort } from './config.js';

const pool = new pg.Pool(databaseConfig());
pool.on('error', () => console.error('Database pool connection failed'));
const app = buildApp({
  checkDatabase: async () => { await pool.query('SELECT 1'); },
  closeDatabase: () => pool.end(),
  logger: true,
});
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => { void app.close().catch(() => { process.exitCode = 1; }); });
}
try {
  await app.listen({ host: process.env.HOST ?? '127.0.0.1', port: readPort(process.env.API_PORT, 3080) });
} catch {
  console.error('API startup failed. Check configuration, database and port availability.');
  await app.close();
  process.exitCode = 1;
}
