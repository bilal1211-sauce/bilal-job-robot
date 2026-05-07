/**
 * jobRoutes.js — Job listing route definitions
 * Base path: /api/jobs
 */

'use strict';

const router = require('express').Router();
const jobsController = require('../controllers/jobsController');

// Public routes — no auth required for browsing jobs

// GET /api/jobs/meta/filters — must be BEFORE /:id to avoid route conflict
router.get('/meta/filters', jobsController.getFilterOptions);

// GET /api/jobs — paginated, filtered list
router.get('/', jobsController.getJobs);

// GET /api/jobs/:id — single job detail
router.get('/:id', jobsController.getJob);

module.exports = router;

