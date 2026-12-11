import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Ticket,
  UserCheck,
  ShieldCheck,
  Database,
  Menu,
  X,
  LifeBuoy,
  LogOut,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { fetchHealthStatus } from '../services/api';

const NAV_ITEMS = [
  { id: 'overview', label: 'Workspace Overview', icon: LayoutDashboard, to: '/', enabled: true },
  { id: 'auth', label: 'Auth & Security', icon: ShieldCheck, tag: 'F1 / F2', enabled: false },
  { id: 'tickets', label: 'Tickets Queue', icon: Ticket, tag: 'F3 / F4', enabled: false },
  {
    id: 'assignments',
    label: 'Assignment & Audit',
    icon: UserCheck,
    tag: 'F5 / F6',
    to: '/operations',
    enabled: true,
  },
];

export default function LayoutShell({ children, healthData: externalHealthData }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [localHealthData, setLocalHealthData] = useState(null);
  const { user, logout } = useAuth();
  const location = useLocation();

  useEffect(() => {
    if (externalHealthData !== undefined) return;
    let active = true;
    fetchHealthStatus()
      .then((res) => {
        if (active) setLocalHealthData(res);
      })
      .catch(() => {
        if (active) {
          setLocalHealthData({
            ok: false,
            status: 0,
            data: { database: 'disconnected' },
          });
        }
      });
    return () => {
      active = false;
    };
  }, [externalHealthData]);

  const healthData = externalHealthData !== undefined ? externalHealthData : localHealthData;
  const isHealthy = healthData?.ok && healthData?.data?.database === 'connected';

  function isNavActive(item) {
    if (!item.to) return false;
    if (item.to === '/') return location.pathname === '/';
    return (
      location.pathname.startsWith(item.to) || location.pathname.startsWith('/tickets')
    );
  }

  const SidebarContent = () => (
    <div className="flex h-full flex-col justify-between bg-white border-r border-slate-200/90">
      <div>
        <div className="flex h-16 items-center gap-3 border-b border-slate-200/80 px-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-white">
            <LifeBuoy className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-semibold tracking-tight text-slate-900">DeskFlow</p>
            <p className="text-[11px] font-medium text-slate-500">SE331 Helpdesk Core</p>
          </div>
        </div>

        <div className="px-3 py-5">
          <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Navigation
          </p>
          <nav className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isNavActive(item);

              if (!item.enabled) {
                return (
                  <span
                    key={item.id}
                    aria-disabled="true"
                    className="flex w-full cursor-not-allowed items-center justify-between rounded-lg px-3 py-2 text-left text-sm font-medium text-slate-400 opacity-75"
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{item.label}</span>
                    </span>
                    {item.tag && (
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-medium text-slate-500">
                        {item.tag}
                      </span>
                    )}
                  </span>
                );
              }

              return (
                <Link
                  key={item.id}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  aria-current={active ? 'page' : undefined}
                  className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors duration-150 ${
                    active
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </span>
                  {item.tag && (
                    <span
                      className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-medium ${
                        active ? 'bg-slate-800 text-slate-200' : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {item.tag}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>
      </div>

      <div className="border-t border-slate-200/80 p-4">
        <div className="rounded-lg border border-slate-200 bg-slate-50/80 p-3">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-700">
            <Database className="h-3.5 w-3.5 text-slate-500" />
            <span>MySQL Pool</span>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Schema: <code className="text-slate-700">helpdesk_db</code>
          </p>
          <div className="mt-2 flex items-center gap-1.5 text-xs">
            <span
              className={`h-2 w-2 rounded-full ${
                healthData === null
                  ? 'bg-slate-300'
                  : isHealthy
                    ? 'bg-emerald-500'
                    : 'bg-amber-500'
              }`}
            />
            <span className="font-medium text-slate-700">
              {healthData === null
                ? 'Checking...'
                : isHealthy
                  ? 'Connected'
                  : 'Waiting for MySQL'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block lg:w-64 lg:shrink-0">
        <div className="sticky top-0 h-screen">
          <SidebarContent />
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/30 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-50 w-64 max-w-[80vw]">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-4 rounded-md p-1.5 text-slate-500 hover:bg-slate-100"
              aria-label="Close navigation"
            >
              <X className="h-4 w-4" />
            </button>
            <SidebarContent />
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200/90 bg-white/95 px-4 backdrop-blur-xs sm:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div>
              <h1 className="text-base font-semibold tracking-tight text-slate-900">
                Helpdesk Ticketing System
              </h1>
              <p className="hidden text-xs text-slate-500 sm:block">
                Shared Project Foundation • React + Express + MySQL
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-xs font-semibold text-slate-900">{user?.name}</p>
              <p className="font-mono text-[11px] uppercase text-slate-500">{user?.role}</p>
            </div>
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-8 sm:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
