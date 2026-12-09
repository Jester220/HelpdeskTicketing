const express = require('express');
const { authenticate } = require('../middleware/authMiddleware');
const {
  register,
  login,
  getCurrentUser,
  forgotPassword,
  validateResetToken,
  resetPassword,
} = require('../controllers/authController');

const router = express.Router();

// F1: Signup & Login
router.post('/register', register);
router.post('/login', login);
router.get('/me', authenticate, getCurrentUser);

// F2: Forgot & Reset Password
router.post('/forgot-password', forgotPassword);
router.get('/reset-password/validate', validateResetToken);
router.post('/reset-password', resetPassword);

module.exports = router;
