import { useState } from 'react';
import { KeyRound, ArrowRight, ShieldAlert, UserCheck } from 'lucide-react';
import { fetchCurrentUser } from '../services/api';

const PRESET_ACCOUNTS = [
  { id: '1', label: 'ID 1 • Admin (Nadia)' },
  { id: '2', label: 'ID 2 • User (Tariq)' },
  { id: '4', label: 'ID 4 • Agent (Arif)' },
  { id: '999', label: 'ID 999 • Invalid (401)' },
];

export default function TempAuthPanel() {
  const [userId, setUserId] = useState('1');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  async function handleVerify(targetId = userId) {
    setLoading(true);
    try {
      const response = await fetchCurrentUser(targetId);
      setResult(response);
    } catch {
      setResult({
        ok: false,
        status: 0,
        data: { message: 'Could not reach backend server.' },
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="animate-fade-in rounded-xl border border-slate-200/90 bg-white p-5 shadow-2xs">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-blue-200 bg-blue-50 text-blue-700">
            <KeyRound className="h-4.5 w-4.5" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Temporary Auth Middleware Check
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Tests <code className="text-slate-700">x-user-id</code> header resolution via{' '}
              <code className="text-slate-700">GET /api/auth/me</code>. Isolated in{' '}
              <code className="text-slate-700">authMiddleware.js</code> until F1/F2 JWT replacement.
            </p>
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {PRESET_ACCOUNTS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            onClick={() => {
              setUserId(preset.id);
              handleVerify(preset.id);
            }}
            className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors duration-150 ${
              userId === preset.id
                ? 'border-slate-900 bg-slate-900 text-white'
                : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
            }`}
          >
            {preset.label}
          </button>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleVerify(userId);
        }}
        className="mt-3 flex flex-col gap-2.5 sm:flex-row"
      >
        <div className="relative flex-1">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 font-mono text-xs text-slate-400">
            x-user-id:
          </span>
          <input
            type="text"
            value={userId}
            onChange={(e) => setUserId(e.target.value)}
            placeholder="Enter user ID (e.g. 1)"
            className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-24 pr-3 font-mono text-xs text-slate-900 outline-none transition-colors focus:border-blue-600"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition-colors duration-150 hover:bg-blue-700 disabled:opacity-60"
        >
          <span>{loading ? 'Verifying...' : 'Verify req.user'}</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </form>

      {result && (
        <div
          className={`mt-4 rounded-lg border p-3.5 text-xs ${
            result.ok
              ? 'border-emerald-200 bg-emerald-50/70 text-emerald-900'
              : 'border-rose-200 bg-rose-50/70 text-rose-900'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-semibold">
              {result.ok ? (
                <UserCheck className="h-4 w-4 text-emerald-700" />
              ) : (
                <ShieldAlert className="h-4 w-4 text-rose-700" />
              )}
              <span>HTTP {result.status || 'ERR'}</span>
            </span>
            {result.data?.user?.role && (
              <span className="rounded bg-white/80 px-2 py-0.5 font-mono text-[11px] font-semibold uppercase text-slate-800 ring-1 ring-emerald-200">
                role: {result.data.user.role}
              </span>
            )}
          </div>
          <pre className="mt-2 overflow-x-auto font-mono text-[11px] leading-relaxed text-slate-800">
            {JSON.stringify(result.data, null, 2)}
          </pre>
        </div>
      )}
    </section>
  );
}
