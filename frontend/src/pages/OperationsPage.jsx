import { useCallback, useEffect, useId, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  RefreshCw,
  UserCheck,
  Ticket,
  ArrowUpRight,
  AlertCircle,
  Clock,
  CheckCircle2,
  Inbox,
} from 'lucide-react';
import LayoutShell from '../components/LayoutShell';
import TicketAssignmentPanel from '../components/TicketAssignmentPanel';
import { PriorityBadge, StatusBadge, formatTimestamp } from '../components/TicketBadges';
import { useAuth } from '../context/AuthContext';
import { fetchAgents, fetchTickets } from '../services/api';

const STATUS_FILTERS = ['All', 'Open', 'In Progress', 'Resolved', 'Closed'];

export default function OperationsPage() {
  const { user } = useAuth();
  const tableCaptionId = useId();

  const [tickets, setTickets] = useState([]);
  const [agents, setAgents] = useState([]);
  const [selectedTicketId, setSelectedTicketId] = useState(null);
  const [activeFilter, setActiveFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const isAdmin = user?.role === 'admin';
  const isAgent = user?.role === 'agent';

  const loadWorkspaceData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const ticketsPromise = fetchTickets();
      const agentsPromise = isAdmin ? fetchAgents() : Promise.resolve(null);
      const [ticketsRes, agentsRes] = await Promise.all([ticketsPromise, agentsPromise]);

      if (!ticketsRes.ok) {
        setError(ticketsRes.data?.message || 'Unable to load tickets.');
        setTickets([]);
      } else {
        const list = ticketsRes.data?.tickets || [];
        setTickets(list);
        setSelectedTicketId((prev) => {
          if (prev && list.some((t) => t.id === prev)) return prev;
          return list[0]?.id ?? null;
        });
      }

      if (agentsRes) {
        if (agentsRes.ok) {
          setAgents(agentsRes.data?.agents || []);
        } else {
          setAgents([]);
        }
      }
    } catch {
      setError('Cannot reach the backend API. Ensure the server and MySQL are running.');
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    loadWorkspaceData();
  }, [loadWorkspaceData]);

  const filterOptions = useMemo(() => {
    return isAdmin ? ['All', 'Unassigned', ...STATUS_FILTERS.slice(1)] : STATUS_FILTERS;
  }, [isAdmin]);

  const filteredTickets = useMemo(() => {
    if (activeFilter === 'All') return tickets;
    if (activeFilter === 'Unassigned') return tickets.filter((t) => !t.assigned_to);
    return tickets.filter((t) => t.status === activeFilter);
  }, [tickets, activeFilter]);

  const stats = useMemo(() => {
    const unassigned = tickets.filter((t) => !t.assigned_to).length;
    const active = tickets.filter(
      (t) => t.status === 'Open' || t.status === 'In Progress'
    ).length;
    const resolvedOrClosed = tickets.filter(
      (t) => t.status === 'Resolved' || t.status === 'Closed'
    ).length;
    return {
      total: tickets.length,
      unassigned,
      active,
      resolvedOrClosed,
    };
  }, [tickets]);

  const selectedTicket = useMemo(
    () => tickets.find((t) => t.id === selectedTicketId) || null,
    [tickets, selectedTicketId]
  );

  function handleTicketAssigned(updatedTicket) {
    setTickets((prev) =>
      prev.map((item) => (item.id === updatedTicket.id ? updatedTicket : item))
    );
  }

  const pageMeta = isAdmin
    ? {
        title: 'Ticket Assignment & Audit Console',
        subtitle:
          'Assign unassigned requests to support agents, rebalance active ownership, and inspect immutable status histories.',
      }
    : isAgent
      ? {
          title: 'My Assigned Tickets',
          subtitle:
            'Review tickets assigned to you, transition workflow statuses, record resolution notes, and track activity logs.',
        }
      : {
          title: 'My Ticket Status & History',
          subtitle:
            'Track the assigned support agent, resolution progress, and audit timeline for tickets you submitted.',
        };

  return (
    <LayoutShell>
      <div className="space-y-6">
        {/* Page Header */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-semibold tracking-tight text-slate-900">
                {pageMeta.title}
              </h2>
              <span className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 font-mono text-[11px] font-medium uppercase text-slate-600">
                {user?.role}
              </span>
            </div>
            <p className="mt-1 text-sm text-slate-600">{pageMeta.subtitle}</p>
          </div>

          <button
            type="button"
            onClick={loadWorkspaceData}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>{loading ? 'Refreshing...' : 'Refresh Queue'}</span>
          </button>
        </div>

        {/* Summary Metrics */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>{isAgent ? 'Assigned to Me' : 'Total Visible'}</span>
              <Ticket className="h-4 w-4 text-slate-400" aria-hidden="true" />
            </div>
            <p className="mt-2 font-mono text-2xl font-semibold text-slate-900">{stats.total}</p>
          </div>

          <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>{isAdmin ? 'Unassigned Queue' : 'Active Queue'}</span>
              {isAdmin ? (
                <Inbox className="h-4 w-4 text-amber-500" aria-hidden="true" />
              ) : (
                <Clock className="h-4 w-4 text-blue-500" aria-hidden="true" />
              )}
            </div>
            <p className="mt-2 font-mono text-2xl font-semibold text-slate-900">
              {isAdmin ? stats.unassigned : stats.active}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Open / In Progress</span>
              <Clock className="h-4 w-4 text-blue-600" aria-hidden="true" />
            </div>
            <p className="mt-2 font-mono text-2xl font-semibold text-slate-900">{stats.active}</p>
          </div>

          <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Resolved / Closed</span>
              <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
            </div>
            <p className="mt-2 font-mono text-2xl font-semibold text-slate-900">
              {stats.resolvedOrClosed}
            </p>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-900"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <div className={`grid grid-cols-1 gap-6 ${isAdmin ? 'xl:grid-cols-12' : ''}`}>
          {/* Tickets Table */}
          <section
            className={`animate-fade-in rounded-xl border border-slate-200/90 bg-white shadow-2xs ${
              isAdmin ? 'xl:col-span-8' : ''
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 px-5 py-4">
              <div>
                <h3 id={tableCaptionId} className="text-sm font-semibold text-slate-900">
                  {isAdmin
                    ? 'All Helpdesk Tickets'
                    : isAgent
                      ? 'Assigned Ticket Queue'
                      : 'Submitted Tickets'}
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  Showing {filteredTickets.length} of {tickets.length} tickets
                </p>
              </div>

              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter tickets by status">
                {filterOptions.map((filter) => {
                  const active = activeFilter === filter;
                  return (
                    <button
                      key={filter}
                      type="button"
                      onClick={() => setActiveFilter(filter)}
                      aria-pressed={active}
                      className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                        active
                          ? 'bg-slate-900 text-white'
                          : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {filter}
                    </button>
                  );
                })}
              </div>
            </div>

            {loading ? (
              <div className="space-y-3 p-5">
                {[1, 2, 3].map((row) => (
                  <div
                    key={row}
                    className="h-14 animate-pulse rounded-lg border border-slate-200/70 bg-slate-50"
                  />
                ))}
              </div>
            ) : filteredTickets.length === 0 ? (
              <div className="px-6 py-12 text-center">
                <p className="text-sm font-medium text-slate-700">
                  No tickets match the selected filter.
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {isAgent
                    ? 'Assigned tickets from an administrator will appear here.'
                    : 'Switch filter tabs or refresh the queue to check for updates.'}
                </p>
              </div>
            ) : (
              <div
                tabIndex={0}
                role="region"
                aria-labelledby={tableCaptionId}
                className="responsive-table-wrapper"
              >
                <table className="responsive-table text-left text-xs">
                  <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th scope="col" className="border-b border-slate-200 px-5 py-3">
                        Ticket
                      </th>
                      <th scope="col" className="border-b border-slate-200 px-4 py-3">
                        Priority
                      </th>
                      <th scope="col" className="border-b border-slate-200 px-4 py-3">
                        Status
                      </th>
                      <th scope="col" className="border-b border-slate-200 px-4 py-3">
                        Assigned Agent
                      </th>
                      <th scope="col" className="border-b border-slate-200 px-4 py-3">
                        Created
                      </th>
                      <th scope="col" className="border-b border-slate-200 px-5 py-3 text-right">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/70">
                    {filteredTickets.map((ticket) => {
                      const isSelected = isAdmin && selectedTicket?.id === ticket.id;
                      return (
                        <tr
                          key={ticket.id}
                          className={`transition-colors ${
                            isSelected ? 'bg-blue-50/40' : 'hover:bg-slate-50/80'
                          }`}
                        >
                          <th scope="row" className="px-5 py-3.5 font-normal">
                            <div className="flex flex-col gap-0.5">
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-[11px] font-semibold text-blue-700">
                                  {ticket.code}
                                </span>
                                <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                                  {ticket.category}
                                </span>
                              </div>
                              <Link
                                to={`/tickets/${ticket.id}`}
                                className="font-semibold text-slate-900 hover:text-blue-700"
                              >
                                {ticket.title}
                              </Link>
                              <span className="text-[11px] text-slate-500">
                                By {ticket.created_by_name}
                              </span>
                            </div>
                          </th>

                          <td data-label="Priority" className="px-4 py-3.5">
                            <PriorityBadge priority={ticket.priority} />
                          </td>

                          <td data-label="Status" className="px-4 py-3.5">
                            <StatusBadge status={ticket.status} />
                          </td>

                          <td data-label="Assigned Agent" className="px-4 py-3.5">
                            {ticket.assigned_to ? (
                              <div className="flex items-center gap-1.5">
                                <UserCheck
                                  className="h-3.5 w-3.5 shrink-0 text-emerald-600"
                                  aria-hidden="true"
                                />
                                <span className="font-medium text-slate-900">
                                  {ticket.assigned_agent_name}
                                </span>
                              </div>
                            ) : (
                              <span className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                                Unassigned
                              </span>
                            )}
                          </td>

                          <td
                            data-label="Created"
                            className="px-4 py-3.5 font-mono text-[11px] text-slate-500 whitespace-nowrap"
                          >
                            {formatTimestamp(ticket.created_at)}
                          </td>

                          <td data-label="Actions" className="px-5 py-3.5 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-2">
                              {isAdmin && (
                                <button
                                  type="button"
                                  onClick={() => setSelectedTicketId(ticket.id)}
                                  className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                                    isSelected
                                      ? 'border-blue-600 bg-blue-600 text-white'
                                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                                  }`}
                                >
                                  {ticket.assigned_to ? 'Reassign' : 'Assign'}
                                </button>
                              )}
                              <Link
                                to={`/tickets/${ticket.id}`}
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-800 transition-colors hover:bg-slate-50"
                              >
                                <span>{isAgent ? 'Manage' : 'Details'}</span>
                                <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                              </Link>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Admin Quick Assignment Side Panel */}
          {isAdmin && (
            <aside className="space-y-4 xl:col-span-4">
              {selectedTicket ? (
                <>
                  <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-blue-700">
                        {selectedTicket.code}
                      </span>
                      <StatusBadge status={selectedTicket.status} />
                    </div>
                    <h3 className="mt-2 text-sm font-semibold text-slate-900">
                      {selectedTicket.title}
                    </h3>
                    <p className="mt-1 line-clamp-3 text-xs leading-relaxed text-slate-600">
                      {selectedTicket.description}
                    </p>
                    <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
                      <span className="text-slate-500">
                        Requester: <strong className="text-slate-800">{selectedTicket.created_by_name}</strong>
                      </span>
                      <Link
                        to={`/tickets/${selectedTicket.id}`}
                        className="inline-flex items-center gap-1 font-semibold text-blue-600 hover:text-blue-700"
                      >
                        <span>Full Details &amp; Audit</span>
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>

                  <TicketAssignmentPanel
                    ticket={selectedTicket}
                    agents={agents}
                    onAssigned={handleTicketAssigned}
                  />
                </>
              ) : (
                <div className="rounded-xl border border-dashed border-slate-200 bg-white p-6 text-center text-xs text-slate-500">
                  Select a ticket from the queue to assign or reassign an agent.
                </div>
              )}
            </aside>
          )}
        </div>
      </div>
    </LayoutShell>
  );
}
