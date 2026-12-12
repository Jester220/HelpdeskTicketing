const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');

const env = require('../src/config/env');
const db = require('../src/database');

const SEED_USERS = [
  { id: 1, name: 'Nadia Rahman', email: 'admin@helpdesk.edu', role: 'admin', token_version: 1, created_at: '2026-12-01T09:00:00Z' },
  { id: 2, name: 'Tariq Hasan', email: 'tariq@helpdesk.edu', role: 'user', token_version: 1, created_at: '2026-12-01T09:15:00Z' },
  { id: 3, name: 'Maya Chowdhury', email: 'maya@helpdesk.edu', role: 'user', token_version: 1, created_at: '2026-12-01T09:30:00Z' },
  { id: 4, name: 'Arif Karim', email: 'arif.agent@helpdesk.edu', role: 'agent', token_version: 1, created_at: '2026-12-01T09:45:00Z' },
  { id: 5, name: 'Sadia Islam', email: 'sadia.agent@helpdesk.edu', role: 'agent', token_version: 1, created_at: '2026-12-01T10:00:00Z' },
];

function createSeedTickets() {
  return [
    {
      id: 1,
      code: 'TKT-1001',
      title: 'Campus Wi-Fi disconnects in Building B',
      description: 'Wireless connection drops every 10 minutes on the 3rd floor.',
      category: 'Network',
      priority: 'High',
      status: 'In Progress',
      created_by: 2,
      assigned_to: 4,
      created_at: '2026-12-05T10:20:00Z',
      resolution_note: null,
    },
    {
      id: 2,
      code: 'TKT-1002',
      title: 'Unable to access LMS course portal',
      description: 'Receiving invalid session error after SSO redirect.',
      category: 'Account & Access',
      priority: 'Urgent',
      status: 'Open',
      created_by: 3,
      assigned_to: null,
      created_at: '2026-12-06T11:05:00Z',
      resolution_note: null,
    },
    {
      id: 3,
      code: 'TKT-1003',
      title: 'Projector HDMI port faulty in Lab 302',
      description: 'Instructor podium HDMI cable produces intermittent no-signal warning.',
      category: 'Hardware',
      priority: 'Medium',
      status: 'Resolved',
      created_by: 2,
      assigned_to: 5,
      created_at: '2026-12-03T14:10:00Z',
      resolution_note: 'Replaced faulty HDMI wall plate adapter.',
    },
    {
      id: 4,
      code: 'TKT-1004',
      title: 'Request software license for MATLAB',
      description: 'Need campus MATLAB student license activation.',
      category: 'Software',
      priority: 'Low',
      status: 'Closed',
      created_by: 3,
      assigned_to: 4,
      created_at: '2026-12-02T09:40:00Z',
      resolution_note: 'Assigned campus volume license key.',
    },
    {
      id: 5,
      code: 'TKT-1005',
      title: 'Shared printer queue stuck on 2nd floor',
      description: 'Multiple PDF print jobs remain in spooling state.',
      category: 'Hardware',
      priority: 'Medium',
      status: 'Open',
      created_by: 2,
      assigned_to: 5,
      created_at: '2026-12-07T15:30:00Z',
      resolution_note: null,
    },
  ];
}

const SEED_LOGS = [
  { id: 1, ticket: 1, changed_by: 4, old_status: 'Open', new_status: 'In Progress', changed_at: '2026-12-05T11:00:00Z' },
  { id: 2, ticket: 3, changed_by: 5, old_status: 'Open', new_status: 'In Progress', changed_at: '2026-12-03T15:00:00Z' },
  { id: 3, ticket: 3, changed_by: 5, old_status: 'In Progress', new_status: 'Resolved', changed_at: '2026-12-04T10:15:00Z' },
];

const state = {
  users: SEED_USERS,
  tickets: createSeedTickets(),
  logs: SEED_LOGS,
  nextTicketId: 6,
  forceDuplicateAttempts: 0,
};

function enrichTicket(ticket) {
  const creator = state.users.find((u) => u.id === ticket.created_by);
  const assignee = ticket.assigned_to ? state.users.find((u) => u.id === ticket.assigned_to) : null;
  return {
    ...ticket,
    created_by_name: creator?.name || null,
    created_by_email: creator?.email || null,
    assigned_to_name: assignee?.name || null,
    assigned_to_email: assignee?.email || null,
  };
}

