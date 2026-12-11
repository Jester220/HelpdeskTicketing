/**
 * Role-based authorization middleware.
 * Must be placed after `authenticate` so `req.user` is populated from MySQL.
 * Never trusts client-supplied roles or IDs.
 */
function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized: authentication required.',
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: you do not have permission to perform this action.',
      });
    }

    return next();
  };
}

module.exports = {
  requireRole,
};
