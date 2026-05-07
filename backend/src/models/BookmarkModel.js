/**
 * BookmarkModel.js — DB queries for the bookmarks table
 */

'use strict';

const { pool } = require('../config/db');

/**
 * Get all bookmarked jobs for a user (with full job details).
 * @param {number} userId
 * @returns {array}
 */
async function findByUser(userId) {
  const [rows] = await pool.execute(
    `SELECT 
       b.id AS bookmark_id, b.created_at AS bookmarked_at,
       j.id, j.title, j.company, j.location, j.job_type,
       j.skills, j.salary_range, j.source, j.source_url, j.posted_at
     FROM bookmarks b
     JOIN jobs j ON b.job_id = j.id AND j.is_active = 1
     WHERE b.user_id = ?
     ORDER BY b.created_at DESC`,
    [userId]
  );
  return rows;
}

/**
 * Check if a user has bookmarked a specific job.
 * @param {number} userId
 * @param {number} jobId
 * @returns {boolean}
 */
async function exists(userId, jobId) {
  const [rows] = await pool.execute(
    'SELECT 1 FROM bookmarks WHERE user_id = ? AND job_id = ? LIMIT 1',
    [userId, jobId]
  );
  return rows.length > 0;
}

/**
 * Add a bookmark.
 * @param {number} userId
 * @param {number} jobId
 * @returns {number} insertId
 */
async function create(userId, jobId) {
  const [result] = await pool.execute(
    'INSERT INTO bookmarks (user_id, job_id) VALUES (?, ?)',
    [userId, jobId]
  );
  return result.insertId;
}

/**
 * Remove a bookmark.
 * @param {number} userId
 * @param {number} jobId
 * @returns {boolean} true if deleted
 */
async function remove(userId, jobId) {
  const [result] = await pool.execute(
    'DELETE FROM bookmarks WHERE user_id = ? AND job_id = ?',
    [userId, jobId]
  );
  return result.affectedRows > 0;
}

module.exports = { findByUser, exists, create, remove };
