import Fastify from 'fastify';

interface AppOptions {
  checkDatabase: () => Promise<void>;
  closeDatabase?: () => Promise<void>;
  logger?: boolean;
}

export function buildApp(options: AppOptions) {
  const app = Fastify({
    logger: options.logger ? { redact: ['req.headers.authorization', 'req.headers.cookie'] } : false,
    bodyLimit: 64 * 1024,
    requestTimeout: 10000,
  });

  app.get('/health/live', async () => ({ status: 'ok', service: 'bp-helper-api' }));
  app.get('/health/ready', async (_request, reply) => {
    try {
      await options.checkDatabase();
      return { status: 'ready', database: 'ready' };
    } catch {
      return reply.code(503).send({ status: 'unavailable', database: 'unavailable' });
    }
  });
  app.get('/api/v1/system', async (_request, reply) => {
    reply.header('Cache-Control', 'no-store');
    let database: 'ready' | 'unavailable' = 'ready';
    try { await options.checkDatabase(); } catch { database = 'unavailable'; }
    return { service: 'bp-helper-api', version: '0.1.0', database, regions: ['cn', 'global'] };
  });
  if (options.closeDatabase) app.addHook('onClose', options.closeDatabase);
  return app;
}
