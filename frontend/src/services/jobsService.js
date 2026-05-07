/**
 * jobsService.js — API calls for job-related endpoints
 */

import api from './api';

/**
 * Fetch paginated jobs with filters.
 * @param {object} params - { search, location, jobType, skill, source, page, limit }
 */
export const fetchJobs = (params = {}) =>
  api.get('/jobs', { params }).then((r) => r.data);

/**
 * Fetch a single job by ID.
 * @param {number} id
 */
export const fetchJob = (id) =>
  api.get(`/jobs/${id}`).then((r) => r.data);

/**
 * Fetch filter options (sources, locations, job types).
 */
export const fetchFilterOptions = () =>
  api.get('/jobs/meta/filters').then((r) => r.data);

/**
 * Fetch dashboard stats.
 */
export const fetchDashboardStats = () =>
  api.get('/dashboard/stats').then((r) => r.data);

/**
 * Fetch user bookmarks.
 */
export const fetchBookmarks = () =>
  api.get('/bookmarks').then((r) => r.data);

/**
 * Add a bookmark.
 * @param {number} jobId
 */
export const addBookmark = (jobId) =>
  api.post(`/bookmarks/${jobId}`).then((r) => r.data);

/**
 * Remove a bookmark.
 * @param {number} jobId
 */
export const removeBookmark = (jobId) =>
  api.delete(`/bookmarks/${jobId}`).then((r) => r.data);

/**
 * Fetch user notifications.
 */
export const fetchNotifications = () =>
  api.get('/dashboard/notifications').then((r) => r.data);

/**
 * Mark all notifications as read.
 */
export const markNotificationsRead = () =>
  api.patch('/dashboard/notifications/read').then((r) => r.data);
