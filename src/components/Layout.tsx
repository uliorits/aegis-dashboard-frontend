import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';

import { useDashboard } from '../context/DashboardContext';
import SettingsPanel from './SettingsPanel';

function navClassName(active: boolean): string {
  if (active) {
    return 'rounded-lg border border-aegis-glow/55 bg-aegis-glow/10 px-3 py-2 text-sm font-medium text-aegis-text';
  }
  return 'rounded-lg border border-transparent px-3 py-2 text-sm font-medium text-aegis-muted transition hover:border-aegis-border hover:text-aegis-text';
}

export default function Layout() {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const { adminToken, loadError, refreshAll, setAdminToken, sseConnected, sseMessage } = useDashboard();

  return (
    <div className="min-h-screen text-aegis-text">
      <header className="sticky top-0 z-20 border-b border-aegis-border/60 bg-aegis-bg/85 backdrop-blur">
        <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <div>
            <h1 className="text-xl font-bold tracking-tight">Aegis EDR Dashboard</h1>
            <p className="text-xs text-aegis-muted">Realtime telemetry, agent state, and S3 recovery actions</p>
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`rounded-full border px-2 py-1 text-xs font-medium ${
                sseConnected
                  ? 'border-aegis-safe/45 bg-aegis-safe/15 text-aegis-safe'
                  : 'border-aegis-suspicious/45 bg-aegis-suspicious/12 text-aegis-suspicious'
              }`}
            >
              {sseConnected ? 'Realtime: Connected' : 'Realtime: Reconnecting'}
            </span>
            <button type="button" className="btn-subtle" onClick={() => void refreshAll()}>
              Refresh
            </button>
            <button type="button" className="btn-primary" onClick={() => setSettingsOpen(true)}>
              Settings
            </button>
          </div>
        </div>

        <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-3 px-4 pb-4 sm:px-6">
          <nav className="flex gap-2">
            <NavLink to="/" className={({ isActive }) => navClassName(isActive)}>
              Overview
            </NavLink>
            <NavLink to="/jobs" className={({ isActive }) => navClassName(isActive)}>
              Jobs
            </NavLink>
          </nav>

          <span className="text-xs text-aegis-muted">
            Admin token: {adminToken ? 'configured' : 'not set'}
          </span>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6">
        {loadError ? (
          <div className="mb-4 rounded-lg border border-aegis-ransomware/40 bg-aegis-ransomware/10 px-4 py-3 text-sm text-aegis-ransomware">
            {loadError}
          </div>
        ) : null}

        {sseMessage ? (
          <div className="mb-4 rounded-lg border border-aegis-suspicious/40 bg-aegis-suspicious/10 px-4 py-3 text-sm text-aegis-suspicious">
            {sseMessage}
          </div>
        ) : null}

        <Outlet />
      </main>

      <SettingsPanel
        open={settingsOpen}
        adminToken={adminToken}
        onClose={() => setSettingsOpen(false)}
        onSave={setAdminToken}
      />
    </div>
  );
}
