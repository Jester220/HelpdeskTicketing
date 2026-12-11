const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const mysql = require('mysql2/promise');

const app = require('../src/app');
const env = require('../src/config/env');
const { pool } = require('../src/database');
const ticketService = require('../src/services/ticketService');

let server;
let baseUrl;
const tokens = {};

async function reseedDatabase() {
  const connection = await mysql.createConnection({
    host: env.db.host,
    port: env.db.port,
    user: env.db.user,
    password: env.db.password,
    multipleStatements: true,
  });
  try {
    const seedSql = fs.readFileSync(
      path.resolve(__dirname, '../../database/seed.sql'),
      'utf8'
    );
    await connection.query(seedSql);
  } finally {
    await connection.end();
  }
}

async function api(method, endpoint, { token, body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const response = await fetch(`${baseUrl}${endpoint}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const data = await response.json().catch(() => ({}));
  return { status: response.status, ok: response.ok, data };
}

async function loginAs(email, password = 'Password123!') {
  const res = await api('POST', '/api/auth/login', {
    body: { email, password },
  });
  assert.equal(res.status, 200, `Expected login success for ${email}, got ${res.status}`);
  return res.data.token;
}

test.before(async () => {
  await reseedDatabase();

  server = http.createServer(app);
  await new Promise((resolve) => {
    server.listen(0, '127.0.0.1', resolve);
  });
  const address = server.address();
  baseUrl = `http://127.0.0.1:${address.port}`;

  tokens.admin = await loginAs('admin@helpdesk.edu');
  tokens.user = await loginAs('tariq@helpdesk.edu');
  tokens.user2 = await loginAs('maya@helpdesk.edu');
  tokens.arif = await loginAs('arif.agent@helpdesk.edu');
  tokens.sadia = await loginAs('sadia.agent@helpdesk.edu');
});

test.after(async () => {
  await reseedDatabase();
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await pool.end();
});

test('F5: Only admin can list available agents and list excludes non-agents', async () => {
  const unauth = await api('GET', '/api/tickets/agents');
  assert.equal(unauth.status, 401);

  const userRes = await api('GET', '/api/tickets/agents', { token: tokens.user });
  assert.equal(userRes.status, 403);

  const agentRes = await api('GET', '/api/tickets/agents', { token: tokens.arif });
  assert.equal(agentRes.status, 403);

  const adminRes = await api('GET', '/api/tickets/agents', { token: tokens.admin });
  assert.equal(adminRes.status, 200);
  assert.equal(adminRes.data.success, true);
  assert.ok(adminRes.data.agents.length >= 2);
  assert.ok(adminRes.data.agents.every((a) => a.role === 'agent'));
});

test('F5: Admin assigns unassigned ticket, reassigns ticket, and rejects non-agent/unauthorized assignments', async () => {
  // Normal user and agent cannot assign
  const userAssign = await api('PATCH', '/api/tickets/2/assign', {
    token: tokens.user,
    body: { assigned_to: 4 },
  });
  assert.equal(userAssign.status, 403);

  const agentAssign = await api('PATCH', '/api/tickets/2/assign', {
    token: tokens.arif,
    body: { assigned_to: 4 },
  });
  assert.equal(agentAssign.status, 403);

  // Admin cannot assign to a normal user (id=2) or admin (id=1)
  const assignNormalUser = await api('PATCH', '/api/tickets/2/assign', {
    token: tokens.admin,
    body: { assigned_to: 2 },
  });
  assert.equal(assignNormalUser.status, 400);

  const assignAdmin = await api('PATCH', '/api/tickets/2/assign', {
    token: tokens.admin,
    body: { assigned_to: 1 },
  });
  assert.equal(assignAdmin.status, 400);

  // Admin cannot assign to non-existent user
  const assignMissing = await api('PATCH', '/api/tickets/2/assign', {
    token: tokens.admin,
    body: { assigned_to: 9999 },
  });
  assert.equal(assignMissing.status, 404);

  // Admin assigns unassigned ticket #2 to Arif (id=4)
  const assignRes = await api('PATCH', '/api/tickets/2/assign', {
    token: tokens.admin,
    body: { assigned_to: 4 },
  });
  assert.equal(assignRes.status, 200);
  assert.equal(assignRes.data.ticket.assigned_to, 4);
  assert.equal(assignRes.data.ticket.assigned_agent_name, 'Arif Karim');

  // Admin reassigns ticket #2 to Sadia (id=5)
  const reassignRes = await api('PATCH', '/api/tickets/2/assign', {
    token: tokens.admin,
    body: { assigned_to: 5 },
  });
  assert.equal(reassignRes.status, 200);
  assert.equal(reassignRes.data.ticket.assigned_to, 5);
  assert.equal(reassignRes.data.ticket.assigned_agent_name, 'Sadia Islam');

  // Verify persisted in ticket detail
  const detailRes = await api('GET', '/api/tickets/2', { token: tokens.admin });
  assert.equal(detailRes.status, 200);
  assert.equal(detailRes.data.ticket.assigned_to, 5);
  assert.equal(detailRes.data.ticket.assigned_agent_name, 'Sadia Islam');
});

test('F6: Authorization rules for status updates (unassigned, other agent, user, admin)', async () => {
  await reseedDatabase();

  // Ticket #2 is unassigned (assigned_to = NULL)
  const unassignedAgentRes = await api('PATCH', '/api/tickets/2/status', {
    token: tokens.arif,
    body: { status: 'In Progress' },
  });
  assert.equal(unassignedAgentRes.status, 403);

  // Ticket #5 is assigned to Sadia (#5); Arif (#4) cannot update it
  const otherAgentRes = await api('PATCH', '/api/tickets/5/status', {
    token: tokens.arif,
    body: { status: 'In Progress' },
  });
  assert.equal(otherAgentRes.status, 403);

  // Normal user cannot update status (even on their own ticket #5 created by Tariq #2)
  const normalUserRes = await api('PATCH', '/api/tickets/5/status', {
    token: tokens.user,
    body: { status: 'In Progress' },
  });
  assert.equal(normalUserRes.status, 403);

  // Admin cannot update status
  const adminRes = await api('PATCH', '/api/tickets/5/status', {
    token: tokens.admin,
    body: { status: 'In Progress' },
  });
  assert.equal(adminRes.status, 403);
});

test('F6 + Audit Log: Status transitions, resolution note validation, audit log creation, and immutability', async () => {
  await reseedDatabase();

  // Ticket #5 is Open and assigned to Sadia (#5)
  const beforeLogs = await api('GET', '/api/tickets/5/logs', { token: tokens.sadia });
  assert.equal(beforeLogs.status, 200);
  assert.equal(beforeLogs.data.logs.length, 0);

  // Invalid status value rejected and creates no audit log
  const invalidStatus = await api('PATCH', '/api/tickets/5/status', {
    token: tokens.sadia,
    body: { status: 'Archived' },
  });
  assert.equal(invalidStatus.status, 400);

  // Invalid transition Open -> Closed rejected and creates no audit log
  const invalidTransition = await api('PATCH', '/api/tickets/5/status', {
    token: tokens.sadia,
    body: { status: 'Closed' },
  });
  assert.equal(invalidTransition.status, 400);

  // Resolved without resolution_note rejected and creates no audit log
  const missingNote = await api('PATCH', '/api/tickets/5/status', {
    token: tokens.sadia,
    body: { status: 'Resolved', resolution_note: '   ' },
  });
  assert.equal(missingNote.status, 400);

  const logsAfterFailures = await api('GET', '/api/tickets/5/logs', { token: tokens.sadia });
  assert.equal(logsAfterFailures.data.logs.length, 0);

  // Valid transition: Open -> In Progress
  const step1 = await api('PATCH', '/api/tickets/5/status', {
    token: tokens.sadia,
    body: { status: 'In Progress' },
  });
  assert.equal(step1.status, 200);
  assert.equal(step1.data.ticket.status, 'In Progress');
  assert.equal(step1.data.logs.length, 1);
  assert.equal(step1.data.logs[0].old_status, 'Open');
  assert.equal(step1.data.logs[0].new_status, 'In Progress');
  assert.equal(step1.data.logs[0].changed_by, 5);
  assert.equal(step1.data.logs[0].changed_by_name, 'Sadia Islam');

  // Valid transition: In Progress -> Resolved with resolution_note
  const note = 'Cleared stuck spooler queue and restarted print service.';
  const step2 = await api('PATCH', '/api/tickets/5/status', {
    token: tokens.sadia,
    body: { status: 'Resolved', resolution_note: note },
  });
  assert.equal(step2.status, 200);
  assert.equal(step2.data.ticket.status, 'Resolved');
  assert.equal(step2.data.ticket.resolution_note, note);
  assert.equal(step2.data.logs.length, 2);
  assert.equal(step2.data.logs[1].old_status, 'In Progress');
  assert.equal(step2.data.logs[1].new_status, 'Resolved');

  // Valid transition: Resolved -> Closed
  const step3 = await api('PATCH', '/api/tickets/5/status', {
    token: tokens.sadia,
    body: { status: 'Closed' },
  });
  assert.equal(step3.status, 200);
  assert.equal(step3.data.ticket.status, 'Closed');
  assert.equal(step3.data.ticket.resolution_note, note);
  assert.equal(step3.data.logs.length, 3);
  assert.equal(step3.data.logs[2].old_status, 'Resolved');
  assert.equal(step3.data.logs[2].new_status, 'Closed');

  // Closed ticket cannot transition further
  const closedTransition = await api('PATCH', '/api/tickets/5/status', {
    token: tokens.sadia,
    body: { status: 'In Progress' },
  });
  assert.equal(closedTransition.status, 400);

  // Audit logs cannot be modified or deleted
  const putLog = await api('PUT', '/api/tickets/5/logs', {
    token: tokens.admin,
    body: { new_status: 'Open' },
  });
  assert.equal(putLog.status, 403);

  const deleteLog = await api('DELETE', `/api/tickets/5/logs/${step3.data.logs[0].id}`, {
    token: tokens.admin,
  });
  assert.equal(deleteLog.status, 403);
});

test('Audit Log Transaction Rollback: Ticket update rolls back if ticket_logs insert fails', async () => {
  await reseedDatabase();

  // Ticket #1 is currently 'In Progress' assigned to Arif (#4)
  const [beforeRows] = await pool.execute('SELECT status, resolution_note FROM tickets WHERE id = 1');
  const [beforeLogs] = await pool.execute('SELECT COUNT(*) AS cnt FROM ticket_logs WHERE ticket = 1');
  assert.equal(beforeRows[0].status, 'In Progress');
  assert.equal(beforeLogs[0].cnt, 1);

  // Wrap pool.getConnection to force failure on INSERT INTO ticket_logs after UPDATE tickets succeeds
  const failingPoolWrapper = {
    async getConnection() {
      const realConn = await pool.getConnection();
      const origExecute = realConn.execute.bind(realConn);
      realConn.execute = async (sql, params) => {
        if (typeof sql === 'string' && sql.includes('INSERT INTO ticket_logs')) {
          throw new Error('Simulated ticket_logs insert failure');
        }
        return origExecute(sql, params);
      };
      return realConn;
    },
  };

  await assert.rejects(
    () =>
      ticketService.updateTicketStatus({
        ticketId: 1,
        nextStatus: 'Resolved',
        resolutionNote: 'Should roll back completely',
        actor: { id: 4, role: 'agent' },
        dbPool: failingPoolWrapper,
      }),
    /Simulated ticket_logs insert failure/
  );

  // Confirm BOTH tickets.status/resolution_note AND ticket_logs rolled back
  const [afterRows] = await pool.execute('SELECT status, resolution_note FROM tickets WHERE id = 1');
  const [afterLogs] = await pool.execute('SELECT COUNT(*) AS cnt FROM ticket_logs WHERE ticket = 1');
  assert.equal(afterRows[0].status, 'In Progress');
  assert.equal(afterRows[0].resolution_note, null);
  assert.equal(afterLogs[0].cnt, 1);
});
