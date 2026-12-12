import { useEffect, useId, useRef, useState } from 'react';
import { UserCheck, UserPlus, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { assignTicket } from '../services/api';

export default function TicketAssignmentPanel({ ticket, agents, onAssigned }) {
  const headingId = useId();
  const selectId = useId();
  const errorId = useId();
  const selectRef = useRef(null);

  const [selectedAgentId, setSelectedAgentId] = useState(
    ticket?.assigned_to ? String(ticket.assigned_to) : ''
  );
  const [fieldError, setFieldError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    setSelectedAgentId(ticket?.assigned_to ? String(ticket.assigned_to) : '');
    setFieldError('');
  }, [ticket?.id, ticket?.assigned_to]);

  const isReassign = Boolean(ticket?.assigned_to);

  async function handleSubmit(e) {
    e.preventDefault();
    setFeedback(null);

    if (!selectedAgentId) {
      setFieldError('Please select a support agent before submitting.');
      selectRef.current?.focus();
      return;
    }

    setFieldError('');
    setSubmitting(true);
    try {
      const response = await assignTicket(ticket.id, Number(selectedAgentId));
      if (response.ok && response.data?.ticket) {
        setFeedback({
          type: 'success',
          message: response.data.message || 'Ticket assignment updated.',
        });
        onAssigned?.(response.data.ticket);
      } else {
        setFeedback({
          type: 'error',
          message: response.data?.message || 'Unable to assign ticket.',
        });
      }
    } catch {
      setFeedback({
        type: 'error',
        message: 'Network error while assigning ticket. Please try again.',
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section
      aria-labelledby={headingId}
      className="animate-fade-in rounded-xl border border-slate-200/90 bg-white p-5 shadow-2xs"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-blue-200 bg-blue-50 text-blue-700">
            <UserCheck className="h-4.5 w-4.5" aria-hidden="true" />
          </div>
          <div>
            <h2 id={headingId} className="text-sm font-semibold text-slate-900">
              {isReassign ? 'Reassign Support Agent' : 'Assign Support Agent'}
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Administrator control (F5). Only accounts with the{' '}
              <code className="rounded bg-slate-100 px-1 py-0.5 text-slate-700">agent</code> role
              can receive tickets.
            </p>
          </div>
        </div>

        <span
          className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
            isReassign
              ? 'border border-emerald-200 bg-emerald-50 text-emerald-700'
              : 'border border-amber-200 bg-amber-50 text-amber-800'
          }`}
        >
          {isReassign ? 'Assigned' : 'Unassigned'}
        </span>
      </div>

      {/* Current Assigned Agent Info */}
      <div className="mt-4 rounded-lg border border-slate-200/80 bg-slate-50/80 px-3.5 py-3">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          Current Owner
        </p>
        {ticket?.assigned_to ? (
          <div className="mt-1.5 flex items-center justify-between gap-2">
            <div>
              <p className="text-sm font-semibold text-slate-900">
                {ticket.assigned_agent_name}
              </p>
              <p className="font-mono text-xs text-slate-500">{ticket.assigned_agent_email}</p>
            </div>
            <span className="rounded-md border border-slate-200 bg-white px-2 py-0.5 font-mono text-[11px] text-slate-600">
              Agent #{ticket.assigned_to}
            </span>
          </div>
        ) : (
          <p className="mt-1 text-xs font-medium text-amber-800">
            No agent is currently assigned to this ticket.
          </p>
        )}
      </div>

      <form onSubmit={handleSubmit} aria-labelledby={headingId} className="mt-4 space-y-3" noValidate>
        <div>
          <label htmlFor={selectId} className="block text-xs font-medium text-slate-700">
            Select Support Agent <span aria-hidden="true" className="text-rose-600">*</span>
          </label>
          <select
            ref={selectRef}
            id={selectId}
            name="assigned_to"
            required
            value={selectedAgentId}
            aria-invalid={fieldError ? 'true' : 'false'}
            aria-describedby={fieldError ? errorId : undefined}
            onChange={(e) => {
              setSelectedAgentId(e.target.value);
              if (e.target.value) setFieldError('');
            }}
            className={`mt-1.5 w-full rounded-lg border bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition-colors ${
              fieldError
                ? 'border-rose-500 bg-rose-50/30 focus:border-rose-600'
                : 'border-slate-200 focus:border-blue-600'
            }`}
          >
            <option value="" disabled>
              Choose an available agent...
            </option>
            {agents.map((agent) => (
              <option key={agent.id} value={String(agent.id)}>
                {agent.name} ({agent.email})
              </option>
            ))}
          </select>
          {fieldError && (
            <p id={errorId} className="mt-1.5 flex items-center gap-1.5 text-xs text-rose-700">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{fieldError}</span>
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={submitting || agents.length === 0}
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <UserPlus className="h-4 w-4" aria-hidden="true" />
          )}
          <span>
            {submitting
              ? 'Saving Assignment...'
              : isReassign
                ? 'Reassign Ticket'
                : 'Assign Ticket'}
          </span>
        </button>
      </form>

      <div aria-live="polite" role="status" className="mt-3">
        {feedback && (
          <div
            className={`flex items-start gap-2 rounded-lg border px-3.5 py-2.5 text-xs ${
              feedback.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                : 'border-rose-200 bg-rose-50 text-rose-900'
            }`}
          >
            {feedback.type === 'success' ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
            ) : (
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
            )}
            <span>{feedback.message}</span>
          </div>
        )}
      </div>
    </section>
  );
}
