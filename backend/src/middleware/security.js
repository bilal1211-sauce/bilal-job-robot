/**
 * security.js — Express security middleware stack
 *
 * Applied globally in app.js before any route handler.
 * Protects against common web vulnerabilities:
 *
 * ┌─────────────────────────────────────────────────────────────┐
 * │ Middleware       │ Protects Against                         │
 * ├─────────────────────────────────────────────────────────────┤
 * │ helmet           │ Security headers (XSS, clickjacking...)  │
 * │ cors             │ Unauthorized cross-origin requests       │
 * │ express-rate-limit│ Brute force, DDoS                      │
 * │ express-validator│ Input validation / sanitization         │
 * │ xss-clean        │ XSS payloads in request body/query      │
 * │ mongoSanitize    │ NoSQL injection (extra safety layer)     │
 * │ json size limit  │ Request body overflow attacks           │
 * └─────────────────────────────────────────────────────────────┘
 */

const helmet        = require('helmet');
const cors          = require('cors');
const rateLimit     = require('express-rate-limit');
const xssClean      = require('xss-clean');
const mongoSanitize = require('express-mongo-sanitize');
const express       = require('express');
const morgan        = require('morgan');

const { cors: corsConfig, rateLimit: rateLimitConfig, NODE_ENV } = require('../config/env');
const logger = require('../utils/logger');

/**
 * Apply all global security middleware to the Express app.
 * @param {object} app - Express application instance
 */
function applySecurityMiddleware(app) {

  // ── 1. Helmet: set secure HTTP response headers ─────────────
  app.use(helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc:  ["'self'"],
        scriptSrc:   ["'self'"],
        styleSrc:    ["'self'", 'https://fonts.googleapis.com'],
        fontSrc:     ["'self'", 'https://fonts.gstatic.com'],
        imgSrc:      ["'self'", 'data:'],
        connectSrc:  ["'self'"],
        frameSrc:    ["'none'"],
        objectSrc:   ["'none'"],
      },
    },
    crossOriginEmbedderPolicy: false, // Relaxed for API server
  }));

  // ── 2. CORS: only allow configured origins ──────────────────
  app.use(cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (mobile apps, Postman in dev)
      if (!origin && NODE_ENV !== 'production') return callback(null, true);
      if (corsConfig.allowedOrigins.includes(origin)) return callback(null, true);
      callback(new Error(`CORS policy: origin "${origin}" is not allowed.`));
    },
    methods:            ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    allowedHeaders:     ['Content-Type', 'Authorization', 'X-CSRF-Token'],
    credentials:        true,
    optionsSuccessStatus: 200,
  }));

  // ── 3. Body parsing with size limits ────────────────────────
  // 10kb limit prevents request body overflow attacks
  app.use(express.json({ limit: '10kb' }));
  app.use(express.urlencoded({ extended: true, limit: '10kb' }));

  // ── 4. HTTP request logger (dev only) ───────────────────────
  if (NODE_ENV === 'development') {
    app.use(morgan('dev', {
      stream: { write: (msg) => logger.http(msg.trim()) },
    }));
  }

  // ── 5. XSS Sanitization: strip HTML/JS from req body/query ──
  app.use(xssClean());

  // ── 6. NoSQL injection sanitization ─────────────────────────
  app.use(mongoSanitize());

  // ── 7. Global rate limiter ───────────────────────────────────
  const globalLimiter = rateLimit({
    windowMs:   rateLimitConfig.windowMs,
    max:        rateLimitConfig.max,
    standardHeaders: true,   // Return RateLimit-* headers
    legacyHeaders:   false,  // Disable X-RateLimit-* headers
    message: {
      success: false,
      message: 'Too many requests. Please slow down and try again later.',
    },
    skip: (req) => NODE_ENV === 'development', // Skip in dev for convenience
  });
  app.use('/api', globalLimiter);
}

/**
 * Stricter rate limiter for authentication routes.
 * 10 requests per minute maximum.
 */
const authRateLimiter = rateLimit({
  windowMs: 60_000,
  max:      rateLimitConfig.authMax,
  message: {
    success: false,
    message: 'Too many authentication attempts. Please wait 1 minute.',
  },
});

module.exports = { applySecurityMiddleware, authRateLimiter };
