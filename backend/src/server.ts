import app from './app';
import { env } from './config/env';
import { checkDbConnection, closePool } from './db/pool';

async function startServer(): Promise<void> {
  const dbReady = await checkDbConnection();
  if (!dbReady) {
    console.warn(
      'Warning: PostgreSQL is not reachable yet. Server will start, and /api/health will report database: "disconnected".'
    );
  }

  const server = app.listen(env.PORT, () => {
    console.log(
      `VoltCraft API running on http://localhost:${env.PORT} (${env.NODE_ENV}) | DB: ${dbReady ? 'connected' : 'disconnected'} | Paytm: ${env.PAYTM_MOCK ? 'mock' : env.PAYTM_ENV}`
    );
  });

  const shutdown = async (signal: string) => {
    console.log(`\nReceived ${signal}. Shutting down gracefully...`);
    server.close(async () => {
      await closePool();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
