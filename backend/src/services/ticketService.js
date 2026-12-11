const { pool, query } = require('../database');

const ALLOWED_STATUSES = Object.freeze(['Open', 'In Progress', 'Resolved', 'Closed']);

const ALLOWED_TRANSITIONS = Object.freeze({
  Open: ['In Progress', 'Resolved'],
  'In Progress': ['Resolved'],
  Resolved: ['Closed', 'In Progress'],
  Closed: [],
});

const TICKET_SELECT_SQL = `
  SELECT
    t.id,
    t.code,
    t.title,
    t.description,
    t.category,
    t.priority,
    t.status,
    t.created_by,
    t.assigned_to,
    t.created_at,
    t.resolution_note,
    creator.name AS created_by_name,
    creator.email AS created_by_email,
    agent.name AS assigned_agent_name,
    agent.email AS assigned_agent_email
  FROM tickets t
  INNER JOIN users creator ON creator.id = t.created_by
  LEFT JOIN users agent ON agent.id = t.assigned_to
`;

function createHttpError(statusCode, message) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

function parsePositiveInt(value, fieldLabel) {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw createHttpError(400, `Invalid ${fieldLabel}.`);
  }
  return parsed;
}

function attachWorkflowMetadata(ticket, user) {
  const isAssignedAgent =
    user?.role === 'agent' &&
    ticket.assigned_to !== null &&
    Number(ticket.assigned_to) === Number(user.id);

  return {
    ...ticket,
    allowed_transitions: isAssignedAgent ? ALLOWED_TRANSITIONS[ticket.status] || [] : [],
  };
}

async function listAgents() {
  return query(
    "SELECT id, name, email, role, created_at FROM users WHERE role = 'agent' ORDER BY name ASC"
  );
}

async function listTicketsForUser(user) {
  let rows = [];

  if (user.role === 'admin') {
    rows = await query(
      `${TICKET_SELECT_SQL}
       ORDER BY (t.assigned_to IS NULL) DESC, t.created_at DESC, t.id DESC`
    );
  } else if (user.role === 'agent') {
    rows = await query(
      `${TICKET_SELECT_SQL}
       WHERE t.assigned_to = ?
       ORDER BY FIELD(t.status, 'Open', 'In Progress', 'Resolved', 'Closed'), t.created_at DESC, t.id DESC`,
      [user.id]
    );
  } else {
    rows = await query(
      `${TICKET_SELECT_SQL}
       WHERE t.created_by = ?
       ORDER BY t.created_at DESC, t.id DESC`,
      [user.id]
    );
  }

  return rows.map((row) => attachWorkflowMetadata(row, user));
}

async function fetchTicketRowById(ticketId) {
  const rows = await query(`${TICKET_SELECT_SQL} WHERE t.id = ? LIMIT 1`, [ticketId]);
  return rows[0] || null;
}

function assertTicketReadableByUser(ticket, user) {
  if (!ticket) {
    throw createHttpError(404, 'Ticket not found.');
  }

  const isAdmin = user.role === 'admin';
  const isAssignedAgent =
    user.role === 'agent' &&
    ticket.assigned_to !== null &&
    Number(ticket.assigned_to) === Number(user.id);
  const isCreator = Number(ticket.created_by) === Number(user.id);

  if (!isAdmin && !isAssignedAgent && !isCreator) {
    throw createHttpError(403, 'Forbidden: you do not have permission to view this ticket.');
  }
}

async function getTicketByIdForUser(ticketId, user) {
  const parsedTicketId = parsePositiveInt(ticketId, 'ticket ID');
  const ticket = await fetchTicketRowById(parsedTicketId);
  assertTicketReadableByUser(ticket, user);
  return attachWorkflowMetadata(ticket, user);
}

async function fetchTicketLogs(ticketId) {
  return query(
    `SELECT
       l.id,
       l.ticket AS ticket_id,
       l.changed_by,
       l.old_status,
       l.new_status,
       l.changed_at,
       u.name AS changed_by_name,
       u.email AS changed_by_email,
       u.role AS changed_by_role
     FROM ticket_logs l
     INNER JOIN users u ON u.id = l.changed_by
     WHERE l.ticket = ?
     ORDER BY l.changed_at ASC, l.id ASC`,
    [ticketId]
  );
}

async function getTicketLogsForUser(ticketId, user) {
  const parsedTicketId = parsePositiveInt(ticketId, 'ticket ID');
  const ticket = await fetchTicketRowById(parsedTicketId);
  assertTicketReadableByUser(ticket, user);
  return fetchTicketLogs(parsedTicketId);
}

/**
 * F5: Assign or reassign a ticket to an existing user with role = 'agent'.
 * Only administrators should reach this function (enforced by route middleware + actor check).
 */
