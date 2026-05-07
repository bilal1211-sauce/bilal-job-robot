/**
 * authValidators.js — Input validation rules for auth endpoints
 *
 * Uses express-validator to validate and sanitize all incoming
 * data BEFORE it reaches the controller.
 *
 * Why validate here and not in the controller?
 * - Separation of concerns: controllers stay clean
 * - Reusable: same validator can be used on multiple routes
 * - Fail early: bad input is rejected before any DB call
 */

'use strict';

const { body, validationResult } = require('express-validator');
const { sendError } = require('../utils/apiResponse');

// ── Validation rule sets ─────────────────────────────────────────────

/**
 * Rules for POST /api/auth/register
 */
const registerRules = [
  body('name')
    .trim()
    .notEmpty().withMessage('Name is required.')
    .isLength({ min: 2, max: 100 }).withMessage('Name must be between 2 and 100 characters.')
    .escape(),                           // strip HTML entities (XSS protection)

  body('email')
    .trim()
    .notEmpty().withMessage('Email is required.')
    .isEmail().withMessage('Please provide a valid email address.')
    .normalizeEmail()                    // lowercase + strip dots in gmail, etc.
    .isLength({ max: 255 }).withMessage('Email is too long.'),

  body('password')
    .notEmpty().withMessage('Password is required.')
    .isLength({ min: 8 }).withMessage('Password must be at least 8 characters.')
    .isLength({ max: 72 }).withMessage('Password must not exceed 72 characters.')  // bcrypt limit
    .matches(/[A-Z]/).withMessage('Password must contain at least one uppercase letter.')
    .matches(/[0-9]/).withMessage('Password must contain at least one number.'),

  body('confirmPassword')
    .notEmpty().withMessage('Please confirm your password.')
    .custom((value, { req }) => {
      if (value !== req.body.password) {
        throw new Error('Passwords do not match.');
      }
      return true;
    }),
];

/**
 * Rules for POST /api/auth/login
 */
const loginRules = [
  body('email')
    .trim()
    .notEmpty().withMessage('Email is required.')
    .isEmail().withMessage('Please provide a valid email address.')
    .normalizeEmail(),

  body('password')
    .notEmpty().withMessage('Password is required.'),
];

/**
 * Middleware to check validation results.
 * Place this AFTER the rule arrays in any route definition.
 * If validation fails, returns 422 with the error list immediately.
 *
 * Usage in routes:
 *   router.post('/register', registerRules, validate, authController.register);
 */
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    // Map to a clean array: [{ field, message }]
    const formatted = errors.array().map((err) => ({
      field:   err.path,
      message: err.msg,
    }));
    return sendError(res, 422, 'Validation failed. Please check the highlighted fields.', null, formatted);
  }
  next();
};

module.exports = { registerRules, loginRules, validate };
