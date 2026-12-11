import { useEffect, useId, useRef, useState } from 'react';
import {
  GitCommitHorizontal,
  CheckCircle2,
  AlertCircle,
  Lock,
  Loader2,
  FileText,
} from 'lucide-react';
import { updateTicketStatus } from '../services/api';
import { WorkflowStepper } from './TicketBadges';

const TRANSITION_HINTS = {
  'In Progress': 'Mark active investigation or repair underway.',
  Resolved: 'Requires a resolution summary explaining the fix.',
  Closed: 'Finalize and archive after resolution is verified.',
};

export default function TicketWorkflowPanel({ ticket, currentUser, onUpdated }) {
  const headingId = useId();
  const noteId = useId();
  const noteHelpId = useId();
  const noteErrorId = useId();
  const noteRef = useRef(null);

  const isAssignedAgent =
    currentUser?.role === 'agent' &&
    ticket?.assigned_to !== null &&
    Number(ticket.assigned_to) === Number(currentUser.id);

  const allowedTransitions = Array.isArray(ticket?.allowed_transitions)
    ? ticket.allowed_transitions
    : [];

  const [selectedStatus, setSelectedStatus] = useState(allowedTransitions[0] || '');
  const [resolutionNote, setResolutionNote] = useState('');
  const [noteError, setNoteError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    setSelectedStatus(allowedTransitions[0] || '');
    setResolutionNote('');
    setNoteError('');
  }, [ticket?.id, ticket?.status]);

  const requiresNote = selectedStatus === 'Resolved';

  async function handleSubmit(e) {
    e.preventDefault();
    setFeedback(null);

    if (!selectedStatus) {
      setFeedback({ type: 'error', message: 'Select a target status to update this ticket.' });
      return;
    }

    if (requiresNote && !resolutionNote.trim()) {
      setNoteError('A resolution note is required when marking a ticket as Resolved.');
      noteRef.current?.focus();
      return;
    }

    setNoteError('');
    setSubmitting(true);
    try {
      const payload = {
        status: selectedStatus,
        ...(requiresNote ? { resolution_note: resolutionNote.trim() } : {}),
      };
      const response = await updateTicketStatus(ticket.id, payload);
      if (response.ok && response.data?.ticket) {
        setFeedback({
          type: 'success',
          message: response.data.message || 'Status updated and recorded in audit log.',
        });
        setResolutionNote('');
        onUpdated?.(response.data.ticket, response.data.logs);
      } else {
        setFeedback({
          type: 'error',
          message: response.data?.message || 'Unable to update ticket status.',
        });
      }
    } catch {
      setFeedback({
        type: 'error',
        message: 'Network error while updating status. Please try again.',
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
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700">
            <GitCommitHorizontal className="h-4.5 w-4.5" aria-hidden="true" />
          </div>
          <div>
            <h2 id={headingId} className="text-sm font-semibold text-slate-900">
              Status Workflow Controls
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Transactional status progression (F6) with mandatory{' '}
              <code className="rounded bg-slate-100 px-1 py-0.5 text-slate-700">ticket_logs</code>{' '}
              audit entries.
            </p>
          </div>
        </div>
      </div>

      <div className="mt-4">
        <WorkflowStepper currentStatus={ticket.status} />
      </div>

      {ticket.resolution_note && (
        <div className="mt-4 rounded-lg border border-emerald-200/90 bg-emerald-50/60 p-3.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-900">
            <FileText className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
            <span>Recorded Resolution Note</span>
          </div>
          <p className="mt-1.5 whitespace-pre-wrap text-xs leading-relaxed text-emerald-950">
            {ticket.resolution_note}
          </p>
        </div>
      )}

      {!isAssignedAgent ? (
        <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50/80 px-3.5 py-3 text-xs text-slate-600">
          <Lock className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
          <div>
            <p className="font-semibold text-slate-800">Read-Only Workflow State</p>
            <p className="mt-0.5 leading-relaxed">
              {currentUser?.role === 'admin'
                ? 'Administrators manage agent assignment only. Status transitions are restricted to the assigned agent.'
                : currentUser?.role === 'user'
                  ? 'Standard users cannot modify ticket status.'
                  : 'Only the agent assigned to this ticket can update its workflow status.'}
            </p>
          </div>
        </div>
      ) : allowedTransitions.length === 0 ? (
        <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50/80 px-3.5 py-3 text-xs text-slate-600">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
          <div>
            <p className="font-semibold text-slate-800">Workflow Completed</p>
            <p className="mt-0.5">
              This ticket is <span className="font-semibold">Closed</span>. No further status
              transitions are permitted.
            </p>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} aria-labelledby={headingId} className="mt-4 space-y-4" noValidate>
          <fieldset className="space-y-2">
            <legend className="text-xs font-medium text-slate-700">
              Next Workflow Transition
            </legend>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {allowedTransitions.map((statusOption) => {
                const checked = selectedStatus === statusOption;
                return (
                  <label
                    key={statusOption}
                    className={`flex cursor-pointer items-start gap-2.5 rounded-lg border p-3 transition-colors duration-150 ${
                      checked
                        ? 'border-blue-600 bg-blue-50/60'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <input
                      type="radio"
                      name="status"
                      value={statusOption}
                      checked={checked}
                      onChange={() => {
                        setSelectedStatus(statusOption);
                        setNoteError('');
                      }}
                      className="mt-0.5 h-4 w-4 accent-blue-600"
                    />
                    <div className="min-w-0">
                      <span className="block text-xs font-semibold text-slate-900">
                        Move to {statusOption}
                      </span>
                      <span className="mt-0.5 block text-[11px] leading-snug text-slate-500">
                        {TRANSITION_HINTS[statusOption]}
                      </span>
                    </div>
                  </label>
                );
              })}
            </div>
          </fieldset>

          {requiresNote && (
            <div>
              <label htmlFor={noteId} className="block text-xs font-medium text-slate-700">
                Resolution Note <span aria-hidden="true" className="text-rose-600">*</span>
              </label>
              <textarea
                ref={noteRef}
                id={noteId}
                name="resolution_note"
                rows={4}
                required
                maxLength={5000}
                value={resolutionNote}
                aria-invalid={noteError ? 'true' : 'false'}
                aria-describedby={noteError ? `${noteErrorId} ${noteHelpId}` : noteHelpId}
                onChange={(e) => {
                  setResolutionNote(e.target.value);
                  if (e.target.value.trim()) setNoteError('');
                }}
                placeholder="Describe root cause, remediation steps taken, and verification outcome..."
                className={`mt-1.5 w-full rounded-lg border bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition-colors ${
                  noteError
                    ? 'border-rose-500 bg-rose-50/30 focus:border-rose-600'
                    : 'border-slate-200 focus:border-blue-600'
                }`}
              />
              <div className="mt-1 flex items-center justify-between gap-2">
                <p id={noteHelpId} className="text-[11px] text-slate-500">
                  Saved permanently to the ticket record when transitioning to Resolved.
                </p>
                <span className="font-mono text-[11px] text-slate-400">
                  {resolutionNote.trim().length}/5000
                </span>
              </div>
              {noteError && (
                <p id={noteErrorId} className="mt-1.5 flex items-center gap-1.5 text-xs text-rose-700">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{noteError}</span>
                </p>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            <span>{submitting ? 'Updating Workflow...' : `Update Status to ${selectedStatus}`}</span>
          </button>
        </form>
      )}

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
