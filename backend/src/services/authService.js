/**
 * authService.js — Auth business logic (token generation)
 *
 * Keeps token-related logic out of the controller.
 * The controller handles HTTP concerns; this service handles
 * the cryptographic operations.
 */

'use strict';

const jwt    = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { jwt: jwtConfig } = require('../config/env');

const BCRYPT_ROUNDS = 12; // High enough to be secure, low enough to be fast

/**
 * Hash a plain text password using bcrypt.
 * 12 rounds = ~300ms on an average server (good balance).
 *
 * @param {string} password - Plain text password
 * @returns {string} bcrypt hash
 */
async function hashPassword(password) {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

/**
 * Compare a plain text password against a bcrypt hash.
 *
 * @param {string} password     - Plain text from login form
 * @param {string} hash         - Stored bcrypt hash
 * @returns {boolean}
 */
async function verifyPassword(password, hash) {
  return bcrypt.compare(password, hash);
}

/**
 * Generate a short-lived JWT access token.
 * Contains minimal claims — only user id and role.
 *
 * @param {object} user - { id, role }
 * @returns {string} signed JWT
 */
function generateAccessToken(user) {
  return jwt.sign(
    { id: user.id, role: user.role },
    jwtConfig.secret,
    { expiresIn: jwtConfig.expiresIn }
  );
}

/**
 * Generate a long-lived opaque refresh token.
 * Stored as a hash in the DB; raw value is sent to the client.
 *
 * @returns {{ raw: string, hash: string, expiresAt: Date }}
 */
async function generateRefreshToken() {
  // 64-byte cryptographically random token
  const raw = crypto.randomBytes(64).toString('hex');

  // Hash before storing — if DB is compromised, tokens are still safe
  const hash = await bcrypt.hash(raw, 8); // fewer rounds = fine, it's random

  // Parse expiry from config (e.g. "7d" → 7 days from now)
  const days = parseInt(jwtConfig.refreshExpiresIn, 10);
  const expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000);

  return { raw, hash, expiresAt };
}

/**
 * Verify a raw refresh token against the stored hash.
 *
 * @param {string} rawToken   - Token from client cookie/body
 * @param {string} storedHash - Hash from DB
 * @returns {boolean}
 */
async function verifyRefreshToken(rawToken, storedHash) {
  return bcrypt.compare(rawToken, storedHash);
}

module.exports = {
  hashPassword,
  verifyPassword,
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
};
