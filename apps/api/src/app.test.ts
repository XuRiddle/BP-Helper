import { describe, expect, it, vi } from 'vitest';
import { buildApp } from './app.js';
import { readPort } from './config.js';

describe('service health', () => {
  it('distinguishes a running API from an unavailable database without exposing errors', async () => {
    const app = buildApp({ checkDatabase: async () => { throw new Error('password=secret host=private'); } });
    try {
      expect((await app.inject('/health/live')).statusCode).toBe(200);
      const ready = await app.inject('/health/ready');
      expect(ready.statusCode).toBe(503);
      expect(ready.json()).toEqual({ status: 'unavailable', database: 'unavailable' });
      const system = await app.inject('/api/v1/system');
      expect(system.json().database).toBe('unavailable');
      expect(system.body).not.toContain('secret');
      expect(system.headers['cache-control']).toBe('no-store');
    } finally { await app.close(); }
  });

  it('checks the database for readiness and closes owned resources', async () => {
    const checkDatabase = vi.fn(async () => {});
    const closeDatabase = vi.fn(async () => {});
    const app = buildApp({ checkDatabase, closeDatabase });
    try {
      expect((await app.inject('/health/ready')).statusCode).toBe(200);
      expect((await app.inject('/api/v1/system')).json().regions).toEqual(['cn', 'global']);
      expect(checkDatabase).toHaveBeenCalledTimes(2);
      expect((await app.inject('/api/v1/unknown')).statusCode).toBe(404);
    } finally { await app.close(); }
    expect(closeDatabase).toHaveBeenCalledOnce();
  });
});

describe('port configuration', () => {
  it.each(['', '0', '-1', '65536', '3080x', '3.5', ' 3080'])('rejects malformed port %s', value => {
    expect(() => readPort(value, 3080)).toThrow('Port must be an integer');
  });
  it('accepts an explicit port or the default', () => {
    expect(readPort('3080', 1)).toBe(3080);
    expect(readPort(undefined, 3080)).toBe(3080);
  });
});
