const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { pool, query } = require('../database');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const BCRYPT_ROUNDS = 10;

function sanitizeUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    created_at: user.created_at,
  };
}

function signAuthToken(user) {
  return jwt.sign(
    {
      userId: user.id,
      role: user.role,
      tokenVersion: user.token_version ?? 1,
    },
    env.jwt.secret,
    { expiresIn: env.jwt.expiresIn }
  );
}

function hashResetToken(rawToken) {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

function normalizeEmail(email) {
  return typeof email === 'string' ? email.trim().toLowerCase() : '';
}

function validatePassword(password) {
  if (typeof password !== 'string' || password.length < 8) {
    return 'Password must be at least 8 characters long.';
  }
  if (password.length > 128) {
    return 'Password must be 128 characters or fewer.';
  }
  return null;
}

/**
 * POST /api/auth/register
 * Public signup — always assigns role 'user'.
 */
async function register(req, res, next) {
  try {
    const rawName = req.body?.name;
    const rawEmail = req.body?.email;
    const password = req.body?.password;
    const requestedRole = req.body?.role;

    if (requestedRole !== undefined && requestedRole !== 'user') {
      return res.status(403).json({
        success: false,
        message: 'Admin and agent accounts cannot be created through public signup.',
      });
    }

    const name = typeof rawName === 'string' ? rawName.trim() : '';
    const email = normalizeEmail(rawEmail);

    if (name.length < 2 || name.length > 120) {
      return res.status(400).json({
        success: false,
        message: 'Name must be between 2 and 120 characters.',
      });
    }

    if (!EMAIL_REGEX.test(email) || email.length > 190) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address.',
      });
    }

    const passwordError = validatePassword(password);
    if (passwordError) {
      return res.status(400).json({
        success: false,
        message: passwordError,
      });
    }

    const existing = await query('SELECT id FROM users WHERE email = ? LIMIT 1', [email]);
    if (existing.length > 0) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists.',
      });
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

    const insertResult = await query(
      "INSERT INTO users (name, email, password, role, token_version) VALUES (?, ?, ?, 'user', 1)",
      [name, email, passwordHash]
    );

    const createdRows = await query(
      'SELECT id, name, email, role, token_version, created_at FROM users WHERE id = ? LIMIT 1',
      [insertResult.insertId]
    );

    const user = createdRows[0];
    const token = signAuthToken(user);

    return res.status(201).json({
      success: true,
      message: 'Account registered successfully.',
      token,
      user: sanitizeUser(user),
    });
  } catch (error) {
    if (error && error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists.',
      });
    }
    return next(error);
  }
}

/**
 * POST /api/auth/login
 * Verifies email & password and returns a signed JWT.
 */
