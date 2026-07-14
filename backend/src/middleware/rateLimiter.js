/**
 * Rate Limiting Middleware
 * Protects API from brute force attacks and DDoS.
 * Stricter limits applied to auth endpoints.
 */

const rateLimit = require('express-rate-limit');

/**
 * General API rate limiter — 200 requests per 15 minutes.
 */
const rateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many requests from this IP. Please try again after 15 minutes.',
  },
  skip: (req) => req.path === '/health',
});

/**
 * Auth rate limiter — 10 attempts per 15 minutes.
 * Prevents credential stuffing and brute force on login/register.
 */
const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many authentication attempts. Please try again after 15 minutes.',
  },
  skipSuccessfulRequests: true,
});

/**
 * Upload rate limiter — 20 uploads per hour.
 */
const uploadRateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 20,
  message: {
    success: false,
    message: 'Upload limit reached. Maximum 20 uploads per hour.',
  },
});

module.exports = { rateLimiter, authRateLimiter, uploadRateLimiter };
