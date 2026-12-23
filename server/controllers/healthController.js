import { env } from '../config/env.js';
import { getDatabaseStatus } from '../config/database.js';
import { sendSuccess } from '../utils/ApiResponse.js';

export const getHealthStatus = (_req, res) => {
  const dbStatus = getDatabaseStatus();

  return sendSuccess(res, {
    service: 'CampusConnect API',
    status: dbStatus.connected ? 'ok' : 'degraded',
    message: 'CampusConnect API is running',
    server: 'online',
    database: dbStatus.state,
    databaseConfigured: dbStatus.configured,
    environment: env.nodeEnv,
    uptime: Number(process.uptime().toFixed(2)),
    timestamp: new Date().toISOString(),
  });
};
