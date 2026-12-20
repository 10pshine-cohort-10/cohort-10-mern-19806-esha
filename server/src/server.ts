import { createApp } from './app';
import { env } from './config/env';
import { pool } from './db/pool';
import { logger } from './utils/logger';

const server = createApp().listen(env.PORT, () => {
  logger.info({ port: env.PORT }, `margin. API listening on http://localhost:${env.PORT}`);
});

const shutdown = (signal: string) => {
  logger.info({ signal }, 'Shutting down');
  server.close(() => {
    pool.end().finally(() => process.exit(0));
  });
};
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('unhandledRejection', (reason) => logger.error({ err: reason }, 'Unhandled promise rejection'));
