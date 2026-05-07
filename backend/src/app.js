/**
 * app.js — Express application entry point
 *
 * Responsibilities:
 *  1. Load and validate environment variables
 *  2. Apply security middleware
 *  3. Register API routes
 *  4. Register 404 and global error handlers
 *  5. Connect to MySQL and start the HTTP server
 *
 * Architecture note:
 *  This file only wires things together — business logic lives
 *  in controllers/, services/, and models/.
 */

'use strict';

// ── Load environment first (before any other imports that need env) ──
const env = require('./config/env');

const express = require('express');
const { applySecurityMiddleware } = require('./middleware/security');
const { errorHandler, notFoundHandler } = require('./middleware/errorHandler');
const { initDb } = require('./config/db');
const logger = require('./utils/logger');

// ── Import route modules (Phase 2 & 3 will populate these) ──────────
const authRoutes         = require('./routes/authRoutes');
const jobRoutes          = require('./routes/jobRoutes');
const bookmarkRoutes     = require('./routes/bookmarkRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const dashboardRoutes    = require('./routes/dashboardRoutes');

const app = express();

// ── Security Middleware ──────────────────────────────────────────────
applySecurityMiddleware(app);

// ── Health Check (unauthenticated, for uptime monitors) ─────────────
app.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    status: 'healthy',
    environment: env.NODE_ENV,
    timestamp: new Date().toISOString(),
  });
});

// ── API Routes ───────────────────────────────────────────────────────
app.use('/api/auth',          authRoutes);
app.use('/api/jobs',          jobRoutes);
app.use('/api/bookmarks',     bookmarkRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/dashboard',     dashboardRoutes);

// ── 404 Handler (must be after all routes) ───────────────────────────
app.use(notFoundHandler);

// ── Global Error Handler (must be last middleware) ───────────────────
app.use(errorHandler);

// ── Start Server ─────────────────────────────────────────────────────
async function startServer() {
  try {
    // Verify DB connection before accepting traffic
    await initDb();

    const server = app.listen(env.PORT, () => {
      logger.info(`[SERVER] Bilal Job Searching Robot API running`);
      logger.info(`[SERVER] Environment : ${env.NODE_ENV}`);
      logger.info(`[SERVER] Port        : ${env.PORT}`);
      logger.info(`[SERVER] Health      : http://localhost:${env.PORT}/health`);
    });

    // Handle graceful shutdown on SIGTERM / SIGINT (Ctrl+C)
    const shutdown = (signal) => {
      logger.warn(`[SERVER] ${signal} received. Shutting down gracefully...`);
      server.close(() => {
        logger.info('[SERVER] HTTP server closed.');
        process.exit(0);
      });
      // Force exit after 10s if connections hang
      setTimeout(() => process.exit(1), 10_000);
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT',  () => shutdown('SIGINT'));

    // Handle uncaught exceptions — log and exit (let process manager restart)
    process.on('uncaughtException', (err) => {
      logger.error('[FATAL] Uncaught Exception:', err);
      process.exit(1);
    });

    process.on('unhandledRejection', (reason) => {
      logger.error('[FATAL] Unhandled Promise Rejection:', reason);
      process.exit(1);
    });

  } catch (err) {
    logger.error('[SERVER] Failed to start:', err);
    process.exit(1);
  }
}

startServer();

module.exports = app; // Export for testing
