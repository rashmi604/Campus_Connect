import http from 'node:http';
import app from './app.js';
import { env } from './config/env.js';
import { connectDatabase, disconnectDatabase } from './config/database.js';
import { startReminderScheduler, stopReminderScheduler } from './services/reminderWorker.js';

const server = http.createServer(app);

const startServer = async () => {
  await connectDatabase();
  startReminderScheduler();

  server.listen(env.port, () => {
    console.log(
      `[CampusConnect] Server running in ${env.nodeEnv} mode at http://localhost:${env.port}`,
    );
  });
};

const shutdown = async (signal) => {
  console.log(`[CampusConnect] Received ${signal}. Closing resources...`);
  stopReminderScheduler();
  server.close(async () => {
    try {
      await disconnectDatabase();
      console.log('[CampusConnect] Server closed cleanly.');
      process.exit(0);
    } catch (error) {
      console.error('[CampusConnect] Error during shutdown:', error.message);
      process.exit(1);
    }
  });
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

process.on('unhandledRejection', (reason) => {
  console.error('[CampusConnect] Unhandled promise rejection:', reason);
});

startServer();
