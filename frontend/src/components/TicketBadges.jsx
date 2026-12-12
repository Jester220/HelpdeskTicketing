export const TICKET_CATEGORIES = [
  'Network',
  'Account & Access',
  'Hardware',
  'Software',
  'Email & Collaboration',
  'Facility & Lab',
  'Other',
];

export const TICKET_PRIORITIES = ['Low', 'Medium', 'High', 'Urgent'];

export const TICKET_STATUSES = ['Open', 'In Progress', 'Resolved', 'Closed'];

const STATUS_STYLES = {
  Open: 'bg-blue-50 text-blue-700 ring-1 ring-blue-200',
  'In Progress': 'bg-amber-50 text-amber-800 ring-1 ring-amber-200',
  Resolved: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200',
  Closed: 'bg-slate-100 text-slate-700 ring-1 ring-slate-200',
};

const PRIORITY_STYLES = {
  Low: 'bg-slate-100 text-slate-700 ring-1 ring-slate-200',
  Medium: 'bg-sky-50 text-sky-700 ring-1 ring-sky-200',
  High: 'bg-orange-50 text-orange-700 ring-1 ring-orange-200',
  Urgent: 'bg-rose-50 text-rose-700 ring-1 ring-rose-200',
};

export function StatusBadge({ status }) {
  const style = STATUS_STYLES[status] || 'bg-slate-100 text-slate-700 ring-1 ring-slate-200';
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap ${style}`}
    >
      {status}
    </span>
  );
}

export function PriorityBadge({ priority }) {
  const style = PRIORITY_STYLES[priority] || 'bg-slate-100 text-slate-700 ring-1 ring-slate-200';
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap ${style}`}
    >
      {priority}
    </span>
  );
}

export function formatTicketDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getRoleScopeMeta(role) {
  if (role === 'admin') {
    return {
      title: 'All Tickets',
      navLabel: 'All Tickets',
      badge: 'Admin Scope',
      subtitle: 'Viewing all helpdesk tickets across every user and support agent.',
    };
  }
  if (role === 'agent') {
    return {
      title: 'Assigned Tickets',
      navLabel: 'Assigned Tickets',
      badge: 'Agent Queue',
      subtitle: 'Viewing support tickets currently assigned to your agent account.',
    };
  }
  return {
    title: 'My Tickets',
    navLabel: 'My Tickets',
    badge: 'My Submissions',
    subtitle: 'Viewing tickets you submitted. Create a new request or open a ticket for details.',
  };
}
