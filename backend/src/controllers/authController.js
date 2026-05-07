/**
 * authController.js — HTTP handlers for authentication endpoints
 *
 * Responsibilities:
 *  - Parse validated request data
 *  - Call service/model methods
 *  - Return standardized responses
 *
 * Does NOT contain business logic (that's in authService.js)
 * Does NOT contain DB queries (that's in UserModel.js)
 *
 * Endpoints handled:
 *  POST /api/auth/register  → register()
 *  POST /api/auth/login     → login()
 *  POST /api/auth/refresh   → refresh()
 *  POST /api/auth/logout    → logout()
 *  GET  /api/auth/me        → getMe()
 */

'use strict';

const UserModel   = require('../models/UserModel');
const authService = require('../services/authService');
const { sendSuccess, sendError } = require('../utils/apiResponse');
const { createError } = require('../middleware/errorHandler');
const logger = require('../utils/logger');

// ── Register ─────────────────────────────────────────────────────────

/**
 * POST /api/auth/register
 * Create a new user account.
 */
const register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    // Check for duplicate email
    const exists = await UserModel.emailExists(email);
    if (exists) {
      return sendError(res, 409, 'An account with this email already exists.');
    }

    // Hash password — NEVER store plain text
    const passwordHash = await authService.hashPassword(password);

    // Create user in DB
    const userId = await UserModel.create({ name, email, passwordHash });

    // Generate tokens for immediate login after registration
    const user          = { id: userId, role: 'user' };
    const accessToken   = authService.generateAccessToken(user);
    const refreshToken  = await authService.generateRefreshToken();

    // Store hashed refresh token
    await UserModel.saveRefreshToken(userId, refreshToken.hash, refreshToken.expiresAt);

    logger.info(`[AUTH] New user registered: ${email} (id: ${userId})`);

    return sendSuccess(res, 201, 'Account created successfully.', {
      user: { id: userId, name, email, role: 'user' },
      accessToken,
      refreshToken: refreshToken.raw,
    });

  } catch (err) {
    next(err);
  }
};

// ── Login ─────────────────────────────────────────────────────────────

/**
 * POST /api/auth/login
 * Authenticate an existing user and return tokens.
 */
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // Look up user — use a generic error to prevent email enumeration
    const user = await UserModel.findByEmail(email);
    if (!user) {
      return sendError(res, 401, 'Invalid email or password.');
    }

    // Check account status
    if (!user.is_active) {
      return sendError(res, 403, 'Your account has been deactivated.');
    }

    // Verify password
    const passwordValid = await authService.verifyPassword(password, user.password_hash);
    if (!passwordValid) {
      logger.warn(`[AUTH] Failed login attempt for email: ${email}`);
      return sendError(res, 401, 'Invalid email or password.');
    }

    // Invalidate old refresh tokens, issue fresh ones (session rotation)
    await UserModel.deleteRefreshTokens(user.id);

    const accessToken  = authService.generateAccessToken(user);
    const refreshToken = await authService.generateRefreshToken();
    await UserModel.saveRefreshToken(user.id, refreshToken.hash, refreshToken.expiresAt);

    logger.info(`[AUTH] User logged in: ${email} (id: ${user.id})`);

    return sendSuccess(res, 200, 'Login successful.', {
      user: {
        id:        user.id,
        name:      user.name,
        email:     user.email,
        role:      user.role,
        createdAt: user.created_at,
      },
      accessToken,
      refreshToken: refreshToken.raw,
    });

  } catch (err) {
    next(err);
  }
};

// ── Refresh Token ─────────────────────────────────────────────────────

/**
 * POST /api/auth/refresh
 * Issue a new access token using a valid refresh token.
 * Body: { userId, refreshToken }
 */
const refresh = async (req, res, next) => {
  try {
    const { userId, refreshToken: rawToken } = req.body;

    if (!userId || !rawToken) {
      return sendError(res, 400, 'userId and refreshToken are required.');
    }

    // Find stored token record
    const stored = await UserModel.findRefreshToken(userId);
    if (!stored) {
      return sendError(res, 401, 'Refresh token not found or expired. Please login again.');
    }

    // Verify raw token against hash
    const valid = await authService.verifyRefreshToken(rawToken, stored.token_hash);
    if (!valid) {
      // Possible token theft — wipe all sessions
      await UserModel.deleteRefreshTokens(userId);
      logger.warn(`[AUTH] Invalid refresh token attempt for userId: ${userId}`);
      return sendError(res, 401, 'Invalid refresh token. All sessions terminated.');
    }

    // Get fresh user data
    const user = await UserModel.findById(userId);
    if (!user || !user.is_active) {
      return sendError(res, 401, 'User not found or deactivated.');
    }

    // Rotate: delete old token, issue new pair
    await UserModel.deleteRefreshTokens(userId);
    const newAccessToken  = authService.generateAccessToken(user);
    const newRefreshToken = await authService.generateRefreshToken();
    await UserModel.saveRefreshToken(userId, newRefreshToken.hash, newRefreshToken.expiresAt);

    return sendSuccess(res, 200, 'Token refreshed.', {
      accessToken:  newAccessToken,
      refreshToken: newRefreshToken.raw,
    });

  } catch (err) {
    next(err);
  }
};

// ── Logout ────────────────────────────────────────────────────────────

/**
 * POST /api/auth/logout
 * Invalidate all refresh tokens for the current user.
 * Requires authentication.
 */
const logout = async (req, res, next) => {
  try {
    await UserModel.deleteRefreshTokens(req.user.id);
    logger.info(`[AUTH] User logged out: ${req.user.email}`);
    return sendSuccess(res, 200, 'Logged out successfully.');
  } catch (err) {
    next(err);
  }
};

// ── Get Current User ──────────────────────────────────────────────────

/**
 * GET /api/auth/me
 * Return the authenticated user's profile.
 * Requires authentication.
 */
const getMe = async (req, res, next) => {
  try {
    // req.user is already set by the authenticate middleware
    const user = await UserModel.findById(req.user.id);
    if (!user) return sendError(res, 404, 'User not found.');

    return sendSuccess(res, 200, 'User profile retrieved.', {
      id:        user.id,
      name:      user.name,
      email:     user.email,
      role:      user.role,
      createdAt: user.created_at,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { register, login, refresh, logout, getMe };
