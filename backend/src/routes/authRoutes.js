const express = require('express');
const { authenticate } = require('../middleware/authMiddleware');
const { getCurrentUser } = require('../controllers/authController');

const router = express.Router();

// Foundation verification endpoint for temporary req.user middleware
router.get('/me', authenticate, getCurrentUser);

module.exports = router;
