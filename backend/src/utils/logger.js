/**
 * logger.js — Structured application logger built on Winston
 *
 * - In development: pretty-printed, colorized console output
 * - In production:  JSON format (machine-parseable for log aggregators)
 * - All logs include timestamp and log level
 *
 * Usage:
 *   const logger = require('./utils/logger');
 *   logger.info('Server started');
 *   logger.error('Something went wrong', { error: err.message });
 *   logger.warn('Suspicious activity detected');
 */

const { createLogger, format, transports } = require('winston');
const { NODE_ENV } = require('../config/env');

const { combine, timestamp, printf, colorize, errors, json } = format;

// ── Human-readable format for development ──────────────────
const devFormat = combine(
  colorize({ all: true }),
  timestamp({ format: 'HH:mm:ss' }),
  errors({ stack: true }),
  printf(({ level, message, timestamp, stack }) => {
    return `${timestamp} [${level}]: ${stack || message}`;
  })
);

// ── JSON format for production (log aggregators like Datadog) ─
const prodFormat = combine(
  timestamp(),
  errors({ stack: true }),
  json()
);

const logger = createLogger({
  level:  NODE_ENV === 'production' ? 'warn' : 'debug',
  format: NODE_ENV === 'production' ? prodFormat : devFormat,
  transports: [
    new transports.Console(),
    // Optionally add file transports in production:
    // new transports.File({ filename: 'logs/error.log', level: 'error' }),
    // new transports.File({ filename: 'logs/combined.log' }),
  ],
  // Prevent crash on unhandled logger errors
  exitOnError: false,
});

module.exports = logger;
