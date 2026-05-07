/**
 * bookmarkController.js — HTTP handlers for /api/bookmarks
 */

'use strict';

const BookmarkModel = require('../models/BookmarkModel');
const JobModel      = require('../models/JobModel');
const { sendSuccess, sendError } = require('../utils/apiResponse');

/**
 * GET /api/bookmarks
 * Get all bookmarks for the authenticated user.
 */
const getBookmarks = async (req, res, next) => {
  try {
    const bookmarks = await BookmarkModel.findByUser(req.user.id);

    const formatted = bookmarks.map((b) => ({
      ...b,
      skills: b.skills ? (typeof b.skills === 'string' ? JSON.parse(b.skills) : b.skills) : [],
    }));

    return sendSuccess(res, 200, 'Bookmarks retrieved.', formatted);
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/bookmarks/:jobId
 * Bookmark a job.
 */
const addBookmark = async (req, res, next) => {
  try {
    const jobId = parseInt(req.params.jobId, 10);
    if (!jobId) return sendError(res, 400, 'Invalid job ID.');

    // Verify job exists
    const job = await JobModel.findById(jobId);
    if (!job) return sendError(res, 404, 'Job not found.');

    // Check for duplicate
    const already = await BookmarkModel.exists(req.user.id, jobId);
    if (already) return sendError(res, 409, 'Job is already bookmarked.');

    await BookmarkModel.create(req.user.id, jobId);
    return sendSuccess(res, 201, 'Job bookmarked successfully.');
  } catch (err) {
    next(err);
  }
};

/**
 * DELETE /api/bookmarks/:jobId
 * Remove a bookmark.
 */
const removeBookmark = async (req, res, next) => {
  try {
    const jobId = parseInt(req.params.jobId, 10);
    if (!jobId) return sendError(res, 400, 'Invalid job ID.');

    const deleted = await BookmarkModel.remove(req.user.id, jobId);
    if (!deleted) return sendError(res, 404, 'Bookmark not found.');

    return sendSuccess(res, 200, 'Bookmark removed.');
  } catch (err) {
    next(err);
  }
};

module.exports = { getBookmarks, addBookmark, removeBookmark };
