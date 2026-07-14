/**
 * Role-Based Access Control Middleware
 * Restricts route access to specified roles.
 * Must be used AFTER the authenticate middleware.
 */

const { errorResponse } = require('../utils/helpers');

/**
 * Authorize middleware factory.
 * @param {...string} roles - Allowed roles (e.g., 'admin', 'designer', 'user')
 */
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return errorResponse(res, 'Authentication required.', 401);
    }

    if (!roles.includes(req.user.role)) {
      return errorResponse(
        res,
        `Access forbidden. Required role: ${roles.join(' or ')}.`,
        403
      );
    }

    next();
  };
};

/**
 * Resource ownership guard.
 * Ensures user can only access/modify their own resources,
 * unless they are an admin.
 * @param {string} paramName - URL param name containing the target user ID
 */
const ownResourceOrAdmin = (paramName = 'userId') => {
  return (req, res, next) => {
    if (!req.user) {
      return errorResponse(res, 'Authentication required.', 401);
    }

    const targetId = parseInt(req.params[paramName]);
    const currentUserId = req.user.id;
    const isAdmin = req.user.role === 'admin';

    if (!isAdmin && currentUserId !== targetId) {
      return errorResponse(res, 'Access forbidden. You can only access your own resources.', 403);
    }

    next();
  };
};

/**
 * Email verification guard.
 * Ensures the authenticated user has verified their email.
 */
const requireVerified = (req, res, next) => {
  if (!req.user) {
    return errorResponse(res, 'Authentication required.', 401);
  }

  if (!req.user.is_verified) {
    return errorResponse(res, 'Email verification required. Please verify your email address.', 403);
  }

  next();
};

module.exports = { authorize, ownResourceOrAdmin, requireVerified };
