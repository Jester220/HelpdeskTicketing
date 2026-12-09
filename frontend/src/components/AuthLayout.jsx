import { LifeBuoy, ShieldCheck, KeyRound, Lock } from 'lucide-react';

export default function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="min-h-screen bg-slate-50 lg:grid lg:grid-cols-12">
      {/* Left Operational Panel */}
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-slate-950 p-10 text-slate-100 lg:col-span-5 lg:flex">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              'linear-gradient(to right, #94a3b8 1px, transparent 1px), linear-gradient(to bottom, #94a3b8 1px, transparent 1px)',
            backgroundSize: '36px 36px',
          }}
        />

        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-800 bg-slate-900 text-blue-400">
            <LifeBuoy className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-semibold tracking-tight text-white">DeskFlow</p>
            <p className="text-xs text-slate-400">SE331 Helpdesk Operations</p>
          </div>
        </div>

        <div className="relative z-10 max-w-md space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-slate-800 bg-slate-900/90 px-3 py-1 text-xs font-medium text-slate-300">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            <span>Authenticated Support Workspace</span>
          </div>

          <div className="space-y-2.5">
            <h2 className="text-2xl font-semibold tracking-tight text-white">
              Structured incident tracking for campus IT &amp; engineering teams.
            </h2>
            <p className="text-sm leading-relaxed text-slate-400">
              Role-isolated access for users, support agents, and administrators backed by JWT
              session verification and single-use password recovery.
            </p>
          </div>

          <div className="space-y-3 border-t border-slate-800/90 pt-6">
            <div className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-blue-400" />
              <p className="text-xs leading-relaxed text-slate-300">
                <span className="font-semibold text-white">Default User Isolation:</span> Public
                registrations always provision standard <code className="text-blue-300">user</code>{' '}
                accounts.
              </p>
            </div>
            <div className="flex items-start gap-3">
              <KeyRound className="mt-0.5 h-4 w-4 shrink-0 text-blue-400" />
              <p className="text-xs leading-relaxed text-slate-300">
                <span className="font-semibold text-white">15-Minute Recovery:</span> Reset tokens
                are SHA-256 hashed, single-use, and expire automatically.
              </p>
            </div>
            <div className="flex items-start gap-3">
              <Lock className="mt-0.5 h-4 w-4 shrink-0 text-blue-400" />
              <p className="text-xs leading-relaxed text-slate-300">
                <span className="font-semibold text-white">Session Revocation:</span> Password
                resets increment <code className="text-blue-300">token_version</code> to invalidate
                prior JWTs.
              </p>
            </div>
          </div>
        </div>

        <p className="relative z-10 font-mono text-[11px] text-slate-500">
          DeskFlow Core • Auth Module F1/F2
        </p>
      </aside>

      {/* Right Auth Surface */}
      <main className="flex min-h-screen flex-col items-center justify-center px-4 py-10 sm:px-8 lg:col-span-7">
        <div className="w-full max-w-md animate-fade-in">
          <div className="mb-6 flex items-center gap-2.5 lg:hidden">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-white">
              <LifeBuoy className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900">DeskFlow</p>
              <p className="text-[11px] text-slate-500">Helpdesk Ticketing System</p>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs sm:p-8">
            <div className="mb-6">
              <h1 className="text-xl font-semibold tracking-tight text-slate-900">{title}</h1>
              <p className="mt-1.5 text-sm text-slate-500">{subtitle}</p>
            </div>

            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
