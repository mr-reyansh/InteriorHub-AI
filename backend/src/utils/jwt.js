/**
 * JWT Utilities
 * Token generation and verification helpers for access and refresh tokens.
 */

const jwt = require('jsonwebtoken');

const ACCESS_TOKEN_EXPIRY = process.env.JWT_EXPIRES_IN || '15m';
const REFRESH_TOKEN_EXPIRY = process.env.JWT_REFRESH_EXPIRES_IN || '7d';

/**
 * Generate an access token.
 */
const generateAccessToken = (payload) => {
  return jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: ACCESS_TOKEN_EXPIRY,
    issuer: 'interiorrhub-ai',
    audience: 'interiorrhub-client',
  });
};

/**
 * Generate a refresh token.
 */
const generateRefreshToken = (payload) => {
  return jwt.sign(payload, process.env.JWT_REFRESH_SECRET, {
    expiresIn: REFRESH_TOKEN_EXPIRY,
    issuer: 'interiorrhub-ai',
    audience: 'interiorrhub-client',
  });
};

/**
 * Generate a short-lived verification token (email, password reset).
 */
const generateVerificationToken = (payload) => {
  return jwt.sign(payload, process.env.JWT_VERIFICATION_SECRET, {
    expiresIn: '24h',
  });
};

/**
 * Verify an access token.
 */
const verifyAccessToken = (token) => {
  return jwt.verify(token, process.env.JWT_SECRET, {
    issuer: 'interiorrhub-ai',
    audience: 'interiorrhub-client',
  });
};

/**
 * Verify a refresh token.
 */
const verifyRefreshToken = (token) => {
  return jwt.verify(token, process.env.JWT_REFRESH_SECRET, {
    issuer: 'interiorrhub-ai',
    audience: 'interiorrhub-client',
  });
};

/**
 * Verify an email/reset verification token.
 */
const verifyVerificationToken = (token) => {
  return jwt.verify(token, process.env.JWT_VERIFICATION_SECRET);
};

module.exports = {
  generateAccessToken,
  generateRefreshToken,
  generateVerificationToken,
  verifyAccessToken,
  verifyRefreshToken,
  verifyVerificationToken,
};
