const { query } = require('../database');

/**
 * TEMPORARY AUTHENTICATION MIDDLEWARE
 * --------------------------------------------------------------------------
 * Reads `x-user-id` from request headers, loads the matching user record
 * from MySQL, and attaches it to `req.user`.
 *
 * Isolated in this single file so it can be cleanly replaced with real JWT
 * authentication when implementing F1 and F2.
 */
async function authenticate(req, res, next) {
  try {
    const rawUserId = req.headers['x-user-id'];
    const userIdStr = typeof rawUserId === 'string' ? rawUserId.trim() : '';

    if (!/^[1-9]\d*$/.test(userIdStr)) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized: missing or invalid x-user-id header.',
      });
    }

    const userId = Number(userIdStr);
    const rows = await query(
      'SELECT id, name, email, role, created_at FROM users WHERE id = ? LIMIT 1',
      [userId]
    );

    if (!rows || rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized: user not found.',
      });
    }

    req.user = rows[0];
    return next();
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  authenticate,
};
