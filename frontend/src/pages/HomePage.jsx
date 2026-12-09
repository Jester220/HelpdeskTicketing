import { useCallback, useEffect, useState } from 'react';
import LayoutShell from '../components/LayoutShell';
import HealthStatusCard from '../components/HealthStatusCard';
import TempAuthPanel from '../components/TempAuthPanel';
import ArchitectureGrid from '../components/ArchitectureGrid';
import { fetchHealthStatus } from '../services/api';

export default function HomePage() {
  const [healthData, setHealthData] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadHealth = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetchHealthStatus();
      setHealthData(response);
    } catch {
      setHealthData({
        ok: false,
        status: 0,
        data: { database: 'disconnected', error: 'API server unreachable' },
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHealth();
  }, [loadHealth]);

  return (
    <LayoutShell healthData={healthData}>
      <div className="space-y-6">
        <div className="flex flex-col gap-1">
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">
            Workspace Foundation
          </h2>
          <p className="text-sm text-slate-600">
            Verify Express API connectivity, MySQL database health, and temporary{' '}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs text-slate-800">
              x-user-id
            </code>{' '}
            authentication before building F1–F6 modules.
          </p>
        </div>

        <HealthStatusCard
          healthData={healthData}
          loading={loading}
          onRefresh={loadHealth}
        />

        <TempAuthPanel />

        <ArchitectureGrid />
      </div>
    </LayoutShell>
  );
}
