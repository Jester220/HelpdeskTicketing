const { pool, query } = require('../database');
const { canViewTicket } = require('../middleware/roleMiddleware');

const VALID_PRIORITIES = ['Low', 'Medium', 'High', 'Urgent'];
const VALID_STATUSES = ['Open', 'In Progress', 'Resolved', 'Closed'];
const CODE_BASE = 1000;
const MAX_CODE_ATTEMPTS = 5;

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
    creator.name AS created_by_name,
    creator.email AS created_by_email,
    t.assigned_to,
    assignee.name AS assigned_to_name,
    assignee.email AS assigned_to_email,
    t.created_at,
    t.resolution_note
  FROM tickets t
  INNER JOIN users creator ON creator.id = t.created_by
  LEFT JOIN users assignee ON assignee.id = t.assigned_to
`;

function matchEnumValue(rawValue, allowedValues) {
  if (typeof rawValue !== 'string') return null;
  const trimmed = rawValue.trim().toLowerCase();
  return allowedValues.find((item) => item.toLowerCase() === trimmed) || null;
}

function escapeLike(value) {
  return value.replace(/[!%_]/g, '!$&');
}

function buildVisibilityScope(user) {
  if (!user) {
    const err = new Error('Unauthorized: authentication is required.');
    err.statusCode = 401;
    throw err;
  }

  if (user.role === 'user') {
    return {
      scope: 'own',
      whereSql: 't.created_by = ?',
      params: [user.id],
    };
  }

  if (user.role === 'agent') {
    return {
      scope: 'assigned',
      whereSql: 't.assigned_to = ?',
      params: [user.id],
    };
  }

  if (user.role === 'admin') {
    return {
      scope: 'all',
      whereSql: '1 = 1',
      params: [],
    };
  }

  const err = new Error('Forbidden: unrecognized user role.');
  err.statusCode = 403;
  throw err;
}

function validateCreatePayload(body) {
  const title = typeof body?.title === 'string' ? body.title.trim() : '';
  const description = typeof body?.description === 'string' ? body.description.trim() : '';
  const category = typeof body?.category === 'string' ? body.category.trim() : '';
  const rawPriority = body?.priority;

  if (title.length < 3 || title.length > 200) {
    return { error: 'Title must be between 3 and 200 characters.' };
  }

  if (description.length < 5 || description.length > 5000) {
    return { error: 'Description must be between 5 and 5000 characters.' };
  }

  if (category.length < 2 || category.length > 80) {
    return { error: 'Category must be between 2 and 80 characters.' };
  }

  let priority = 'Medium';
  if (rawPriority !== undefined && rawPriority !== null && String(rawPriority).trim() !== '') {
    const matched = matchEnumValue(String(rawPriority), VALID_PRIORITIES);
    if (!matched) {
      return {
        error: `Priority must be one of: ${VALID_PRIORITIES.join(', ')}.`,
      };
    }
    priority = matched;
  }

  return {
    error: null,
    data: { title, description, category, priority },
  };
}

async function generateNextTicketCode(connection) {
  const [rows] = await connection.execute(
    `SELECT
       COALESCE(
         MAX(
           CASE
             WHEN code REGEXP '^TKT-[0-9]+$' THEN CAST(SUBSTRING(code, 5) AS UNSIGNED)
             ELSE 0
           END
         ),
         0
       ) AS max_code_num,
       COALESCE(MAX(id), 0) AS max_id
     FROM tickets
     FOR UPDATE`
  );

  const maxCodeNum = Number(rows?.[0]?.max_code_num || 0);
  const maxId = Number(rows?.[0]?.max_id || 0);
  const nextNumber = Math.max(CODE_BASE, maxCodeNum, CODE_BASE + maxId) + 1;
  return `TKT-${nextNumber}`;
}

/**
 * POST /api/tickets (F3: Create Ticket)
 * Protected route. Forces `created_by = req.user.id`, `status = 'Open'`,
 * `assigned_to = NULL`, and generates a unique sequential `TKT-XXXX` code.
 */
async function createTicket(req, res, next) {
  const validation = validateCreatePayload(req.body);
  if (validation.error) {
    return res.status(400).json({
      success: false,
      message: validation.error,
    });
  }

  const { title, description, category, priority } = validation.data;
  let connection;

  try {
    connection = await pool.getConnection();

    for (let attempt = 1; attempt <= MAX_CODE_ATTEMPTS; attempt += 1) {
      try {
        await connection.beginTransaction();

        const code = await generateNextTicketCode(connection);
        const [insertResult] = await connection.execute(
          `INSERT INTO tickets
             (code, title, description, category, priority, status, created_by, assigned_to, resolution_note)
           VALUES (?, ?, ?, ?, ?, 'Open', ?, NULL, NULL)`,
          [code, title, description, category, priority, req.user.id]
        );

        await connection.commit();

        const createdRows = await query(`${TICKET_SELECT_SQL} WHERE t.id = ? LIMIT 1`, [
          insertResult.insertId,
        ]);

        return res.status(201).json({
          success: true,
          message: `Ticket ${code} created successfully.`,
          ticket: createdRows[0],
        });
      } catch (err) {
        await connection.rollback().catch(() => {});
        if (err && err.code === 'ER_DUP_ENTRY' && attempt < MAX_CODE_ATTEMPTS) {
          continue;
        }
        throw err;
      }
    }

    return res.status(503).json({
      success: false,
      message: 'Could not allocate a unique ticket code. Please try again.',
    });
  } catch (error) {
    return next(error);
  } finally {
    if (connection) {
      connection.release();
    }
  }
}

/**
 * GET /api/tickets (F4: Ticket Visibility & My Tickets)
 * - user:  only tickets where created_by = req.user.id
 * - agent: only tickets where assigned_to = req.user.id
 * - admin: all tickets
 * Supports optional filtering by status, priority, category, search, and sort.
 */
async function getTickets(req, res, next) {
  try {
    const visibility = buildVisibilityScope(req.user);

    const whereClauses = [visibility.whereSql];
    const params = [...visibility.params];

    const rawStatus = typeof req.query?.status === 'string' ? req.query.status.trim() : '';
    if (rawStatus && rawStatus.toLowerCase() !== 'all') {
      const matchedStatus = matchEnumValue(rawStatus, VALID_STATUSES);
      if (!matchedStatus) {
        return res.status(400).json({
          success: false,
          message: `Invalid status filter. Allowed: ${VALID_STATUSES.join(', ')}.`,
        });
      }
      whereClauses.push('t.status = ?');
      params.push(matchedStatus);
    }

    const rawPriority = typeof req.query?.priority === 'string' ? req.query.priority.trim() : '';
    if (rawPriority && rawPriority.toLowerCase() !== 'all') {
      const matchedPriority = matchEnumValue(rawPriority, VALID_PRIORITIES);
      if (!matchedPriority) {
        return res.status(400).json({
          success: false,
          message: `Invalid priority filter. Allowed: ${VALID_PRIORITIES.join(', ')}.`,
        });
      }
      whereClauses.push('t.priority = ?');
      params.push(matchedPriority);
    }

    const rawCategory = typeof req.query?.category === 'string' ? req.query.category.trim() : '';
    if (rawCategory && rawCategory.toLowerCase() !== 'all') {
      whereClauses.push('t.category = ?');
      params.push(rawCategory);
    }

    const rawSearch = typeof req.query?.search === 'string' ? req.query.search.trim() : '';
    if (rawSearch) {
      const pattern = `%${escapeLike(rawSearch)}%`;
      whereClauses.push(
        `(t.code LIKE ? ESCAPE '!'
          OR t.title LIKE ? ESCAPE '!'
          OR t.description LIKE ? ESCAPE '!'
          OR t.category LIKE ? ESCAPE '!'
          OR creator.name LIKE ? ESCAPE '!'
          OR COALESCE(assignee.name, '') LIKE ? ESCAPE '!')`
      );
      params.push(pattern, pattern, pattern, pattern, pattern, pattern);
    }

    const rawSort = typeof req.query?.sort === 'string' ? req.query.sort.trim().toLowerCase() : 'newest';
    let orderBySql = 't.created_at DESC, t.id DESC';
    if (rawSort === 'oldest') {
      orderBySql = 't.created_at ASC, t.id ASC';
    } else if (rawSort === 'priority') {
      orderBySql = "FIELD(t.priority, 'Urgent', 'High', 'Medium', 'Low'), t.created_at DESC, t.id DESC";
    }

    const listSql = `${TICKET_SELECT_SQL} WHERE ${whereClauses.join(' AND ')} ORDER BY ${orderBySql}`;

    const countsSql = `
      SELECT
        COUNT(*) AS total,
        COALESCE(SUM(CASE WHEN t.status = 'Open' THEN 1 ELSE 0 END), 0) AS open_count,
        COALESCE(SUM(CASE WHEN t.status = 'In Progress' THEN 1 ELSE 0 END), 0) AS in_progress_count,
        COALESCE(SUM(CASE WHEN t.status = 'Resolved' THEN 1 ELSE 0 END), 0) AS resolved_count,
        COALESCE(SUM(CASE WHEN t.status = 'Closed' THEN 1 ELSE 0 END), 0) AS closed_count
      FROM tickets t
      WHERE ${visibility.whereSql}
    `;

    const categoriesSql = `
      SELECT DISTINCT t.category
      FROM tickets t
      WHERE ${visibility.whereSql}
      ORDER BY t.category ASC
    `;

    const [tickets, countRows, categoryRows] = await Promise.all([
      query(listSql, params),
      query(countsSql, visibility.params),
      query(categoriesSql, visibility.params),
    ]);

    const summary = countRows[0] || {};
    const categories = categoryRows.map((row) => row.category).filter(Boolean);

    return res.status(200).json({
      success: true,
      scope: visibility.scope,
      tickets,
      counts: {
        total: Number(summary.total || 0),
        open: Number(summary.open_count || 0),
        in_progress: Number(summary.in_progress_count || 0),
        resolved: Number(summary.resolved_count || 0),
        closed: Number(summary.closed_count || 0),
      },
      meta: {
        categories,
        statuses: VALID_STATUSES,
        priorities: VALID_PRIORITIES,
      },
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/tickets/:id (F4: Single Ticket Detail with Object-Level Authorization)
 */
async function getTicketById(req, res, next) {
  try {
    const rawId = String(req.params?.id || '').trim();
    if (!/^\d+$/.test(rawId) || Number(rawId) <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid ticket ID. Expected a positive integer.',
      });
    }

    const ticketId = Number(rawId);
    const rows = await query(`${TICKET_SELECT_SQL} WHERE t.id = ? LIMIT 1`, [ticketId]);

    if (!rows || rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Ticket not found.',
      });
    }

    const ticket = rows[0];
    if (!canViewTicket(req.user, ticket)) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: you do not have permission to view this ticket.',
      });
    }

    const logs = await query(
      `SELECT
         tl.id,
         tl.ticket,
         tl.changed_by,
         u.name AS changed_by_name,
         u.role AS changed_by_role,
         tl.old_status,
         tl.new_status,
         tl.changed_at
       FROM ticket_logs tl
       INNER JOIN users u ON u.id = tl.changed_by
       WHERE tl.ticket = ?
       ORDER BY tl.changed_at ASC, tl.id ASC`,
      [ticketId]
    );

    return res.status(200).json({
      success: true,
      ticket,
      logs,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  VALID_PRIORITIES,
  VALID_STATUSES,
  createTicket,
  getTickets,
  getTicketById,
};
