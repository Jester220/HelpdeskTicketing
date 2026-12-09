const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { query } = require('../database');

/**
 * CENTRAL JWT AUTHENTICATION MIDDLEWARE
 * --------------------------------------------------------------------------
 * Verifies the Bearer JWT from the Authorization header, loads the user
 * from MySQL, verifies `token_version` to reject sessions invalidated by
 * password resets, and attaches `{ id, name, email, role, created_at }` to
 * `req.user`.
 */
async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (typeof authHeader !== 'string' || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized: missing or invalid Authorization header.',
      });
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized: authentication token is empty.',
      });
    }

    let decoded;
    try {
      decoded = jwt.verify(token, env.jwt.secret);
    } catch (err) {
      return res.status(401).json({
        success: false,
        message:
          err.name === 'TokenExpiredError'
            ? 'Unauthorized: session has expired. Please log in again.'
            : 'Unauthorized: invalid authentication token.',
      });
    }

    const userId = Number(decoded?.userId);
    const tokenVersion = Number(decoded?.tokenVersion);
    if (!Number.isInteger(userId) || userId <= 0 || !Number.isInteger(tokenVersion)) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized: malformed token payload.',
      });
    }

    const rows = await query(
      'SELECT id, name, email, role, token_version, created_at FROM users WHERE id = ? LIMIT 1',
      [userId]
    );

    if (!rows || rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized: user account no longer exists.',
      });
    }

    const user = rows[0];
    if (Number(user.token_version) !== tokenVersion) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized: session is no longer valid. Please log in again.',
      });
    }

    req.user = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      created_at: user.created_at,
    };

    return next();
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  authenticate,
};
