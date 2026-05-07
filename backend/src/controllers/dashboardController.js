/**
 * dashboardController.js — Stats and analytics for the dashboard page
 */

'use strict';

const { pool } = require('../config/db');
const { sendSuccess } = require('../utils/apiResponse');

/**
 * GET /api/dashboard/stats
 * Returns aggregate stats for the dashboard.
 * Public endpoint (no auth) — shows platform-wide numbers.
 */
const getStats = async (req, res, next) => {
  try {
    // Run all queries in parallel for speed
    const [
      [totalRows],
      [todayRows],
      [weeklyRows],
      [byTypeRows],
      [bySourceRows],
      [recentScrapeRows],
    ] = await Promise.all([

      // Total active jobs
      pool.execute('SELECT COUNT(*) AS total FROM jobs WHERE is_active = 1'),

      // Jobs added today
      pool.execute(
        'SELECT COUNT(*) AS today FROM jobs WHERE is_active = 1 AND DATE(scraped_at) = CURDATE()'
      ),

      // Jobs added in the last 7 days (day-by-day breakdown for chart)
      pool.execute(`
        SELECT 
          DATE(scraped_at) AS date,
          COUNT(*) AS count
        FROM jobs
        WHERE is_active = 1 AND scraped_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)
        GROUP BY DATE(scraped_at)
        ORDER BY date ASC
      `),

      // Jobs by type (for pie/bar chart)
      pool.execute(`
        SELECT job_type, COUNT(*) AS count
        FROM jobs
        WHERE is_active = 1
        GROUP BY job_type
        ORDER BY count DESC
      `),

      // Jobs by source
      pool.execute(`
        SELECT source, COUNT(*) AS count
        FROM jobs
        WHERE is_active = 1
        GROUP BY source
        ORDER BY count DESC
      `),

      // Last scrape run info
      pool.execute(`
        SELECT source, jobs_inserted, status, ran_at
        FROM scrape_logs
        ORDER BY ran_at DESC
        LIMIT 5
      `),
    ]);

    return sendSuccess(res, 200, 'Dashboard stats retrieved.', {
      totalJobs:   totalRows[0].total,
      jobsToday:   todayRows[0].today,
      weeklyTrend: weeklyRows,
      byType:      byTypeRows,
      bySource:    bySourceRows,
      recentScrapes: recentScrapeRows,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/dashboard/notifications
 * Get unread notifications for the authenticated user.
 */
const getNotifications = async (req, res, next) => {
  try {
    const [rows] = await pool.execute(
      `SELECT 
         n.id, n.message, n.is_read, n.created_at,
         j.id AS job_id, j.title AS job_title, j.company
       FROM notifications n
       LEFT JOIN jobs j ON n.job_id = j.id
       WHERE n.user_id = ?
       ORDER BY n.created_at DESC
       LIMIT 50`,
      [req.user.id]
    );

    const unreadCount = rows.filter((n) => !n.is_read).length;

    return sendSuccess(res, 200, 'Notifications retrieved.', {
      notifications: rows,
      unreadCount,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * PATCH /api/dashboard/notifications/read
 * Mark all notifications as read for the authenticated user.
 */
const markNotificationsRead = async (req, res, next) => {
  try {
    await pool.execute(
      'UPDATE notifications SET is_read = 1 WHERE user_id = ? AND is_read = 0',
      [req.user.id]
    );
    return sendSuccess(res, 200, 'All notifications marked as read.');
  } catch (err) {
    next(err);
  }
};

module.exports = { getStats, getNotifications, markNotificationsRead };