function executeSql(sql, params = []) {
  const normalized = sql.replace(/\s+/g, ' ').trim();

  // authMiddleware user lookup
  if (normalized.startsWith('SELECT id, name, email, role, token_version, created_at FROM users WHERE id = ?')) {
    const user = state.users.find((u) => u.id === Number(params[0]));
    return [user ? [user] : []];
  }

  // Code generator query
  if (normalized.includes('AS max_code_num') && normalized.includes('FROM tickets')) {
    let maxCodeNum = 0;
    let maxId = 0;
    for (const t of state.tickets) {
      if (t.id > maxId) maxId = t.id;
      const m = /^TKT-(\d+)$/.exec(t.code);
      if (m) {
        const num = Number(m[1]);
        if (num > maxCodeNum) maxCodeNum = num;
      }
    }
    return [[{ max_code_num: maxCodeNum, max_id: maxId }]];
  }

  // Insert ticket
  if (normalized.startsWith('INSERT INTO tickets')) {
    const [code, title, description, category, priority, createdBy] = params;
    if (state.forceDuplicateAttempts > 0) {
      state.forceDuplicateAttempts -= 1;
      const dupErr = new Error(`Duplicate entry '${code}' for key 'uq_tickets_code'`);
      dupErr.code = 'ER_DUP_ENTRY';
      throw dupErr;
    }
    if (state.tickets.some((t) => t.code === code)) {
      const dupErr = new Error(`Duplicate entry '${code}' for key 'uq_tickets_code'`);
      dupErr.code = 'ER_DUP_ENTRY';
      throw dupErr;
    }
    const id = state.nextTicketId++;
    state.tickets.push({
      id,
      code,
      title,
      description,
      category,
      priority,
      status: 'Open',
      created_by: Number(createdBy),
      assigned_to: null,
      created_at: new Date().toISOString(),
      resolution_note: null,
    });
    return [{ insertId: id }];
  }

  // Single ticket by ID
  if (normalized.includes('FROM tickets t') && normalized.includes('WHERE t.id = ? LIMIT 1')) {
    const found = state.tickets.find((t) => t.id === Number(params[0]));
    return [found ? [enrichTicket(found)] : []];
  }

  // Ticket logs
  if (normalized.includes('FROM ticket_logs tl') && normalized.includes('WHERE tl.ticket = ?')) {
    const ticketId = Number(params[0]);
    const rows = state.logs
      .filter((l) => l.ticket === ticketId)
      .map((l) => {
        const u = state.users.find((usr) => usr.id === l.changed_by);
        return {
          ...l,
          changed_by_name: u?.name || null,
          changed_by_role: u?.role || null,
        };
      });
    return [rows];
  }

  // Summary counts
  if (normalized.includes('AS open_count') && normalized.includes('FROM tickets t')) {
    let scoped = state.tickets.slice();
    if (normalized.includes('WHERE t.created_by = ?')) {
      scoped = scoped.filter((t) => t.created_by === Number(params[0]));
    } else if (normalized.includes('WHERE t.assigned_to = ?')) {
      scoped = scoped.filter((t) => t.assigned_to === Number(params[0]));
    }
    return [[{
      total: scoped.length,
      open_count: scoped.filter((t) => t.status === 'Open').length,
      in_progress_count: scoped.filter((t) => t.status === 'In Progress').length,
      resolved_count: scoped.filter((t) => t.status === 'Resolved').length,
      closed_count: scoped.filter((t) => t.status === 'Closed').length,
    }]];
  }

  // Distinct categories
  if (normalized.startsWith('SELECT DISTINCT t.category FROM tickets t')) {
    let scoped = state.tickets.slice();
    if (normalized.includes('WHERE t.created_by = ?')) {
      scoped = scoped.filter((t) => t.created_by === Number(params[0]));
    } else if (normalized.includes('WHERE t.assigned_to = ?')) {
      scoped = scoped.filter((t) => t.assigned_to === Number(params[0]));
    }
    const cats = Array.from(new Set(scoped.map((t) => t.category))).sort();
    return [cats.map((category) => ({ category }))];
  }

  // Ticket list with filters
  if (normalized.includes('FROM tickets t') && normalized.includes('ORDER BY')) {
    let idx = 0;
    let rows = state.tickets.map(enrichTicket);

    if (normalized.includes('WHERE t.created_by = ?')) {
      const uid = Number(params[idx++]);
      rows = rows.filter((t) => t.created_by === uid);
    } else if (normalized.includes('WHERE t.assigned_to = ?')) {
      const uid = Number(params[idx++]);
      rows = rows.filter((t) => t.assigned_to === uid);
    }

    if (normalized.includes('AND t.status = ?')) {
      const st = params[idx++];
      rows = rows.filter((t) => t.status === st);
    }
    if (normalized.includes('AND t.priority = ?')) {
      const pr = params[idx++];
      rows = rows.filter((t) => t.priority === pr);
    }
    if (normalized.includes('AND t.category = ?')) {
      const cat = params[idx++];
      rows = rows.filter((t) => t.category === cat);
    }
    if (normalized.includes('t.code LIKE ?')) {
      const rawPattern = params[idx++];
      idx += 5; // remaining 5 LIKE params use same search string
      const needle = rawPattern.slice(1, -1).replace(/!([!%_])/g, '$1').toLowerCase();
      rows = rows.filter((t) =>
        [t.code, t.title, t.description, t.category, t.created_by_name, t.assigned_to_name || '']
          .some((field) => String(field).toLowerCase().includes(needle))
      );
    }

    if (normalized.includes('ORDER BY t.created_at ASC')) {
      rows.sort((a, b) => new Date(a.created_at) - new Date(b.created_at) || a.id - b.id);
    } else if (normalized.includes("FIELD(t.priority, 'Urgent', 'High', 'Medium', 'Low')")) {
      const rank = { Urgent: 1, High: 2, Medium: 3, Low: 4 };
      rows.sort(
        (a, b) =>
          rank[a.priority] - rank[b.priority] ||
          new Date(b.created_at) - new Date(a.created_at) ||
          b.id - a.id
      );
    } else {
      rows.sort((a, b) => new Date(b.created_at) - new Date(a.created_at) || b.id - a.id);
    }

    return [rows];
  }

  throw new Error(`Unhandled test SQL: ${normalized}`);
}

