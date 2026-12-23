import mongoose from 'mongoose';
import { env } from './env.js';

const READY_STATE_MAP = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

let listenersRegistered = false;
let lastErrorMessage = null;

const sanitizeErrorMessage = (error) => {
  if (!error?.message) {
    return 'Unable to connect to MongoDB';
  }
  return error.message.replace(/mongodb(\+srv)?:\/\/\S+/gi, '[redacted-uri]');
};

const registerConnectionListeners = () => {
  if (listenersRegistered) {
    return;
  }

  mongoose.connection.on('connected', () => {
    lastErrorMessage = null;
    console.log('[CampusConnect] MongoDB connected.');
  });

  mongoose.connection.on('disconnected', () => {
    console.log('[CampusConnect] MongoDB disconnected.');
  });

  mongoose.connection.on('error', (error) => {
    lastErrorMessage = sanitizeErrorMessage(error);
    console.error('[CampusConnect] MongoDB connection error:', lastErrorMessage);
  });

  listenersRegistered = true;
};

export const getDatabaseStatus = () => {
  const readyState = mongoose.connection.readyState;
  const state = READY_STATE_MAP[readyState] || 'disconnected';

  return {
    state,
    connected: readyState === 1,
    configured: Boolean(env.mongoUri),
    ...(lastErrorMessage && readyState !== 1 ? { error: lastErrorMessage } : {}),
  };
};

export const connectDatabase = async () => {
  registerConnectionListeners();

  if (!env.mongoUri) {
    console.warn(
      '[CampusConnect] MONGODB_URI is not configured. API will run with database status "disconnected".',
    );
    return getDatabaseStatus();
  }

  if (mongoose.connection.readyState === 1) {
    return getDatabaseStatus();
  }

  try {
    await mongoose.connect(env.mongoUri, {
      serverSelectionTimeoutMS: 5000,
    });
    lastErrorMessage = null;
  } catch (error) {
    lastErrorMessage = sanitizeErrorMessage(error);
    console.error(
      '[CampusConnect] Failed to connect to MongoDB:',
      lastErrorMessage,
    );
  }

  return getDatabaseStatus();
};

export const disconnectDatabase = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
};
