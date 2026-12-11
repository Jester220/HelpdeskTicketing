import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  UserCheck,
  User,
  Calendar,
  Tag,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import LayoutShell from '../components/LayoutShell';
import TicketAssignmentPanel from '../components/TicketAssignmentPanel';
import TicketWorkflowPanel from '../components/TicketWorkflowPanel';
import TicketAuditTimeline from '../components/TicketAuditTimeline';
import { PriorityBadge, StatusBadge, formatTimestamp } from '../components/TicketBadges';
import { useAuth } from '../context/AuthContext';
import { fetchAgents, fetchTicketDetails } from '../services/api';

export default function TicketDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();

  const [ticket, setTicket] = useState(null);
  const [logs, setLogs] = useState([]);
  const [agents, setAgents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const isAdmin = user?.role === 'admin';

  const loadTicket = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const detailPromise = fetchTicketDetails(id);
      const agentsPromise = isAdmin ? fetchAgents() : Promise.resolve(null);
      const [detailRes, agentsRes] = await Promise.all([detailPromise, agentsPromise]);

      if (!detailRes.ok || !detailRes.data?.ticket) {
        setError(detailRes.data?.message || 'Unable to load ticket details.');
        setTicket(null);
        setLogs([]);
      } else {
        setTicket(detailRes.data.ticket);
        setLogs(detailRes.data.logs || []);
      }

      if (agentsRes?.ok) {
        setAgents(agentsRes.data?.agents || []);
      }
    } catch {
      setError('Cannot reach the backend API. Ensure the server and MySQL are running.');
    } finally {
      setLoading(false);
    }
  }, [id, isAdmin]);

  useEffect(() => {
    loadTicket();
  }, [loadTicket]);

  function handleTicketAssigned(updatedTicket) {
    setTicket(updatedTicket);
  }

  function handleStatusUpdated(updatedTicket, updatedLogs) {
    setTicket(updatedTicket);
    if (Array.isArray(updatedLogs)) {
      setLogs(updatedLogs);
    }
  }

  return (
    <LayoutShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/operations"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Assignment &amp; Workflow</span>
          </Link>

          <button
            type="button"
            onClick={loadTicket}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>

        {loading ? (
          <div className="space-y-4">
            <div className="h-44 animate-pulse rounded-xl border border-slate-200 bg-white" />
            <div className="h-64 animate-pulse rounded-xl border border-slate-200 bg-white" />
          </div>
        ) : error ? (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-900"
          >
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" aria-hidden="true" />
            <div>
              <p className="font-semibold">Unable to display ticket</p>
              <p className="mt-1 text-xs">{error}</p>
            </div>
          </div>
        ) : (
          ticket && (
            <>
              {/* Ticket Header & Details Card */}
              <section className="animate-fade-in rounded-xl border border-slate-200/90 bg-white p-6 shadow-2xs">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md border border-blue-200 bg-blue-50 px-2.5 py-0.5 font-mono text-xs font-semibold text-blue-800">
                        {ticket.code}
                      </span>
                      <StatusBadge status={ticket.status} />
                      <PriorityBadge priority={ticket.priority} />
                    </div>
                    <h2 className="text-xl font-semibold tracking-tight text-slate-900">
                      {ticket.title}
                    </h2>
                  </div>
                </div>

                <p className="mt-4 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
                  {ticket.description}
                </p>

                <dl className="mt-6 grid grid-cols-1 gap-3 border-t border-slate-200/80 pt-5 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 px-3.5 py-2.5">
                    <dt className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-slate-500">
                      <User className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Requester</span>
                    </dt>
                    <dd className="mt-1 text-xs font-semibold text-slate-900">
                      {ticket.created_by_name}
                    </dd>
                    <dd className="truncate font-mono text-[11px] text-slate-500">
                      {ticket.created_by_email}
                    </dd>
                  </div>

                  <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 px-3.5 py-2.5">
                    <dt className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-slate-500">
                      <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Assigned Agent</span>
                    </dt>
                    {ticket.assigned_to ? (
                      <>
                        <dd className="mt-1 text-xs font-semibold text-slate-900">
                          {ticket.assigned_agent_name}
                        </dd>
                        <dd className="truncate font-mono text-[11px] text-slate-500">
                          {ticket.assigned_agent_email}
                        </dd>
                      </>
                    ) : (
                      <dd className="mt-1 text-xs font-medium text-amber-800">Unassigned</dd>
                    )}
                  </div>

                  <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 px-3.5 py-2.5">
                    <dt className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-slate-500">
                      <Tag className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Category</span>
                    </dt>
                    <dd className="mt-1 text-xs font-semibold text-slate-900">
                      {ticket.category}
                    </dd>
                  </div>

                  <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 px-3.5 py-2.5">
                    <dt className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-slate-500">
                      <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Created At</span>
                    </dt>
                    <dd className="mt-1 font-mono text-xs font-medium text-slate-800">
                      {formatTimestamp(ticket.created_at)}
                    </dd>
                  </div>
                </dl>
              </section>

              {/* Controls & Audit Log Grid */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <div className="space-y-6 lg:col-span-5">
                  {isAdmin && (
                    <TicketAssignmentPanel
                      ticket={ticket}
                      agents={agents}
                      onAssigned={handleTicketAssigned}
                    />
                  )}

                  <TicketWorkflowPanel
                    ticket={ticket}
                    currentUser={user}
                    onUpdated={handleStatusUpdated}
                  />
                </div>

                <div className="lg:col-span-7">
                  <TicketAuditTimeline logs={logs} loading={false} />
                </div>
              </div>
            </>
          )
        )}
      </div>
    </LayoutShell>
  );
}
