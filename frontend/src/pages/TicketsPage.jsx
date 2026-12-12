import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  Search,
  RefreshCw,
  Ticket as TicketIcon,
  AlertCircle,
  FilterX,
  ArrowUpRight,
} from 'lucide-react';
import LayoutShell from '../components/LayoutShell';
import {
  PriorityBadge,
  StatusBadge,
  TICKET_CATEGORIES,
  TICKET_PRIORITIES,
  TICKET_STATUSES,
  formatTicketDate,
  getRoleScopeMeta,
} from '../components/TicketBadges';
import { useAuth } from '../context/AuthContext';
import { fetchTickets } from '../services/api';

const INITIAL_COUNTS = {
  total: 0,
  open: 0,
  in_progress: 0,
  resolved: 0,
  closed: 0,
};

export default function TicketsPage() {
  const { user } = useAuth();
  const scopeMeta = getRoleScopeMeta(user?.role);

  const [tickets, setTickets] = useState([]);
  const [counts, setCounts] = useState(INITIAL_COUNTS);
  const [apiCategories, setApiCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [sortOrder, setSortOrder] = useState('newest');

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadTickets = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetchTickets({
        status: statusFilter,
        priority: priorityFilter,
        category: categoryFilter,
        search: debouncedSearch,
        sort: sortOrder,
      });

      if (response.ok && response.data?.success) {
        setTickets(response.data.tickets || []);
        setCounts(response.data.counts || INITIAL_COUNTS);
        setApiCategories(response.data.meta?.categories || []);
      } else {
        setError(response.data?.message || 'Unable to load tickets.');
      }
    } catch {
      setError('Cannot reach the backend server. Ensure the API and MySQL are running.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, priorityFilter, categoryFilter, debouncedSearch, sortOrder]);

  useEffect(() => {
    loadTickets();
  }, [loadTickets]);

  const categoryOptions = useMemo(() => {
    const merged = new Set([...TICKET_CATEGORIES, ...apiCategories]);
    return Array.from(merged);
  }, [apiCategories]);

  const hasActiveFilters =
    Boolean(debouncedSearch) ||
    statusFilter !== 'all' ||
    priorityFilter !== 'all' ||
    categoryFilter !== 'all' ||
    sortOrder !== 'newest';

  function clearFilters() {
    setSearchInput('');
    setDebouncedSearch('');
    setStatusFilter('all');
    setPriorityFilter('all');
    setCategoryFilter('all');
    setSortOrder('newest');
  }

  const statCards = [
    { key: 'all', label: 'Total Visible', value: counts.total, filterStatus: 'all' },
    { key: 'open', label: 'Open', value: counts.open, filterStatus: 'Open' },
    { key: 'in_progress', label: 'In Progress', value: counts.in_progress, filterStatus: 'In Progress' },
    { key: 'resolved', label: 'Resolved', value: counts.resolved, filterStatus: 'Resolved' },
    { key: 'closed', label: 'Closed', value: counts.closed, filterStatus: 'Closed' },
  ];

  const emptyMessage =
    user?.role === 'agent'
      ? 'No tickets are currently assigned to you.'
      : user?.role === 'admin'
        ? 'No tickets exist in the system yet.'
        : "You haven't created any support tickets yet.";

  return (
    <LayoutShell>
      <div className="space-y-6 animate-fade-in">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="text-xl font-semibold tracking-tight text-slate-900">
                {scopeMeta.title}
              </h2>
              <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-medium text-blue-700 ring-1 ring-blue-200">
                {scopeMeta.badge}
              </span>
            </div>
            <p className="mt-1 text-sm text-slate-600">{scopeMeta.subtitle}</p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={loadTickets}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
            <Link
              to="/tickets/new"
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>New Ticket</span>
            </Link>
          </div>
        </div>

        {/* Summary Stat Cards */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {statCards.map((card) => {
            const isSelected = statusFilter === card.filterStatus;
            return (
              <button
                key={card.key}
                type="button"
                onClick={() =>
                  setStatusFilter((prev) =>
                    prev === card.filterStatus && card.filterStatus !== 'all'
                      ? 'all'
                      : card.filterStatus
                  )
                }
                className={`rounded-xl border p-3.5 text-left transition-colors ${
                  isSelected
                    ? 'border-blue-600 bg-blue-50/40 ring-1 ring-blue-600/20'
                    : 'border-slate-200/90 bg-white hover:border-slate-300'
                }`}
              >
                <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
                  {card.label}
                </p>
                <p className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
                  {card.value}
                </p>
              </button>
            );
          })}
        </div>

        {/* Search & Filters */}
        <section className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
            <div className="relative md:col-span-4">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search code (TKT-1001), title, description..."
                aria-label="Search tickets"
                className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs text-slate-900 outline-none transition-colors focus:border-blue-600"
              />
            </div>

            <div className="md:col-span-2">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label="Filter by status"
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 outline-none transition-colors focus:border-blue-600"
              >
                <option value="all">All Statuses</option>
                {TICKET_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <select
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
                aria-label="Filter by priority"
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 outline-none transition-colors focus:border-blue-600"
              >
                <option value="all">All Priorities</option>
                {TICKET_PRIORITIES.map((priority) => (
                  <option key={priority} value={priority}>
                    {priority}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                aria-label="Filter by category"
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 outline-none transition-colors focus:border-blue-600"
              >
                <option value="all">All Categories</option>
                {categoryOptions.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <select
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
                aria-label="Sort tickets"
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 outline-none transition-colors focus:border-blue-600"
              >
                <option value="newest">Newest First</option>
                <option value="oldest">Oldest First</option>
                <option value="priority">Highest Priority</option>
              </select>
            </div>
          </div>

          {hasActiveFilters && (
            <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
              <span>
                Showing <strong className="text-slate-800">{tickets.length}</strong> filtered
                result(s)
              </span>
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1 font-medium text-blue-600 hover:text-blue-700"
              >
                <FilterX className="h-3.5 w-3.5" />
                <span>Clear filters</span>
              </button>
            </div>
          )}
        </section>

        {/* Error Alert */}
        {error && (
          <div className="flex items-start justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <div>
                <p className="font-semibold">Failed to load tickets</p>
                <p className="mt-0.5">{error}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={loadTickets}
              className="rounded-lg border border-rose-200 bg-white px-3 py-1.5 font-medium text-rose-700 hover:bg-rose-100"
            >
              Retry
            </button>
          </div>
        )}

        {/* Tickets Table / Empty State */}
        <section className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-2xs">
          {loading ? (
            <div className="space-y-3 p-6">
              {[1, 2, 3].map((row) => (
                <div
                  key={row}
                  className="h-12 animate-pulse rounded-lg bg-slate-100"
                />
              ))}
            </div>
          ) : tickets.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-500">
                <TicketIcon className="h-5 w-5" />
              </div>
              <h3 className="mt-3 text-sm font-semibold text-slate-900">
                {hasActiveFilters ? 'No tickets match your filters' : 'No tickets to display'}
              </h3>
              <p className="mt-1 max-w-sm text-xs text-slate-500">
                {hasActiveFilters
                  ? 'Try adjusting your search query or clearing active status/priority filters.'
                  : emptyMessage}
              </p>
              <div className="mt-4 flex items-center gap-2.5">
                {hasActiveFilters ? (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Clear Filters
                  </button>
                ) : (
                  user?.role !== 'agent' && (
                    <Link
                      to="/tickets/new"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Create First Ticket</span>
                    </Link>
                  )
                )}
              </div>
            </div>
          ) : (
            <>
              {/* Desktop Table */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      <th className="px-4 py-3">Code</th>
                      <th className="px-4 py-3">Ticket</th>
                      <th className="px-4 py-3">Priority</th>
                      <th className="px-4 py-3">Status</th>
                      {user?.role !== 'user' && <th className="px-4 py-3">Created By</th>}
                      {user?.role !== 'agent' && <th className="px-4 py-3">Assigned To</th>}
                      <th className="px-4 py-3">Created</th>
                      <th className="px-4 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {tickets.map((ticket) => (
                      <tr
                        key={ticket.id}
                        className="transition-colors hover:bg-slate-50/70"
                      >
                        <td className="px-4 py-3.5 align-top">
                          <Link
                            to={`/tickets/${ticket.id}`}
                            className="inline-block rounded bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-800 hover:bg-blue-50 hover:text-blue-700"
                          >
                            {ticket.code}
                          </Link>
                        </td>
                        <td className="max-w-xs px-4 py-3.5 align-top">
                          <Link
                            to={`/tickets/${ticket.id}`}
                            className="font-semibold text-slate-900 hover:text-blue-600"
                          >
                            {ticket.title}
                          </Link>
                          <p className="mt-0.5 text-[11px] text-slate-500">{ticket.category}</p>
                        </td>
                        <td className="px-4 py-3.5 align-top">
                          <PriorityBadge priority={ticket.priority} />
                        </td>
                        <td className="px-4 py-3.5 align-top">
                          <StatusBadge status={ticket.status} />
                        </td>
                        {user?.role !== 'user' && (
                          <td className="px-4 py-3.5 align-top text-slate-700">
                            <p className="font-medium">{ticket.created_by_name}</p>
                            <p className="font-mono text-[11px] text-slate-400">
                              {ticket.created_by_email}
                            </p>
                          </td>
                        )}
                        {user?.role !== 'agent' && (
                          <td className="px-4 py-3.5 align-top">
                            {ticket.assigned_to_name ? (
                              <span className="font-medium text-slate-700">
                                {ticket.assigned_to_name}
                              </span>
                            ) : (
                              <span className="italic text-slate-400">Unassigned</span>
                            )}
                          </td>
                        )}
                        <td className="whitespace-nowrap px-4 py-3.5 align-top text-slate-500">
                          {formatTicketDate(ticket.created_at)}
                        </td>
                        <td className="px-4 py-3.5 text-right align-top">
                          <Link
                            to={`/tickets/${ticket.id}`}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                          >
                            <span>View</span>
                            <ArrowUpRight className="h-3 w-3" />
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Card List */}
              <div className="divide-y divide-slate-100 md:hidden">
                {tickets.map((ticket) => (
                  <Link
                    key={ticket.id}
                    to={`/tickets/${ticket.id}`}
                    className="block p-4 transition-colors hover:bg-slate-50"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-800">
                        {ticket.code}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <PriorityBadge priority={ticket.priority} />
                        <StatusBadge status={ticket.status} />
                      </div>
                    </div>
                    <p className="mt-2 text-sm font-semibold text-slate-900">{ticket.title}</p>
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                      <span>{ticket.category}</span>
                      <span>{formatTicketDate(ticket.created_at)}</span>
                    </div>
                  </Link>
                ))}
              </div>
            </>
          )}
        </section>
      </div>
    </LayoutShell>
  );
}
