import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  AlertCircle,
  ShieldAlert,
  CheckCircle2,
  User,
  UserCheck,
  Clock,
  Tag,
  FileText,
  History,
} from 'lucide-react';
import LayoutShell from '../components/LayoutShell';
import {
  PriorityBadge,
  StatusBadge,
  formatTicketDate,
} from '../components/TicketBadges';
import { fetchTicketById } from '../services/api';

export default function TicketDetailPage() {
  const { id } = useParams();
  const location = useLocation();
  const createdMessage = location.state?.createdMessage || '';

  const [ticket, setTicket] = useState(null);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorState, setErrorState] = useState(null);

  const loadTicket = useCallback(async () => {
    setLoading(true);
    setErrorState(null);
    try {
      const response = await fetchTicketById(id);
      if (response.ok && response.data?.ticket) {
        setTicket(response.data.ticket);
        setLogs(response.data.logs || []);
      } else {
        setErrorState({
          status: response.status,
          message: response.data?.message || 'Unable to load ticket details.',
        });
      }
    } catch {
      setErrorState({
        status: 0,
        message: 'Cannot reach the backend server. Ensure the API and MySQL are running.',
      });
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadTicket();
  }, [loadTicket]);

  return (
    <LayoutShell>
      <div className="mx-auto max-w-4xl space-y-6 animate-fade-in">
        <div className="flex items-center justify-between gap-4">
          <Link
            to="/tickets"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Tickets</span>
          </Link>
        </div>

        {createdMessage && !errorState && (
          <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
            <div>
              <p className="font-semibold">Ticket submitted</p>
              <p className="mt-0.5">{createdMessage}</p>
            </div>
          </div>
        )}

        {loading && (
          <div className="space-y-4 rounded-xl border border-slate-200/90 bg-white p-6">
            <div className="h-6 w-1/3 animate-pulse rounded bg-slate-100" />
            <div className="h-4 w-2/3 animate-pulse rounded bg-slate-100" />
            <div className="h-28 animate-pulse rounded bg-slate-100" />
          </div>
        )}

        {!loading && errorState && (
          <section className="rounded-xl border border-slate-200/90 bg-white p-8 text-center shadow-2xs">
            <div
              className={`mx-auto flex h-11 w-11 items-center justify-center rounded-full ${
                errorState.status === 403
                  ? 'bg-amber-50 text-amber-700'
                  : 'bg-rose-50 text-rose-700'
              }`}
            >
              {errorState.status === 403 ? (
                <ShieldAlert className="h-5 w-5" />
              ) : (
                <AlertCircle className="h-5 w-5" />
              )}
            </div>
            <h2 className="mt-3 text-base font-semibold text-slate-900">
              {errorState.status === 403
                ? 'Access Restricted'
                : errorState.status === 404
                  ? 'Ticket Not Found'
                  : 'Unable to Load Ticket'}
            </h2>
            <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-slate-600">
              {errorState.message}
            </p>
            <div className="mt-5 flex items-center justify-center gap-2.5">
              <Link
                to="/tickets"
                className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
              >
                Return to My Tickets
              </Link>
              {errorState.status === 0 && (
                <button
                  type="button"
                  onClick={loadTicket}
                  className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Retry
                </button>
              )}
            </div>
          </section>
        )}

        {!loading && ticket && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* Main Ticket Content */}
            <div className="space-y-6 lg:col-span-2">
              <section className="rounded-xl border border-slate-200/90 bg-white p-6 shadow-2xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded bg-slate-100 px-2.5 py-1 font-mono text-xs font-semibold text-slate-800">
                    {ticket.code}
                  </span>
                  <StatusBadge status={ticket.status} />
                  <PriorityBadge priority={ticket.priority} />
                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-700">
                    <Tag className="h-3 w-3 text-slate-500" />
                    <span>{ticket.category}</span>
                  </span>
                </div>

                <h1 className="mt-4 text-lg font-semibold tracking-tight text-slate-900">
                  {ticket.title}
                </h1>

                <div className="mt-5 border-t border-slate-100 pt-5">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    <FileText className="h-3.5 w-3.5" />
                    <span>Description</span>
                  </div>
                  <p className="mt-2.5 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
                    {ticket.description}
                  </p>
                </div>

                {ticket.resolution_note && (
                  <div className="mt-6 rounded-lg border border-emerald-200 bg-emerald-50/70 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-emerald-800">
                      Resolution Note
                    </p>
                    <p className="mt-1.5 whitespace-pre-wrap text-xs leading-relaxed text-emerald-950">
                      {ticket.resolution_note}
                    </p>
                  </div>
                )}
              </section>

              {/* Read-Only Status Audit History */}
              <section className="rounded-xl border border-slate-200/90 bg-white p-6 shadow-2xs">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <History className="h-4 w-4 text-slate-500" />
                    <h2 className="text-sm font-semibold text-slate-900">Status Audit Log</h2>
                  </div>
                  <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-medium text-slate-500">
                    F5 / F6 Workflow
                  </span>
                </div>

                {logs.length === 0 ? (
                  <p className="mt-3 text-xs text-slate-500">
                    No status transitions recorded yet. Ticket is currently{' '}
                    <strong className="text-slate-700">{ticket.status}</strong>.
                  </p>
                ) : (
                  <div className="mt-4 space-y-3">
                    {logs.map((entry) => (
                      <div
                        key={entry.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200/80 bg-slate-50/60 px-3.5 py-2.5 text-xs"
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-medium text-slate-800">
                            {entry.changed_by_name}
                          </span>
                          <span className="text-slate-500">changed status</span>
                          {entry.old_status && (
                            <>
                              <StatusBadge status={entry.old_status} />
                              <span className="text-slate-400">&rarr;</span>
                            </>
                          )}
                          <StatusBadge status={entry.new_status} />
                        </div>
                        <span className="font-mono text-[11px] text-slate-500">
                          {formatTicketDate(entry.changed_at)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>

            {/* Metadata Sidebar */}
            <aside className="space-y-4">
              <section className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-2xs space-y-4">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Ticket Metadata
                </h2>

                <div className="flex items-start gap-2.5">
                  <User className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium text-slate-500">Created By</p>
                    <p className="truncate text-xs font-semibold text-slate-900">
                      {ticket.created_by_name}
                    </p>
                    <p className="truncate font-mono text-[11px] text-slate-500">
                      {ticket.created_by_email}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5 border-t border-slate-100 pt-3.5">
                  <UserCheck className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium text-slate-500">Assigned Agent</p>
                    {ticket.assigned_to_name ? (
                      <>
                        <p className="truncate text-xs font-semibold text-slate-900">
                          {ticket.assigned_to_name}
                        </p>
                        <p className="truncate font-mono text-[11px] text-slate-500">
                          {ticket.assigned_to_email}
                        </p>
                      </>
                    ) : (
                      <p className="text-xs italic text-slate-500">Unassigned</p>
                    )}
                  </div>
                </div>

                <div className="flex items-start gap-2.5 border-t border-slate-100 pt-3.5">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                  <div>
                    <p className="text-[11px] font-medium text-slate-500">Created At</p>
                    <p className="text-xs font-medium text-slate-800">
                      {formatTicketDate(ticket.created_at)}
                    </p>
                  </div>
                </div>
              </section>
            </aside>
          </div>
        )}
      </div>
    </LayoutShell>
  );
}
