/**
 * ROLE & TICKET ACCESS AUTHORIZATION HELPERS (F3 / F4)
 * --------------------------------------------------------------------------
 * Preserves Member 1's `authMiddleware.js` untouched while providing
 * reusable role and object-level visibility checks for ticket routes.
 */

const VALID_ROLES = new Set(['user', 'agent', 'admin']);

/**
 * Express middleware restricting route access to one or more allowed roles.
 * Requires `authenticate` to have populated `req.user`.
 */
function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !VALID_ROLES.has(req.user.role)) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized: authenticated user context is required.',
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

/**
 * Determine whether `user` is authorized to view `ticket`.
 * - admin: all tickets
 * - agent: only tickets assigned to them
 * - user:  only tickets created by them
 */
function canViewTicket(user, ticket) {
  if (!user || !ticket) return false;

  if (user.role === 'admin') {
    return true;
  }

  if (user.role === 'agent') {
    return ticket.assigned_to !== null && Number(ticket.assigned_to) === Number(user.id);
  }

  if (user.role === 'user') {
    return Number(ticket.created_by) === Number(user.id);
  }

  return false;
}

module.exports = {
  VALID_ROLES,
  authorizeRoles,
  canViewTicket,
};
