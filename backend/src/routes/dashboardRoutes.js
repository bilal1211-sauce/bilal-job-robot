/**
 * dashboardRoutes.js — Dashboard route definitions
 * Base path: /api/dashboard
 */

'use strict';

const router = require('express').Router();
const dashboardController = require('../controllers/dashboardController');
const { authenticate }    = require('../middleware/authMiddleware');

// Public — platform stats visible without login
router.get('/stats', dashboardController.getStats);

// Protected — user-specific notifications
router.get('/notifications',        authenticate, dashboardController.getNotifications);
router.patch('/notifications/read', authenticate, dashboardController.markNotificationsRead);

module.exports = router;

