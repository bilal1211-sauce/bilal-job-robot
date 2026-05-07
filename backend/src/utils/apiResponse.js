/**
 * apiResponse.js — Standardized API response helpers
 *
 * All API endpoints must use these helpers to ensure:
 * - Consistent response structure across the entire API
 * - Frontend can reliably check res.data.success
 * - Error messages are never accidentally exposed in production
 *
 * Standard response shape:
 * {
 *   success: true | false,
 *   message: string,
 *   data:    any | null,
 *   errors:  array | null,   (validation errors)
 *   meta:    object | null   (pagination info, etc.)
 * }
 */

const { NODE_ENV } = require('../config/env');

/**
 * Send a successful response.
 * @param {object} res        - Express response object
 * @param {number} statusCode - HTTP status code (default 200)
 * @param {string} message    - Human-readable success message
 * @param {any}    data       - Response payload
 * @param {object} meta       - Optional metadata (pagination, counts, etc.)
 */
const sendSuccess = (res, statusCode = 200, message = 'Success', data = null, meta = null) => {
  const body = { success: true, message, data };
  if (meta) body.meta = meta;
  return res.status(statusCode).json(body);
};

/**
 * Send an error response.
 * @param {object} res        - Express response object
 * @param {number} statusCode - HTTP status code (default 500)
 * @param {string} message    - User-facing error message
 * @param {Error}  error      - Original error (only stack exposed in dev)
 * @param {array}  errors     - Validation error array (from express-validator)
 */
const sendError = (res, statusCode = 500, message = 'Internal Server Error', error = null, errors = null) => {
  const body = { success: false, message };

  if (errors) body.errors = errors;

  // Expose stack trace only in development — NEVER in production
  if (error && NODE_ENV === 'development') {
    body.debug = { message: error.message, stack: error.stack };
  }

  return res.status(statusCode).json(body);
};

/**
 * Send a paginated response.
 * @param {object} res      - Express response object
 * @param {array}  data     - Array of result items
 * @param {number} total    - Total count of items (for pagination UI)
 * @param {number} page     - Current page number
 * @param {number} limit    - Items per page
 */
const sendPaginated = (res, data, total, page, limit) => {
  const meta = {
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
    hasNextPage: page * limit < total,
    hasPrevPage: page > 1,
  };
  return sendSuccess(res, 200, 'OK', data, meta);
};

module.exports = { sendSuccess, sendError, sendPaginated };
