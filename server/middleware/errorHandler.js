import { env } from '../config/env.js';

export const errorHandler = (err, _req, res, _next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let details = err.details || null;

  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    statusCode = 400;
    message = 'Invalid JSON payload';
  } else if (err.name === 'ValidationError' && err.errors) {
    statusCode = 400;
    message = 'Validation failed';
    details = Object.values(err.errors).map((item) => item.message);
  } else if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid ${err.path}: ${err.value}`;
  } else if (err.name === 'MulterError') {
    if (err.code === 'LIMIT_FILE_SIZE') {
      statusCode = 413;
      message = 'Profile image must be 5 MB or smaller.';
    } else if (err.code === 'LIMIT_UNEXPECTED_FILE') {
      statusCode = 400;
      message = 'Upload a single image using the "avatar" field.';
    } else {
      statusCode = 400;
      message = err.message || 'Invalid file upload.';
    }
  } else if (err.code === 11000) {
    statusCode = 409;
    message = 'A record with that unique value already exists.';
  }

  if (statusCode >= 500 && !env.isTest) {
    console.error('[CampusConnect API Error]', err);
  }

  const response = {
    success: false,
    message: env.isProduction && statusCode >= 500 ? 'Internal server error' : message,
  };

  if (details) {
    response.details = details;
  }

  if (!env.isProduction && err.stack && statusCode >= 500) {
    response.stack = err.stack;
  }

  res.status(statusCode).json(response);
};
