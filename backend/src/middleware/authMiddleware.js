/**
 * authMiddleware.js — JWT authentication middleware
 *
 * Protects private routes by verifying the JWT access token
 * from the Authorization header (Bearer scheme).
 *
 * After verification, attaches the decoded user payload to
 * req.user so downstream controllers can access user data
 * without making another DB call.
 *
 * Usage on any protected route:
 *   router.get('/profile', authenticate, controller.getProfile);
 *
 * Usage with role restriction:
 *   router.delete('/jobs/:id', authenticate, requireRole('admin'), controller.deleteJob);
 */

'use strict';

const jwt = require('jsonwebtoken');
const { jwt: jwtConfig } = require('../config/env');
const UserModel = require('../models/UserModel');
const { sendError } = require('../utils/apiResponse');

/**
 * Verify access token and attach user to request.
 * Returns 401 if token is missing, invalid, or expired.
 */
const authenticate = async (req, res, next) => {
  try {
    // Extract token from "Authorization: Bearer <token>"
    const authHeader = req.headers['authorization'];
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return sendError(res, 401, 'Access denied. No token provided.');
    }

    const token = authHeader.split(' ')[1];

    // Verify signature and expiry — throws if invalid
    const decoded = jwt.verify(token, jwtConfig.secret);

    // Re-fetch the user from DB to ensure account is still active
    // (catches cases where user was deactivated after token was issued)
    const user = await UserModel.findById(decoded.id);
    if (!user) {
      return sendError(res, 401, 'User account not found.');
    }
    if (!user.is_active) {
      return sendError(res, 403, 'Your account has been deactivated. Please contact support.');
    }

    // Attach clean user object (no password hash) to request
    req.user = {
      id:    user.id,
      email: user.email,
      name:  user.name,
      role:  user.role,
    };

    next();
  } catch (err) {
    // JWT errors (JsonWebTokenError, TokenExpiredError) are handled
    // by the global error handler in errorHandler.js
    next(err);
  }
};

/**
 * Role-based access control middleware.
 * Must be used AFTER authenticate.
 *
 * @param {...string} roles - Allowed roles, e.g. requireRole('admin')
 *
 * Usage:
 *   router.delete('/jobs/:id', authenticate, requireRole('admin'), handler);
 */
const requireRole = (...roles) => (req, res, next) => {
  if (!req.user) {
    return sendError(res, 401, 'Authentication required.');
  }
  if (!roles.includes(req.user.role)) {
    return sendError(res, 403, `Access denied. Required role: ${roles.join(' or ')}.`);
  }
  next();
};

module.exports = { authenticate, requireRole };
