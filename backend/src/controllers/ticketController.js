const ticketService = require('../services/ticketService');

async function getAgents(req, res, next) {
  try {
    const agents = await ticketService.listAgents();
    return res.status(200).json({
      success: true,
      agents,
    });
  } catch (error) {
    return next(error);
  }
}

async function listTickets(req, res, next) {
  try {
    const tickets = await ticketService.listTicketsForUser(req.user);
    return res.status(200).json({
      success: true,
      tickets,
    });
  } catch (error) {
    return next(error);
  }
}

async function getTicketDetails(req, res, next) {
  try {
    const ticket = await ticketService.getTicketByIdForUser(req.params.id, req.user);
    const logs = await ticketService.getTicketLogsForUser(req.params.id, req.user);
    return res.status(200).json({
      success: true,
      ticket,
      logs,
    });
  } catch (error) {
    return next(error);
  }
}

async function assignTicketHandler(req, res, next) {
  try {
    const rawAgentId =
      req.body?.assigned_to ?? req.body?.agentId ?? req.body?.agent_id;

    const result = await ticketService.assignTicket({
      ticketId: req.params.id,
      agentId: rawAgentId,
      actor: req.user,
    });

    const verb = result.wasReassigned ? 'reassigned' : 'assigned';
    return res.status(200).json({
      success: true,
      message: `Ticket ${result.ticket.code} ${verb} to ${result.assignedAgent.name}.`,
      ticket: result.ticket,
    });
  } catch (error) {
    return next(error);
  }
}

async function updateTicketStatusHandler(req, res, next) {
  try {
    const nextStatus = req.body?.status;
    const resolutionNote = req.body?.resolution_note ?? req.body?.resolutionNote;

    const result = await ticketService.updateTicketStatus({
      ticketId: req.params.id,
      nextStatus,
      resolutionNote,
      actor: req.user,
    });

    return res.status(200).json({
      success: true,
      message: `Ticket ${result.ticket.code} status updated to ${result.ticket.status}.`,
      ticket: result.ticket,
      logs: result.logs,
    });
  } catch (error) {
    return next(error);
  }
}

async function getTicketLogsHandler(req, res, next) {
  try {
    const logs = await ticketService.getTicketLogsForUser(req.params.id, req.user);
    return res.status(200).json({
      success: true,
      logs,
    });
  } catch (error) {
    return next(error);
  }
}

function rejectLogMutation(req, res) {
  return res.status(403).json({
    success: false,
    message: 'Audit logs are immutable and cannot be modified or deleted.',
  });
}

module.exports = {
  getAgents,
  listTickets,
  getTicketDetails,
  assignTicketHandler,
  updateTicketStatusHandler,
  getTicketLogsHandler,
  rejectLogMutation,
};
