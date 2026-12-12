import { Link } from 'react-router-dom';
import { Users, Table2, Layers, ArrowUpRight } from 'lucide-react';

const TEAM_MODULES = [
  {
    member: 'Member 1',
    scope: 'Foundation + F1 & F2',
    status: 'Active (JWT + Reset)',
    details:
      'Shared setup, MySQL schema + token_version migration, JWT auth middleware, signup/login, and 15-minute single-use password reset.',
  },
  {
    member: 'Member 2',
    scope: 'F3 & F4',
    status: 'Active (Create + Visibility)',
    details:
      'Ticket creation, sequential ticket code generation, role-based visibility, filters, search, and ticket detail retrieval.',
  },
  {
    member: 'Member 3',
    scope: 'F5 & F6',
    status: 'Active (Assignment + Audit)',
    to: '/operations',
    details:
      'Admin agent assignment, status workflow transitions, resolution notes, and transactional ticket_logs audit timeline.',
  },
];

const SCHEMA_TABLES = [
  {
    name: 'users',
    columns: 'id, name, email, password, role, token_version, created_at',
  },
  {
    name: 'tickets',
    columns:
      'id, code, title, description, category, priority, status, created_by, assigned_to, created_at, resolution_note',
  },
  {
    name: 'ticket_logs',
    columns: 'id, ticket, changed_by, old_status, new_status, changed_at',
  },
  {
    name: 'password_reset_tokens',
    columns: 'id, user_id, token_hash, expires_at, used_at, created_at',
  },
];

export default function ArchitectureGrid() {
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <section className="animate-fade-in rounded-xl border border-slate-200/90 bg-white p-5 shadow-2xs">
        <div className="flex items-center gap-2.5">
          <Users className="h-4.5 w-4.5 text-slate-600" />
          <h2 className="text-sm font-semibold text-slate-900">Team Module Boundaries</h2>
        </div>
        <p className="mt-1 text-xs text-slate-500">
          F1–F4 authentication &amp; ticketing are active. F5–F6 remain reserved for Member 3 using{' '}
          <code className="text-slate-700">req.user</code>.
        </p>

        <div className="mt-4 space-y-3">
          {TEAM_MODULES.map((item) => (
            <div
              key={item.member}
              className="rounded-lg border border-slate-200/80 bg-slate-50/60 p-3.5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-slate-900">{item.member}</span>
                  <span className="font-mono text-[11px] text-slate-500">{item.scope}</span>
                </div>
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                    item.status.startsWith('Active')
                      ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {item.status}
                </span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{item.details}</p>
              {item.to && (
                <div className="mt-2.5">
                  <Link
                    to={item.to}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700"
                  >
                    <span>Open Assignment &amp; Audit Workspace</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      <section className="animate-fade-in rounded-xl border border-slate-200/90 bg-white p-5 shadow-2xs">
        <div className="flex items-center gap-2.5">
          <Table2 className="h-4.5 w-4.5 text-slate-600" />
          <h2 className="text-sm font-semibold text-slate-900">Shared Database Schema</h2>
        </div>
        <p className="mt-1 text-xs text-slate-500">
          Defined in <code className="text-slate-700">database/schema.sql</code> with foreign keys,
          unique indexes, and sample seed rows in{' '}
          <code className="text-slate-700">database/seed.sql</code>.
        </p>

        <div className="mt-4 space-y-2.5">
          {SCHEMA_TABLES.map((table) => (
            <div
              key={table.name}
              className="rounded-lg border border-slate-200/80 bg-slate-50/60 px-3.5 py-2.5"
            >
              <div className="flex items-center gap-2">
                <Layers className="h-3.5 w-3.5 text-slate-400" />
                <span className="font-mono text-xs font-semibold text-slate-900">
                  {table.name}
                </span>
              </div>
              <p className="mt-1 font-mono text-[11px] leading-relaxed text-slate-600">
                {table.columns}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
