import { useState } from 'react';
import { ShieldCheck, RefreshCw, ShieldAlert, CheckCircle2, Copy, Check } from 'lucide-react';
import { fetchCurrentUser, getStoredToken } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function JwtSessionPanel() {
  const { user, token, logout } = useAuth();
  const [testToken, setTestToken] = useState(() => token || getStoredToken() || '');
  const [loading, setLoading] = useState(false);
  const [probeResult, setProbeResult] = useState(null);
  const [copied, setCopied] = useState(false);

  async function handleVerifySession(overrideToken) {
    setLoading(true);
    try {
      const candidate = typeof overrideToken === 'string' ? overrideToken : testToken;
      const response = await fetchCurrentUser(candidate.trim() || undefined);
      setProbeResult(response);
    } catch {
      setProbeResult({
        ok: false,
        status: 0,
        data: { message: 'Could not reach backend API.' },
      });
    } finally {
      setLoading(false);
    }
  }

  function handleCopyToken() {
    if (!token) return;
    navigator.clipboard.writeText(token).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    });
  }

  return (
    <section className="animate-fade-in rounded-xl border border-slate-200/90 bg-white p-5 shadow-2xs">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-blue-200 bg-blue-50 text-blue-700">
            <ShieldCheck className="h-4.5 w-4.5" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              JWT Session &amp; Protected Route Inspector
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Active session verified by <code className="text-slate-700">authMiddleware.js</code>{' '}
              using Bearer JWT + <code className="text-slate-700">token_version</code> validation.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              const current = token || '';
              setTestToken(current);
              handleVerifySession(current);
            }}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Verify /api/auth/me</span>
          </button>
          <button
            type="button"
            onClick={logout}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100"
          >
            Sign Out
          </button>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 px-3.5 py-2.5">
          <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
            Authenticated User
          </p>
          <p className="mt-1 truncate text-sm font-semibold text-slate-900">{user?.name}</p>
          <p className="truncate font-mono text-[11px] text-slate-500">{user?.email}</p>
        </div>

        <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 px-3.5 py-2.5">
          <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
            Assigned Role
          </p>
          <p className="mt-1 font-mono text-sm font-semibold uppercase text-blue-700">
            {user?.role}
          </p>
          <p className="font-mono text-[11px] text-slate-500">req.user.id = {user?.id}</p>
        </div>

        <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 px-3.5 py-2.5">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
              Current Bearer JWT
            </p>
            <button
              type="button"
              onClick={handleCopyToken}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-600 hover:text-blue-700"
            >
              {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
          <p className="mt-1 truncate font-mono text-[11px] text-slate-700">{token}</p>
        </div>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleVerifySession(testToken);
        }}
        className="mt-4 flex flex-col gap-2 sm:flex-row"
      >
        <input
          type="text"
          value={testToken}
          onChange={(e) => setTestToken(e.target.value)}
          placeholder="Paste any JWT to test /api/auth/me (e.g. old token after password reset)"
          className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-slate-800 outline-none transition-colors focus:border-blue-600"
        />
        <button
          type="submit"
          disabled={loading}
          className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-60"
        >
          Probe Token
        </button>
      </form>

      {probeResult && (
        <div
          className={`mt-3 rounded-lg border p-3.5 text-xs ${
            probeResult.ok
              ? 'border-emerald-200 bg-emerald-50/70 text-emerald-900'
              : 'border-rose-200 bg-rose-50/70 text-rose-900'
          }`}
        >
          <div className="flex items-center gap-1.5 font-semibold">
            {probeResult.ok ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-700" />
            ) : (
              <ShieldAlert className="h-4 w-4 text-rose-700" />
            )}
            <span>HTTP {probeResult.status || 'ERR'}</span>
          </div>
          <pre className="mt-2 overflow-x-auto font-mono text-[11px] leading-relaxed text-slate-800">
            {JSON.stringify(probeResult.data, null, 2)}
          </pre>
        </div>
      )}
    </section>
  );
}
