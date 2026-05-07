/**
 * errorHandler.js — Global Express error handling middleware
 *
 * Must be registered LAST in app.js (after all routes).
 * Catches all errors thrown or passed via next(err) anywhere in the app.
 *
 * Handles:
 * - Validation errors (from express-validator)
 * - JWT errors (invalid/expired token)
 * - MySQL errors (duplicate entry, constraint violations)
 * - CORS errors
 * - Generic 500 errors
 */

const logger = require('../utils/logger');
const { sendError } = require('../utils/apiResponse');
const { NODE_ENV } = require('../config/env');

/**
 * Global error handler middleware.
 * Express identifies this as error middleware because it takes 4 params.
 */
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  // Log every error with context
  logger.error(`[${req.method}] ${req.originalUrl} → ${err.message}`, {
    stack:  err.stack,
    body:   NODE_ENV === 'development' ? req.body : '[hidden]',
    userId: req.user?.id || 'anonymous',
  });

  // ── JWT Errors ────────────────────────────────────────────
  if (err.name === 'JsonWebTokenError') {
    return sendError(res, 401, 'Invalid authentication token.');
  }
  if (err.name === 'TokenExpiredError') {
    return sendError(res, 401, 'Authentication token has expired. Please login again.');
  }

  // ── MySQL Errors ──────────────────────────────────────────
  if (err.code === 'ER_DUP_ENTRY') {
    return sendError(res, 409, 'A record with this value already exists.');
  }
  if (err.code === 'ER_NO_REFERENCED_ROW_2') {
    return sendError(res, 400, 'Referenced resource does not exist.');
  }

  // ── CORS Error ────────────────────────────────────────────
  if (err.message && err.message.startsWith('CORS policy')) {
    return sendError(res, 403, err.message);
  }

  // ── Operational errors (explicitly thrown by our code) ────
  if (err.isOperational) {
    return sendError(res, err.statusCode || 400, err.message);
  }

  // ── Unknown / Unhandled errors (generic 500) ──────────────
  const message = NODE_ENV === 'production'
    ? 'An unexpected error occurred. Please try again later.'
    : err.message;

  return sendError(res, 500, message, err);
};

/**
 * 404 handler for any route not matched.
 * Register this BEFORE the errorHandler but AFTER all routes.
 */
const notFoundHandler = (req, res) => {
  return sendError(res, 404, `Route ${req.method} ${req.originalUrl} not found.`);
};

/**
 * Helper to create operational errors with a status code.
 * Usage: throw createError(400, 'Email is already in use');
 */
const createError = (statusCode, message) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  err.isOperational = true;
  return err;
};

module.exports = { errorHandler, notFoundHandler, createError };
