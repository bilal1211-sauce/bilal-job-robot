/**
 * jobsController.js — HTTP handlers for /api/jobs endpoints
 */

'use strict';

const JobModel = require('../models/JobModel');
const BookmarkModel = require('../models/BookmarkModel');
const { sendSuccess, sendError, sendPaginated } = require('../utils/apiResponse');

/**
 * GET /api/jobs
 * Paginated, filterable job listings.
 * Query params: search, location, jobType, skill, source, page, limit, sortBy, sortOrder
 */
const getJobs = async (req, res, next) => {
  try {
    const { search, location, jobType, skill, source, page, limit, sortBy, sortOrder } = req.query;

    const { jobs, total } = await JobModel.findAll({
      search, location, jobType, skill, source,
      sortBy, sortOrder,
      page:  parseInt(page, 10)  || 1,
      limit: parseInt(limit, 10) || 20,
    });

    // Parse skills JSON string to array for each job
    const formatted = jobs.map((job) => ({
      ...job,
      skills: job.skills ? (typeof job.skills === 'string' ? JSON.parse(job.skills) : job.skills) : [],
    }));

    const safePage  = Math.max(1, parseInt(page, 10) || 1);
    const safeLimit = Math.min(50, Math.max(1, parseInt(limit, 10) || 20));

    return sendPaginated(res, formatted, total, safePage, safeLimit);
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/jobs/:id
 * Get a single job by ID.
 */
const getJob = async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (!id || id < 1) return sendError(res, 400, 'Invalid job ID.');

    const job = await JobModel.findById(id);
    if (!job) return sendError(res, 404, 'Job not found.');

    // Parse skills JSON
    const formatted = {
      ...job,
      skills: job.skills ? (typeof job.skills === 'string' ? JSON.parse(job.skills) : job.skills) : [],
    };

    return sendSuccess(res, 200, 'Job retrieved.', formatted);
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/jobs/meta/filters
 * Return all available sources and locations for filter dropdowns.
 */
const getFilterOptions = async (req, res, next) => {
  try {
    const [sources, locations] = await Promise.all([
      JobModel.getSources(),
      JobModel.getLocations(),
    ]);

    return sendSuccess(res, 200, 'Filter options retrieved.', {
      sources,
      locations,
      jobTypes: ['full-time', 'part-time', 'internship', 'remote', 'contract'],
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { getJobs, getJob, getFilterOptions };
