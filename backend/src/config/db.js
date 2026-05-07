/**
 * db.js — MySQL connection pool using mysql2/promise
 *
 * Uses a connection pool (not a single connection) for:
 * - Efficiency: connections are reused across requests
 * - Reliability: pool manages connection limits and retries
 * - Security: parameterized queries via pool.execute() prevent SQL injection
 *
 * Usage anywhere in the app:
 *   const pool = require('./config/db');
 *   const [rows] = await pool.execute('SELECT * FROM jobs WHERE id = ?', [id]);
 */

const mysql = require('mysql2/promise');
const { db: dbConfig, NODE_ENV } = require('./env');
const logger = require('../utils/logger');

const pool = mysql.createPool({
  host:               dbConfig.host,
  port:               dbConfig.port,
  user:               dbConfig.user,
  password:           dbConfig.password,
  database:           dbConfig.database,

  // Pool configuration
  connectionLimit:    10,       // Max concurrent DB connections
  waitForConnections: true,     // Queue requests when pool is full
  queueLimit:         0,        // Unlimited queue size

  // Security & reliability settings
  charset:            'utf8mb4',
  timezone:           '+00:00', // Always store timestamps in UTC
  multipleStatements: false,    // Prevent multi-statement injection attacks
  dateStrings:        false,

  // Keep connections alive
  enableKeepAlive:    true,
  keepAliveInitialDelay: 0,
});

/**
 * Verify database connectivity on startup.
 * Logs success or exits the process on failure.
 */
async function initDb() {
  try {
    const conn = await pool.getConnection();
    await conn.ping();
    conn.release();
    logger.info(`[DB] Connected to MySQL database "${dbConfig.database}" at ${dbConfig.host}:${dbConfig.port}`);
  } catch (err) {
    logger.error(`[DB] Could not connect to MySQL: ${err.message}`);
    if (NODE_ENV === 'production') process.exit(1);
    throw err;
  }
}

module.exports = { pool, initDb };
