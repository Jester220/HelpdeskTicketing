import { Activity, RefreshCw, CheckCircle2, AlertTriangle, ServerCrash } from 'lucide-react';

export default function HealthStatusCard({ healthData, loading, onRefresh }) {
  const payload = healthData?.data;
  const apiReachable = Boolean(healthData && healthData.status !== 0);
  const dbConnected = healthData?.ok && payload?.database === 'connected';

  return (
    <section className="animate-fade-in rounded-xl border border-slate-200/90 bg-white p-5 shadow-2xs">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div
            className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${
              loading && !healthData
                ? 'border-slate-200 bg-slate-50 text-slate-500'
                : dbConnected
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  : apiReachable
                    ? 'border-amber-200 bg-amber-50 text-amber-700'
                    : 'border-rose-200 bg-rose-50 text-rose-700'
            }`}
          >
            {dbConnected ? (
              <CheckCircle2 className="h-4.5 w-4.5" />
            ) : apiReachable ? (
              <AlertTriangle className="h-4.5 w-4.5" />
            ) : (
              <ServerCrash className="h-4.5 w-4.5" />
            )}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-semibold text-slate-900">
                System Health &amp; Connectivity
              </h2>
              <span
                className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium ${
                  dbConnected
                    ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                    : apiReachable
                      ? 'bg-amber-50 text-amber-700 ring-1 ring-amber-200'
                      : 'bg-rose-50 text-rose-700 ring-1 ring-rose-200'
                }`}
              >
                {loading && !healthData
                  ? 'Checking'
                  : dbConnected
                    ? 'Operational'
                    : apiReachable
                      ? 'DB Disconnected'
                      : 'API Offline'}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Live probe against <code className="text-slate-700">GET /api/health</code> verifying
              Express runtime and MySQL connection pool.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors duration-150 hover:bg-slate-50 disabled:opacity-60"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>{loading ? 'Checking...' : 'Check Health'}</span>
        </button>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 px-3.5 py-2.5">
          <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
            Express API
          </p>
          <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-slate-900">
            <Activity className="h-3.5 w-3.5 text-slate-400" />
            <span>{apiReachable ? 'Online (Port 5000)' : 'Unreachable'}</span>
          </p>
        </div>

        <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 px-3.5 py-2.5">
          <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
            MySQL Database
          </p>
          <p className="mt-1 text-sm font-semibold text-slate-900">
            {payload?.database === 'connected'
              ? `Connected (${payload.latencyMs ?? 0} ms)`
              : payload?.error || 'Not Connected'}
          </p>
        </div>

        <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 px-3.5 py-2.5">
          <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
            Last Checked
          </p>
          <p className="mt-1 font-mono text-xs font-medium text-slate-700">
            {payload?.timestamp
              ? new Date(payload.timestamp).toLocaleTimeString()
              : 'Waiting for response'}
          </p>
        </div>
      </div>
    </section>
  );
}
