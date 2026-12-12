import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  AlertCircle,
  CheckCircle2,
  Send,
  Info,
} from 'lucide-react';
import LayoutShell from '../components/LayoutShell';
import {
  TICKET_CATEGORIES,
  TICKET_PRIORITIES,
} from '../components/TicketBadges';
import { useAuth } from '../context/AuthContext';
import { createTicket } from '../services/api';

const PRIORITY_HINTS = {
  Low: 'Minor inconvenience, non-urgent request',
  Medium: 'Standard issue affecting normal workflow',
  High: 'Major disruption needing prompt attention',
  Urgent: 'Critical outage blocking classes, labs, or access',
};

export default function CreateTicketPage() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(TICKET_CATEGORIES[0]);
  const [priority, setPriority] = useState('Medium');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [createdTicket, setCreatedTicket] = useState(null);

  function validateForm() {
    const trimmedTitle = title.trim();
    const trimmedDesc = description.trim();
    const trimmedCat = category.trim();

    if (trimmedTitle.length < 3 || trimmedTitle.length > 200) {
      return 'Ticket title must be between 3 and 200 characters.';
    }
    if (trimmedCat.length < 2 || trimmedCat.length > 80) {
      return 'Please select a valid category.';
    }
    if (trimmedDesc.length < 5 || trimmedDesc.length > 5000) {
      return 'Description must be between 5 and 5000 characters.';
    }
    return null;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setCreatedTicket(null);

    const validationError = validateForm();
    if (validationError) {
      setError(validationError);
      return;
    }

    setSubmitting(true);
    try {
      const response = await createTicket({
        title: title.trim(),
        category: category.trim(),
        priority,
        description: description.trim(),
      });

      if (response.ok && response.data?.ticket) {
        const ticket = response.data.ticket;
        if (user?.role === 'agent') {
          setCreatedTicket(ticket);
          setTitle('');
          setDescription('');
          setPriority('Medium');
          return;
        }

        navigate(`/tickets/${ticket.id}`, {
          replace: true,
          state: {
            createdMessage: `Ticket ${ticket.code} was created and placed in the Open queue.`,
          },
        });
        return;
      }

      setError(response.data?.message || 'Could not create ticket. Please try again.');
    } catch {
      setError('Cannot reach the backend server. Ensure the API and MySQL are running.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <LayoutShell>
      <div className="mx-auto max-w-3xl space-y-6 animate-fade-in">
        <div>
          <Link
            to="/tickets"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Tickets</span>
          </Link>
          <h2 className="mt-2 text-xl font-semibold tracking-tight text-slate-900">
            Create Support Ticket
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Submit an IT or facility support request. A unique sequential ticket code will be
            generated automatically.
          </p>
        </div>

        {createdTicket && (
          <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs leading-relaxed text-emerald-900">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
            <div className="space-y-1">
              <p className="font-semibold">
                Ticket <span className="font-mono">{createdTicket.code}</span> created
              </p>
              <p>
                Your request &ldquo;{createdTicket.title}&rdquo; has been saved with status{' '}
                <span className="font-semibold">Open</span>. Because agent views only list assigned
                tickets, it will appear in your queue once an administrator assigns it.
              </p>
              <div className="pt-1">
                <Link
                  to="/tickets"
                  className="font-semibold text-emerald-800 underline hover:text-emerald-950"
                >
                  Return to Assigned Tickets
                </Link>
              </div>
            </div>
          </div>
        )}

        <section className="rounded-xl border border-slate-200/90 bg-white p-6 shadow-2xs">
          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            {error && (
              <div className="flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="ticket-title" className="block text-xs font-medium text-slate-700">
                  Issue Title
                </label>
                <span className="font-mono text-[11px] text-slate-400">
                  {title.trim().length}/200
                </span>
              </div>
              <input
                id="ticket-title"
                type="text"
                maxLength={200}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Campus Wi-Fi disconnects in Building B"
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-colors focus:border-blue-600"
              />
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="ticket-category"
                  className="block text-xs font-medium text-slate-700"
                >
                  Category
                </label>
                <select
                  id="ticket-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-colors focus:border-blue-600"
                >
                  {TICKET_CATEGORIES.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="ticket-priority"
                  className="block text-xs font-medium text-slate-700"
                >
                  Priority
                </label>
                <select
                  id="ticket-priority"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-colors focus:border-blue-600"
                >
                  {TICKET_PRIORITIES.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-[11px] text-slate-500">{PRIORITY_HINTS[priority]}</p>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="ticket-description"
                  className="block text-xs font-medium text-slate-700"
                >
                  Detailed Description
                </label>
                <span className="font-mono text-[11px] text-slate-400">
                  {description.trim().length}/5000
                </span>
              </div>
              <textarea
                id="ticket-description"
                rows={5}
                maxLength={5000}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe where the issue happens, steps to reproduce, room/lab number, or error messages..."
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-colors focus:border-blue-600"
              />
            </div>

            <div className="flex items-start gap-2.5 rounded-lg border border-slate-200/80 bg-slate-50/80 px-3.5 py-3 text-xs text-slate-600">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
              <p>
                New tickets start with status <strong className="text-slate-800">Open</strong> and
                remain unassigned until an administrator routes them to a support agent.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-100 pt-4">
              <Link
                to="/tickets"
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </Link>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-60"
              >
                <Send className="h-3.5 w-3.5" />
                <span>{submitting ? 'Submitting Ticket...' : 'Submit Ticket'}</span>
              </button>
            </div>
          </form>
        </section>
      </div>
    </LayoutShell>
  );
}
