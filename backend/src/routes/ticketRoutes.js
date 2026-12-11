const express = require('express');
const { authenticate } = require('../middleware/authMiddleware');
const { requireRole } = require('../middleware/roleMiddleware');
const {
  getAgents,
  listTickets,
  getTicketDetails,
  assignTicketHandler,
  updateTicketStatusHandler,
  getTicketLogsHandler,
  rejectLogMutation,
} = require('../controllers/ticketController');

const router = express.Router();

// All ticket assignment, workflow, and audit log endpoints require valid JWT auth
router.use(authenticate);

// F5: Admin-only agent directory for assignment dropdown
router.get('/agents', requireRole('admin'), getAgents);

// Ticket listing and details (role-scoped in service)
router.get('/', listTickets);
router.get('/:id', getTicketDetails);

// F5: Admin-only ticket assignment & reassignment
router.patch('/:id/assign', requireRole('admin'), assignTicketHandler);

// F6: Assigned-agent-only status workflow updates
router.patch('/:id/status', requireRole('agent'), updateTicketStatusHandler);

// Audit logs: read-only, immutable
router.get('/:id/logs', getTicketLogsHandler);
router.put('/:id/logs', rejectLogMutation);
router.patch('/:id/logs', rejectLogMutation);
router.delete('/:id/logs', rejectLogMutation);
router.put('/:id/logs/:logId', rejectLogMutation);
router.patch('/:id/logs/:logId', rejectLogMutation);
router.delete('/:id/logs/:logId', rejectLogMutation);

module.exports = router;
