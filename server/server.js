import http from 'node:http';
import app from './app.js';
import { env } from './config/env.js';

const server = http.createServer(app);

const startServer = () => {
  server.listen(env.port, () => {
    console.log(
      `[CampusConnect] Server running in ${env.nodeEnv} mode at http://localhost:${env.port}`,
    );
  });
};

const shutdown = (signal) => {
  console.log(`[CampusConnect] Received ${signal}. Closing HTTP server...`);
  server.close(() => {
    console.log('[CampusConnect] Server closed cleanly.');
    process.exit(0);
  });
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

process.on('unhandledRejection', (reason) => {
  console.error('[CampusConnect] Unhandled promise rejection:', reason);
});

startServer();
