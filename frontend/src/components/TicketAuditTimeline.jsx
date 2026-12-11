import { ArrowRight, History, ShieldCheck, User } from 'lucide-react';
import { StatusBadge, formatTimestamp } from './TicketBadges';

export default function TicketAuditTimeline({ logs, loading }) {
  return (
    <section className="animate-fade-in rounded-xl border border-slate-200/90 bg-white p-5 shadow-2xs">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700">
            <History className="h-4.5 w-4.5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Status Audit Log &amp; Activity Timeline
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Append-only history retrieved from{' '}
              <code className="rounded bg-slate-100 px-1 py-0.5 text-slate-700">ticket_logs</code>{' '}
              via transactional commits.
            </p>
          </div>
        </div>

        <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
          <ShieldCheck className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
          <span>Immutable ({logs.length})</span>
        </span>
      </div>

      {loading ? (
        <div className="mt-5 space-y-3">
          {[1, 2].map((item) => (
            <div
              key={item}
              className="h-16 animate-pulse rounded-lg border border-slate-200/70 bg-slate-50"
            />
          ))}
        </div>
      ) : logs.length === 0 ? (
        <div className="mt-5 rounded-lg border border-dashed border-slate-200 bg-slate-50/70 px-4 py-6 text-center">
          <p className="text-xs font-medium text-slate-700">No status transitions recorded yet.</p>
          <p className="mt-1 text-xs text-slate-500">
            Audit entries are created automatically whenever the assigned agent updates ticket
            status.
          </p>
        </div>
      ) : (
        <ol className="relative mt-5 space-y-4 border-l border-slate-200 pl-5 ml-2">
          {logs.map((entry, idx) => (
            <li key={entry.id} className="relative">
              <span
                className="absolute -left-[25px] top-2 flex h-2.5 w-2.5 rounded-full border-2 border-white bg-slate-900 ring-1 ring-slate-300"
                aria-hidden="true"
              />
              <div className="rounded-lg border border-slate-200/90 bg-slate-50/60 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[11px] font-semibold text-slate-400">
                      #{idx + 1}
                    </span>
                    {entry.old_status ? (
                      <StatusBadge status={entry.old_status} />
                    ) : (
                      <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 text-xs font-medium text-slate-500">
                        Initial
                      </span>
                    )}
                    <ArrowRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                    <StatusBadge status={entry.new_status} />
                  </div>

                  <time
                    dateTime={entry.changed_at}
                    className="font-mono text-[11px] text-slate-500"
                  >
                    {formatTimestamp(entry.changed_at)}
                  </time>
                </div>

                <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                  <User className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                  <span>
                    Updated by{' '}
                    <span className="font-semibold text-slate-900">{entry.changed_by_name}</span>
                  </span>
                  <span className="rounded bg-white px-1.5 py-0.5 font-mono text-[10px] uppercase text-slate-600 ring-1 ring-slate-200">
                    {entry.changed_by_role}
                  </span>
                  <span className="font-mono text-[11px] text-slate-400">
                    {entry.changed_by_email}
                  </span>
                </div>
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
