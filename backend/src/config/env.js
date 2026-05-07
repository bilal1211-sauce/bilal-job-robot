/**
 * env.js — Central environment variable loader and validator
 *
 * Loads .env file and validates that all required variables are present.
 * The app will crash on startup if any required variable is missing,
 * rather than failing silently in production.
 */

require('dotenv').config();

/**
 * List of required environment variables.
 * Add to this list whenever a new secret/config is needed.
 */
const REQUIRED_VARS = [
  'NODE_ENV',
  'PORT',
  'DB_HOST',
  'DB_PORT',
  'DB_USER',
  'DB_PASSWORD',
  'DB_NAME',
  'JWT_SECRET',
  'JWT_EXPIRES_IN',
  'JWT_REFRESH_SECRET',
  'JWT_REFRESH_EXPIRES_IN',
];

// Validate on startup — fail fast so misconfiguration is caught early
// NOTE: Use === undefined (not falsy) so empty string passwords are allowed
const missing = REQUIRED_VARS.filter((key) => process.env[key] === undefined);

if (missing.length > 0) {
  console.error(
    `[CONFIG ERROR] Missing required environment variables:\n  ${missing.join('\n  ')}\n\nCopy .env.example to .env and fill in all values.`
  );
  process.exit(1);
}

module.exports = {
  NODE_ENV: process.env.NODE_ENV,
  PORT: parseInt(process.env.PORT, 10) || 5000,

  db: {
    host:     process.env.DB_HOST,
    port:     parseInt(process.env.DB_PORT, 10) || 3306,
    user:     process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
  },

  jwt: {
    secret:             process.env.JWT_SECRET,
    expiresIn:          process.env.JWT_EXPIRES_IN,
    refreshSecret:      process.env.JWT_REFRESH_SECRET,
    refreshExpiresIn:   process.env.JWT_REFRESH_EXPIRES_IN,
  },

  cors: {
    allowedOrigins: (process.env.ALLOWED_ORIGINS || 'http://localhost:5173').split(','),
  },

  rateLimit: {
    windowMs:   parseInt(process.env.RATE_LIMIT_WINDOW_MS, 10)    || 60_000,
    max:        parseInt(process.env.RATE_LIMIT_MAX_REQUESTS, 10)  || 100,
    authMax:    parseInt(process.env.AUTH_RATE_LIMIT_MAX, 10)      || 10,
  },
};