async function assignTicket({ ticketId, agentId, actor, dbPool = pool }) {
  if (!actor || actor.role !== 'admin') {
    throw createHttpError(403, 'Forbidden: only administrators can assign tickets.');
  }

  const parsedTicketId = parsePositiveInt(ticketId, 'ticket ID');
  const parsedAgentId = parsePositiveInt(agentId, 'agent selection');

  let connection;
  try {
    connection = await dbPool.getConnection();
    await connection.beginTransaction();

    const [ticketRows] = await connection.execute(
      'SELECT id, code, assigned_to FROM tickets WHERE id = ? LIMIT 1 FOR UPDATE',
      [parsedTicketId]
    );
    if (!ticketRows || ticketRows.length === 0) {
      await connection.rollback();
      throw createHttpError(404, 'Ticket not found.');
    }

    const existingTicket = ticketRows[0];

    const [agentRows] = await connection.execute(
      'SELECT id, name, email, role FROM users WHERE id = ? LIMIT 1',
      [parsedAgentId]
    );
    if (!agentRows || agentRows.length === 0) {
      await connection.rollback();
      throw createHttpError(404, 'Selected agent account does not exist.');
    }

    const targetUser = agentRows[0];
    if (targetUser.role !== 'agent') {
      await connection.rollback();
      throw createHttpError(400, "Only users with the 'agent' role can be assigned to tickets.");
    }

    await connection.execute('UPDATE tickets SET assigned_to = ? WHERE id = ?', [
      targetUser.id,
      parsedTicketId,
    ]);

    await connection.commit();

    const updatedTicket = await fetchTicketRowById(parsedTicketId);
    const wasReassigned =
      existingTicket.assigned_to !== null &&
      Number(existingTicket.assigned_to) !== Number(targetUser.id);

    return {
      ticket: attachWorkflowMetadata(updatedTicket, actor),
      wasReassigned,
      assignedAgent: {
        id: targetUser.id,
        name: targetUser.name,
        email: targetUser.email,
      },
    };
  } catch (error) {
    if (connection) {
      await connection.rollback().catch(() => {});
    }
    throw error;
  } finally {
    if (connection) {
      connection.release();
    }
  }
}

/**
 * F6 + Audit Log: Update ticket status inside a MySQL transaction and record
 * an immutable entry in `ticket_logs`. Rolls back both if either step fails.
 */
async function updateTicketStatus({
  ticketId,
  nextStatus,
  resolutionNote,
  actor,
  dbPool = pool,
}) {
  if (!actor || actor.role !== 'agent') {
    throw createHttpError(
      403,
      'Forbidden: only the assigned support agent can update ticket status.'
    );
  }

  const parsedTicketId = parsePositiveInt(ticketId, 'ticket ID');
  const normalizedStatus = typeof nextStatus === 'string' ? nextStatus.trim() : '';

  if (!ALLOWED_STATUSES.includes(normalizedStatus)) {
    throw createHttpError(
      400,
      `Invalid status '${normalizedStatus || ''}'. Allowed statuses: ${ALLOWED_STATUSES.join(', ')}.`
    );
  }

  const trimmedNote = typeof resolutionNote === 'string' ? resolutionNote.trim() : '';

  let connection;
  try {
    connection = await dbPool.getConnection();
    await connection.beginTransaction();

    const [ticketRows] = await connection.execute(
      'SELECT id, code, status, assigned_to, resolution_note FROM tickets WHERE id = ? LIMIT 1 FOR UPDATE',
      [parsedTicketId]
    );

    if (!ticketRows || ticketRows.length === 0) {
      await connection.rollback();
      throw createHttpError(404, 'Ticket not found.');
    }

    const ticket = ticketRows[0];

    if (ticket.assigned_to === null || Number(ticket.assigned_to) !== Number(actor.id)) {
      await connection.rollback();
      throw createHttpError(
        403,
        'Forbidden: you can only update the status of tickets assigned to you.'
      );
    }

    if (ticket.status === normalizedStatus) {
      await connection.rollback();
      throw createHttpError(400, `Ticket is already in '${normalizedStatus}' status.`);
    }

    const allowedNext = ALLOWED_TRANSITIONS[ticket.status] || [];
    if (!allowedNext.includes(normalizedStatus)) {
      await connection.rollback();
      throw createHttpError(
        400,
        `Invalid status transition from '${ticket.status}' to '${normalizedStatus}'.`
      );
    }

    if (normalizedStatus === 'Resolved') {
      if (!trimmedNote) {
        await connection.rollback();
        throw createHttpError(
          400,
          'A resolution note is required when changing ticket status to Resolved.'
        );
      }
      if (trimmedNote.length > 5000) {
        await connection.rollback();
        throw createHttpError(400, 'Resolution note must be 5000 characters or fewer.');
      }

      await connection.execute(
        'UPDATE tickets SET status = ?, resolution_note = ? WHERE id = ?',
        [normalizedStatus, trimmedNote, parsedTicketId]
      );
    } else {
      await connection.execute('UPDATE tickets SET status = ? WHERE id = ?', [
        normalizedStatus,
        parsedTicketId,
      ]);
    }

    const [logResult] = await connection.execute(
      'INSERT INTO ticket_logs (ticket, changed_by, old_status, new_status) VALUES (?, ?, ?, ?)',
      [parsedTicketId, actor.id, ticket.status, normalizedStatus]
    );

    await connection.commit();

    const [updatedTicket, logs] = await Promise.all([
      fetchTicketRowById(parsedTicketId),
      fetchTicketLogs(parsedTicketId),
    ]);

    return {
      ticket: attachWorkflowMetadata(updatedTicket, actor),
      logId: logResult.insertId,
      logs,
    };
  } catch (error) {
    if (connection) {
      await connection.rollback().catch(() => {});
    }
    throw error;
  } finally {
    if (connection) {
      connection.release();
    }
  }
}

module.exports = {
  ALLOWED_STATUSES,
  ALLOWED_TRANSITIONS,
  listAgents,
  listTicketsForUser,
  getTicketByIdForUser,
  getTicketLogsForUser,
  assignTicket,
  updateTicketStatus,
};
