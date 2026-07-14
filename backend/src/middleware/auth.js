/**
 * JWT Authentication Middleware
 * Verifies Bearer token from Authorization header and attaches
 * decoded user info to req.user.
 */

const { verifyAccessToken } = require('../utils/jwt');
const { executeQuery } = require('../config/db');
const { errorResponse } = require('../utils/helpers');
const logger = require('../utils/logger');

/**
 * Authenticate middleware — validates JWT and populates req.user.
 */
const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return errorResponse(res, 'Access denied. No token provided.', 401);
    }

    const token = authHeader.split(' ')[1];

    if (!token) {
      return errorResponse(res, 'Access denied. Invalid token format.', 401);
    }

    const decoded = verifyAccessToken(token);

    // Fetch fresh user data from DB (ensures user still exists and is active)
    const result = await executeQuery(
      `SELECT id, name, email, role, is_verified, is_active, avatar_url
       FROM Users
       WHERE id = @id AND is_active = 1`,
      { id: decoded.id }
    );

    if (!result.recordset.length) {
      return errorResponse(res, 'User not found or account deactivated.', 401);
    }

    req.user = result.recordset[0];
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return errorResponse(res, 'Token has expired. Please login again.', 401);
    }
    if (error.name === 'JsonWebTokenError') {
      return errorResponse(res, 'Invalid token. Please login again.', 401);
    }
    logger.error('Auth middleware error:', error);
    return errorResponse(res, 'Authentication failed.', 500);
  }
};

/**
 * Optional authentication — populates req.user if token present,
 * but does not block the request if absent.
 */
const optionalAuthenticate = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next();
  }
  return authenticate(req, res, next);
};

module.exports = { authenticate, optionalAuthenticate };
