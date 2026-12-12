const express = require('express');
const { authenticate } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');
const {
  createTicket,
  getTickets,
  getTicketById,
} = require('../controllers/ticketController');

const router = express.Router();

// All ticket endpoints require a valid authenticated session
router.use(authenticate);

// F3: Create Ticket
router.post('/', authorizeRoles('user', 'agent', 'admin'), createTicket);

// F4: Ticket Visibility & My Tickets
router.get('/', authorizeRoles('user', 'agent', 'admin'), getTickets);
router.get('/:id', authorizeRoles('user', 'agent', 'admin'), getTicketById);

module.exports = router;
