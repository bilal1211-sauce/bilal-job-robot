/**
 * authRoutes.js — Authentication route definitions
 *
 * Base path: /api/auth
 *
 * Public routes (no auth required):
 *   POST /api/auth/register
 *   POST /api/auth/login
 *   POST /api/auth/refresh
 *
 * Protected routes (JWT required):
 *   POST /api/auth/logout
 *   GET  /api/auth/me
 */

'use strict';

const router = require('express').Router();

const authController   = require('../controllers/authController');
const { authenticate } = require('../middleware/authMiddleware');
const { authRateLimiter } = require('../middleware/security');
const { registerRules, loginRules, validate } = require('../middleware/authValidators');

// ── Public Routes ─────────────────────────────────────────────────────

// Register a new account
// Rate limited: max 10 attempts/min to prevent abuse
router.post(
  '/register',
  authRateLimiter,
  registerRules,
  validate,
  authController.register
);

// Login with email + password
router.post(
  '/login',
  authRateLimiter,
  loginRules,
  validate,
  authController.login
);

// Refresh access token using a refresh token
router.post('/refresh', authController.refresh);

// ── Protected Routes (require valid JWT) ──────────────────────────────

// Logout — invalidates all refresh tokens
router.post('/logout', authenticate, authController.logout);

// Get current user profile
router.get('/me', authenticate, authController.getMe);

module.exports = router;

