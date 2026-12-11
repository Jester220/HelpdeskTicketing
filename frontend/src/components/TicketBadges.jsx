import { CircleDot, Clock, CheckCircle2, Archive, AlertTriangle } from 'lucide-react';

const STATUS_META = {
  Open: {
    badge: 'border-amber-200 bg-amber-50 text-amber-800',
    dot: 'bg-amber-500',
    icon: CircleDot,
  },
  'In Progress': {
    badge: 'border-blue-200 bg-blue-50 text-blue-800',
    dot: 'bg-blue-600',
    icon: Clock,
  },
  Resolved: {
    badge: 'border-emerald-200 bg-emerald-50 text-emerald-800',
    dot: 'bg-emerald-600',
    icon: CheckCircle2,
  },
  Closed: {
    badge: 'border-slate-200 bg-slate-100 text-slate-700',
    dot: 'bg-slate-500',
    icon: Archive,
  },
};

const PRIORITY_META = {
  Low: 'border-slate-200 bg-slate-50 text-slate-700',
  Medium: 'border-sky-200 bg-sky-50 text-sky-800',
  High: 'border-orange-200 bg-orange-50 text-orange-800',
  Urgent: 'border-rose-200 bg-rose-50 text-rose-800',
};

const WORKFLOW_STAGES = ['Open', 'In Progress', 'Resolved', 'Closed'];

export function StatusBadge({ status }) {
  const meta = STATUS_META[status] || STATUS_META.Open;
  const Icon = meta.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${meta.badge}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{status}</span>
    </span>
  );
}

export function PriorityBadge({ priority }) {
  const styles = PRIORITY_META[priority] || PRIORITY_META.Medium;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[11px] font-medium whitespace-nowrap ${styles}`}
    >
      {priority === 'Urgent' && <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />}
      <span>{priority}</span>
    </span>
  );
}

export function WorkflowStepper({ currentStatus }) {
  const currentIndex = WORKFLOW_STAGES.indexOf(currentStatus);

  return (
    <nav aria-label="Ticket workflow stages" className="w-full">
      <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {WORKFLOW_STAGES.map((stage, idx) => {
          const isCompleted = currentIndex > idx;
          const isCurrent = currentIndex === idx;
          const meta = STATUS_META[stage];

          return (
            <li
              key={stage}
              aria-current={isCurrent ? 'step' : undefined}
              className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs transition-colors duration-150 ${
                isCurrent
                  ? 'border-slate-900 bg-slate-900 font-semibold text-white'
                  : isCompleted
                    ? 'border-emerald-200 bg-emerald-50/70 font-medium text-emerald-900'
                    : 'border-slate-200/90 bg-slate-50/70 font-medium text-slate-500'
              }`}
            >
              <span
                className={`h-2 w-2 shrink-0 rounded-full ${
                  isCurrent
                    ? 'bg-blue-400'
                    : isCompleted
                      ? 'bg-emerald-600'
                      : meta?.dot || 'bg-slate-300'
                }`}
                aria-hidden="true"
              />
              <span className="truncate">{stage}</span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export function formatTimestamp(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