function makeToken(user) {
  return jwt.sign(
    { userId: user.id, role: user.role, tokenVersion: user.token_version },
    env.jwt.secret,
    { expiresIn: '1h' }
  );
}

describe('F3 & F4 Ticket APIs & Authorization', () => {
  let server;
  let baseUrl;
  const origExecute = db.pool.execute.bind(db.pool);
  const origGetConnection = db.pool.getConnection.bind(db.pool);

  before(async () => {
    db.pool.execute = async (sql, params) => executeSql(sql, params);
    db.pool.getConnection = async () => ({
      beginTransaction: async () => {},
      execute: async (sql, params) => executeSql(sql, params),
      commit: async () => {},
      rollback: async () => {},
      release: () => {},
    });

    const app = require('../src/app');
    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const addr = server.address();
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });
  });

  after(async () => {
    db.pool.execute = origExecute;
    db.pool.getConnection = origGetConnection;
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  beforeEach(() => {
    state.tickets = createSeedTickets();
    state.nextTicketId = 6;
    state.forceDuplicateAttempts = 0;
  });

  async function api(path, { method = 'GET', user = null, body = null } = {}) {
    const headers = { 'Content-Type': 'application/json' };
    if (user) {
      headers.Authorization = `Bearer ${makeToken(user)}`;
    }
    const res = await fetch(`${baseUrl}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json();
    return { status: res.status, data };
  }

  it('rejects unauthenticated requests to all ticket endpoints with 401', async () => {
    const listRes = await api('/api/tickets');
    assert.equal(listRes.status, 401);

    const detailRes = await api('/api/tickets/1');
    assert.equal(detailRes.status, 401);

    const createRes = await api('/api/tickets', {
      method: 'POST',
      body: { title: 'Test issue', description: 'Cannot connect', category: 'Network' },
    });
    assert.equal(createRes.status, 401);
  });

  it('enforces role-based ticket visibility for user, agent, and admin', async () => {
    const tariq = SEED_USERS[1]; // user id 2 -> owns tickets 1, 3, 5
    const maya = SEED_USERS[2]; // user id 3 -> owns tickets 2, 4
    const arif = SEED_USERS[3]; // agent id 4 -> assigned tickets 1, 4
    const sadia = SEED_USERS[4]; // agent id 5 -> assigned tickets 3, 5
    const admin = SEED_USERS[0]; // admin id 1 -> all 5 tickets

    const tariqRes = await api('/api/tickets', { user: tariq });
    assert.equal(tariqRes.status, 200);
    assert.equal(tariqRes.data.scope, 'own');
    assert.deepEqual(tariqRes.data.tickets.map((t) => t.id).sort(), [1, 3, 5]);
    assert.equal(tariqRes.data.counts.total, 3);

    const mayaRes = await api('/api/tickets', { user: maya });
    assert.equal(mayaRes.status, 200);
    assert.deepEqual(mayaRes.data.tickets.map((t) => t.id).sort(), [2, 4]);

    const arifRes = await api('/api/tickets', { user: arif });
    assert.equal(arifRes.status, 200);
    assert.equal(arifRes.data.scope, 'assigned');
    assert.deepEqual(arifRes.data.tickets.map((t) => t.id).sort(), [1, 4]);

    const sadiaRes = await api('/api/tickets', { user: sadia });
    assert.equal(sadiaRes.status, 200);
    assert.deepEqual(sadiaRes.data.tickets.map((t) => t.id).sort(), [3, 5]);

    const adminRes = await api('/api/tickets', { user: admin });
    assert.equal(adminRes.status, 200);
    assert.equal(adminRes.data.scope, 'all');
    assert.equal(adminRes.data.tickets.length, 5);
  });

  it('enforces object-level authorization on GET /api/tickets/:id', async () => {
    const tariq = SEED_USERS[1];
    const arif = SEED_USERS[3];
    const admin = SEED_USERS[0];

    // User can view own ticket (1), forbidden from Maya's ticket (2)
    const ownOk = await api('/api/tickets/1', { user: tariq });
    assert.equal(ownOk.status, 200);
    assert.equal(ownOk.data.ticket.code, 'TKT-1001');
    assert.equal(ownOk.data.logs.length, 1);

    const otherUserForbidden = await api('/api/tickets/2', { user: tariq });
    assert.equal(otherUserForbidden.status, 403);

    // Agent can view assigned ticket (4), forbidden from unassigned (2) or Sadia's (3)
    const assignedOk = await api('/api/tickets/4', { user: arif });
    assert.equal(assignedOk.status, 200);

    const unassignedForbidden = await api('/api/tickets/2', { user: arif });
    assert.equal(unassignedForbidden.status, 403);

    const otherAgentForbidden = await api('/api/tickets/3', { user: arif });
    assert.equal(otherAgentForbidden.status, 403);

    // Admin can view any ticket including unassigned (2)
    const adminOk = await api('/api/tickets/2', { user: admin });
    assert.equal(adminOk.status, 200);
    assert.equal(adminOk.data.ticket.code, 'TKT-1002');

    // Invalid ID & non-existent ID
    assert.equal((await api('/api/tickets/not-a-number', { user: admin })).status, 400);
    assert.equal((await api('/api/tickets/9999', { user: admin })).status, 404);
  });

  it('creates tickets with unique sequential codes and forces safe defaults', async () => {
    const tariq = SEED_USERS[1];

    // Spoofed fields in body must be ignored
    const res1 = await api('/api/tickets', {
      method: 'POST',
      user: tariq,
      body: {
        title: 'Lab 204 PC fails to boot',
        description: 'Workstation #12 shows PXE boot failure on startup.',
        category: 'Hardware',
        priority: 'high',
        created_by: 999,
        assigned_to: 4,
        status: 'Closed',
        code: 'TKT-9999',
        resolution_note: 'Spoofed note',
      },
    });

    assert.equal(res1.status, 201);
    assert.equal(res1.data.ticket.code, 'TKT-1006');
    assert.equal(res1.data.ticket.status, 'Open');
    assert.equal(res1.data.ticket.priority, 'High');
    assert.equal(res1.data.ticket.created_by, 2);
    assert.equal(res1.data.ticket.assigned_to, null);
    assert.equal(res1.data.ticket.resolution_note, null);

    // Next ticket gets TKT-1007
    const res2 = await api('/api/tickets', {
      method: 'POST',
      user: tariq,
      body: {
        title: 'VPN client certificate expired',
        description: 'Campus VPN refuses connection with expired cert warning.',
        category: 'Network',
      },
    });
    assert.equal(res2.status, 201);
    assert.equal(res2.data.ticket.code, 'TKT-1007');
    assert.equal(res2.data.ticket.priority, 'Medium');
  });

  it('starts at TKT-1001 on empty table and retries safely on ER_DUP_ENTRY', async () => {
    const tariq = SEED_USERS[1];
    state.tickets = [];
    state.nextTicketId = 1;
    state.forceDuplicateAttempts = 2;

    const res = await api('/api/tickets', {
      method: 'POST',
      user: tariq,
      body: {
        title: 'First ticket in empty system',
        description: 'Testing sequential code initialization and retry.',
        category: 'Software',
        priority: 'Low',
      },
    });

    assert.equal(res.status, 201);
    assert.equal(res.data.ticket.code, 'TKT-1001');
  });

  it('validates create payloads and filter query parameters', async () => {
    const tariq = SEED_USERS[1];
    const admin = SEED_USERS[0];

    const badTitle = await api('/api/tickets', {
      method: 'POST',
      user: tariq,
      body: { title: 'Hi', description: 'Valid description', category: 'Network' },
    });
    assert.equal(badTitle.status, 400);

    const badPriority = await api('/api/tickets', {
      method: 'POST',
      user: tariq,
      body: {
        title: 'Valid title',
        description: 'Valid description',
        category: 'Network',
        priority: 'Critical',
      },
    });
    assert.equal(badPriority.status, 400);

    const searchRes = await api('/api/tickets?search=TKT-1002&status=Open', { user: admin });
    assert.equal(searchRes.status, 200);
    assert.equal(searchRes.data.tickets.length, 1);
    assert.equal(searchRes.data.tickets[0].code, 'TKT-1002');

    const badStatusFilter = await api('/api/tickets?status=Bogus', { user: admin });
    assert.equal(badStatusFilter.status, 400);
  });
});