async function login(req, res, next) {
  try {
    const email = normalizeEmail(req.body?.email);
    const password = req.body?.password;

    if (!EMAIL_REGEX.test(email) || typeof password !== 'string' || password.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required.',
      });
    }

    const rows = await query(
      'SELECT id, name, email, password, role, token_version, created_at FROM users WHERE email = ? LIMIT 1',
      [email]
    );

    if (rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const user = rows[0];
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const token = signAuthToken(user);

    return res.status(200).json({
      success: true,
      message: 'Login successful.',
      token,
      user: sanitizeUser(user),
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/auth/me
 * Protected route returning the authenticated `req.user`.
 */
function getCurrentUser(req, res) {
  return res.status(200).json({
    success: true,
    user: req.user,
  });
}

/**
 * POST /api/auth/forgot-password
 * Generates a 15-minute single-use token, stores SHA-256 hash in MySQL,
 * and prints the reset URL to the backend console.
 */
async function forgotPassword(req, res, next) {
  let connection;
  try {
    const email = normalizeEmail(req.body?.email);
    if (!EMAIL_REGEX.test(email)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address.',
      });
    }

    const users = await query('SELECT id, email FROM users WHERE email = ? LIMIT 1', [email]);

    if (users.length > 0) {
      const user = users[0];
      const rawToken = crypto.randomBytes(32).toString('hex');
      const tokenHash = hashResetToken(rawToken);

      connection = await pool.getConnection();
      await connection.beginTransaction();

      // Invalidate previous unused reset tokens for this user
      await connection.execute(
        'UPDATE password_reset_tokens SET used_at = NOW() WHERE user_id = ? AND used_at IS NULL',
        [user.id]
      );

      await connection.execute(
        'INSERT INTO password_reset_tokens (user_id, token_hash, expires_at) VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 15 MINUTE))',
        [user.id, tokenHash]
      );

      await connection.commit();

      const baseFrontend = env.frontendUrl.replace(/\/$/, '');
      const resetLink = `${baseFrontend}/reset-password?token=${rawToken}`;
      console.log('');
      console.log('================ PASSWORD RESET LINK ================');
      console.log(`Account : ${user.email}`);
      console.log(`Expires : 15 minutes`);
      console.log(`Link    : ${resetLink}`);
      console.log('=====================================================');
      console.log('');
    }

    return res.status(200).json({
      success: true,
      message:
        'If an account with that email exists, a password reset link has been generated and printed to the backend console.',
    });
  } catch (error) {
    if (connection) {
      await connection.rollback().catch(() => {});
    }
    return next(error);
  } finally {
    if (connection) {
      connection.release();
    }
  }
}

/**
 * GET /api/auth/reset-password/validate?token=...
 * Read-only validation check for the reset-password screen.
 */
async function validateResetToken(req, res, next) {
  try {
    const rawToken = typeof req.query?.token === 'string' ? req.query.token.trim() : '';
    if (!rawToken) {
      return res.status(400).json({
        success: false,
        valid: false,
        message: 'Reset token is missing.',
      });
    }

    const tokenHash = hashResetToken(rawToken);
    const rows = await query(
      'SELECT id FROM password_reset_tokens WHERE token_hash = ? AND used_at IS NULL AND expires_at > NOW() LIMIT 1',
      [tokenHash]
    );

    if (rows.length === 0) {
      return res.status(400).json({
        success: false,
        valid: false,
        message: 'This reset link is invalid, expired, or has already been used.',
      });
    }

    return res.status(200).json({
      success: true,
      valid: true,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * POST /api/auth/reset-password
 * Validates single-use token, hashes new password with bcrypt, marks token used,
 * and increments `token_version` to invalidate all prior JWT sessions.
 */
async function resetPassword(req, res, next) {
  let connection;
  try {
    const rawToken = typeof req.body?.token === 'string' ? req.body.token.trim() : '';
    const newPassword = req.body?.password;

    if (!rawToken) {
      return res.status(400).json({
        success: false,
        message: 'Reset token is required.',
      });
    }

    const passwordError = validatePassword(newPassword);
    if (passwordError) {
      return res.status(400).json({
        success: false,
        message: passwordError,
      });
    }

    const tokenHash = hashResetToken(rawToken);
    const passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);

    connection = await pool.getConnection();
    await connection.beginTransaction();

    const [tokenRows] = await connection.execute(
      'SELECT id, user_id FROM password_reset_tokens WHERE token_hash = ? AND used_at IS NULL AND expires_at > NOW() LIMIT 1 FOR UPDATE',
      [tokenHash]
    );

    if (tokenRows.length === 0) {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message: 'Reset token is invalid, expired, or has already been used.',
      });
    }

    const { user_id: userId } = tokenRows[0];

    await connection.execute(
      'UPDATE users SET password = ?, token_version = token_version + 1 WHERE id = ?',
      [passwordHash, userId]
    );

    await connection.execute(
      'UPDATE password_reset_tokens SET used_at = NOW() WHERE user_id = ? AND used_at IS NULL',
      [userId]
    );

    await connection.commit();

    return res.status(200).json({
      success: true,
      message: 'Password updated successfully. All previous sessions have been signed out.',
    });
  } catch (error) {
    if (connection) {
      await connection.rollback().catch(() => {});
    }
    return next(error);
  } finally {
    if (connection) {
      connection.release();
    }
  }
}

module.exports = {
  register,
  login,
  getCurrentUser,
  forgotPassword,
  validateResetToken,
  resetPassword,
};
