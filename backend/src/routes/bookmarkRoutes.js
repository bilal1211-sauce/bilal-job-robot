/**
 * bookmarkRoutes.js — Bookmark route definitions
 * Base path: /api/bookmarks
 * All routes require authentication.
 */

'use strict';

const router = require('express').Router();
const bookmarkController = require('../controllers/bookmarkController');
const { authenticate }   = require('../middleware/authMiddleware');

// All bookmark routes are protected
router.use(authenticate);

router.get('/',         bookmarkController.getBookmarks);
router.post('/:jobId',  bookmarkController.addBookmark);
router.delete('/:jobId',bookmarkController.removeBookmark);

module.exports = router;

