/**
 * JobModel.js — Database queries for the jobs table
 *
 * All queries use parameterized statements to prevent SQL injection.
 * Complex filtering is built safely using a whitelist-based
 * dynamic query builder — never string-interpolating user input.
 */

'use strict';

const { pool } = require('../config/db');

// ── Allowed filter columns (whitelist prevents SQL injection via column names)
const ALLOWED_SORT_COLUMNS = ['scraped_at', 'posted_at', 'title', 'company'];
const ALLOWED_JOB_TYPES    = ['full-time', 'part-time', 'internship', 'remote', 'contract'];

/**
 * Get paginated job listings with optional filters.
 *
 * @param {object} options
 * @param {string}  options.search    - Full-text search query
 * @param {string}  options.location  - Location filter
 * @param {string}  options.jobType   - Job type filter
 * @param {string}  options.skill     - Skill filter (searches JSON skills column)
 * @param {string}  options.source    - Source site filter
 * @param {string}  options.sortBy    - Column to sort by
 * @param {string}  options.sortOrder - 'ASC' or 'DESC'
 * @param {number}  options.page      - Page number (1-indexed)
 * @param {number}  options.limit     - Items per page (max 50)
 * @returns {{ jobs: array, total: number }}
 */
async function findAll({ search, location, jobType, skill, source, sortBy = 'scraped_at', sortOrder = 'DESC', page = 1, limit = 20 } = {}) {
  // Clamp and sanitize pagination values
  const safePage  = Math.max(1, parseInt(page, 10) || 1);
  const safeLimit = Math.min(50, Math.max(1, parseInt(limit, 10) || 20));
  const offset    = (safePage - 1) * safeLimit;

  // Whitelist sort column and order to prevent injection via ORDER BY
  const safeSortBy    = ALLOWED_SORT_COLUMNS.includes(sortBy) ? sortBy : 'scraped_at';
  const safeSortOrder = sortOrder === 'ASC' ? 'ASC' : 'DESC';

  // Build WHERE clause dynamically using parameterized placeholders
  const conditions = ['j.is_active = 1'];
  const params     = [];

  if (search) {
    // Use MySQL FULLTEXT search for fast, indexed text search
    conditions.push('MATCH(j.title, j.company, j.description) AGAINST (? IN BOOLEAN MODE)');
    params.push(`${search}*`);
  }

  if (location) {
    conditions.push('j.location LIKE ?');
    params.push(`%${location}%`);
  }

  if (jobType && ALLOWED_JOB_TYPES.includes(jobType)) {
    conditions.push('j.job_type = ?');
    params.push(jobType);
  }

  if (skill) {
    // JSON_CONTAINS for searching within skills JSON array
    conditions.push('JSON_CONTAINS(j.skills, ?)');
    params.push(JSON.stringify(skill));
  }

  if (source) {
    conditions.push('j.source = ?');
    params.push(source);
  }

  const whereClause = conditions.join(' AND ');

  // Count total matching rows (for pagination metadata)
  const [countRows] = await pool.execute(
    `SELECT COUNT(*) AS total FROM jobs j WHERE ${whereClause}`,
    params
  );
  const total = countRows[0].total;

  // Fetch the page of results
  // Note: LIMIT and OFFSET are cast to integers — safe to interpolate
  const [jobs] = await pool.execute(
    `SELECT 
       j.id, j.title, j.company, j.location, j.job_type,
       j.skills, j.salary_range, j.source, j.source_url,
       j.posted_at, j.scraped_at
     FROM jobs j
     WHERE ${whereClause}
     ORDER BY j.${safeSortBy} ${safeSortOrder}
     LIMIT ${safeLimit} OFFSET ${offset}`,
    params
  );

  return { jobs, total };
}

/**
 * Find a single job by ID.
 *
 * @param {number} id
 * @returns {object|null}
 */
async function findById(id) {
  const [rows] = await pool.execute(
    `SELECT 
       id, title, company, location, job_type, description,
       skills, salary_range, source, source_url, posted_at, scraped_at
     FROM jobs WHERE id = ? AND is_active = 1 LIMIT 1`,
    [id]
  );
  return rows[0] || null;
}

/**
 * Insert a new job (called by the Python scraper via the backend API
 * or directly via the scraper's DB connector).
 *
 * @param {object} jobData
 * @returns {number} insertId
 */
async function create({ title, company, location, jobType, description, skills, salaryRange, source, sourceUrl, postedAt }) {
  const [result] = await pool.execute(
    `INSERT INTO jobs 
       (title, company, location, job_type, description, skills, salary_range, source, source_url, posted_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      title, company, location, jobType || 'full-time',
      description || null,
      skills ? JSON.stringify(skills) : null,
      salaryRange || null,
      source, sourceUrl,
      postedAt || null,
    ]
  );
  return result.insertId;
}

/**
 * Get all unique sources (for filter UI dropdown).
 * @returns {string[]}
 */
async function getSources() {
  const [rows] = await pool.execute(
    'SELECT DISTINCT source FROM jobs WHERE is_active = 1 ORDER BY source'
  );
  return rows.map((r) => r.source);
}

/**
 * Get all unique locations (for filter UI dropdown).
 * @returns {string[]}
 */
async function getLocations() {
  const [rows] = await pool.execute(
    'SELECT DISTINCT location FROM jobs WHERE is_active = 1 ORDER BY location'
  );
  return rows.map((r) => r.location);
}

module.exports = { findAll, findById, create, getSources, getLocations };
