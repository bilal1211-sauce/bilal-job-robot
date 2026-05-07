/**
 * UserModel.js — Database queries for the users table
 *
 * All queries use parameterized statements (pool.execute)
 * to prevent SQL injection at the database driver level.
 *
 * This model layer ONLY handles data access — no business
 * logic, no HTTP concerns. Controllers call these methods.
 */

'use strict';

const { pool } = require('../config/db');

/**
 * Find a user by their email address.
 * Used during login to retrieve the user for password comparison.
 *
 * @param {string} email
 * @returns {object|null} user row or null
 */
async function findByEmail(email) {
  const [rows] = await pool.execute(
    'SELECT id, name, email, password_hash, role, is_active, created_at FROM users WHERE email = ? LIMIT 1',
    [email]
  );
  return rows[0] || null;
}

/**
 * Find a user by their ID.
 * Used by the JWT middleware to attach the user to req.user.
 *
 * @param {number} id
 * @returns {object|null}
 */
async function findById(id) {
  const [rows] = await pool.execute(
    'SELECT id, name, email, role, is_active, created_at FROM users WHERE id = ? LIMIT 1',
    [id]
  );
  return rows[0] || null;
}

/**
 * Create a new user record.
 * Note: password must be pre-hashed before calling this function.
 *
 * @param {object} params
 * @param {string} params.name
 * @param {string} params.email
 * @param {string} params.passwordHash  - bcrypt hash, NOT raw password
 * @returns {number} insertId of the new user
 */
async function create({ name, email, passwordHash }) {
  const [result] = await pool.execute(
    'INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)',
    [name, email, passwordHash]
  );
  return result.insertId;
}

/**
 * Check if an email is already registered.
 * Used for registration uniqueness validation.
 *
 * @param {string} email
 * @returns {boolean}
 */
async function emailExists(email) {
  const [rows] = await pool.execute(
    'SELECT 1 FROM users WHERE email = ? LIMIT 1',
    [email]
  );
  return rows.length > 0;
}

/**
 * Store a hashed refresh token for a user.
 * Called after successful login/register.
 *
 * @param {number} userId
 * @param {string} tokenHash   - bcrypt hash of the refresh token
 * @param {Date}   expiresAt
 */
async function saveRefreshToken(userId, tokenHash, expiresAt) {
  await pool.execute(
    'INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES (?, ?, ?)',
    [userId, tokenHash, expiresAt]
  );
}

/**
 * Find an active refresh token record by user ID.
 * Used during token refresh to verify the token.
 *
 * @param {number} userId
 * @returns {object|null}
 */
async function findRefreshToken(userId) {
  const [rows] = await pool.execute(
    `SELECT id, token_hash, expires_at 
     FROM refresh_tokens 
     WHERE user_id = ? AND expires_at > NOW() 
     ORDER BY created_at DESC 
     LIMIT 1`,
    [userId]
  );
  return rows[0] || null;
}

/**
 * Delete all refresh tokens for a user.
 * Called on logout to invalidate all sessions.
 *
 * @param {number} userId
 */
async function deleteRefreshTokens(userId) {
  await pool.execute(
    'DELETE FROM refresh_tokens WHERE user_id = ?',
    [userId]
  );
}

module.exports = {
  findByEmail,
  findById,
  create,
  emailExists,
  saveRefreshToken,
  findRefreshToken,
  deleteRefreshTokens,
};
