import { useMemo } from 'react';

import { formatDateTime } from '../lib/format';
import {
  getEventFlags,
  getEventScore,
  getEventTimestamp,
  getEventVerdict,
  isAlertVerdict
} from '../lib/telemetry';
import { TelemetryEvent } from '../types';
import EmptyState from './EmptyState';
import VerdictBadge from './VerdictBadge';

interface AlertFeedProps {
  events: TelemetryEvent[];
  resolveAgentLabel: (agentKey: string | null) => string;
}

interface AlertItem {
  id: string;
  timestamp: string | null;
  verdict: string;
  score: number | null;
  flags: string[];
  agentLabel: string;
}

export default function AlertFeed({ events, resolveAgentLabel }: AlertFeedProps) {
  const alerts = useMemo<AlertItem[]>(() => {
    const list: AlertItem[] = [];

    for (const event of events) {
      const verdict = getEventVerdict(event);
      if (!isAlertVerdict(verdict)) {
        continue;
      }

      const alertVerdict = verdict as 'SUSPICIOUS' | 'RANSOMWARE';
      const timestamp = getEventTimestamp(event);
      const agentKey = typeof event.agentKey === 'string' ? event.agentKey : null;
      const alertId = `${agentKey || 'unknown'}|${timestamp || 'no-time'}|${list.length}`;
      list.push({
        id: alertId,
        timestamp,
        verdict: alertVerdict,
        score: getEventScore(event),
        flags: getEventFlags(event),
        agentLabel: resolveAgentLabel(agentKey)
      });
    }

    return list
      .sort((a, b) => (b.timestamp ? Date.parse(b.timestamp) : 0) - (a.timestamp ? Date.parse(a.timestamp) : 0))
      .slice(0, 25);
  }, [events, resolveAgentLabel]);

  return (
    <section className="card overflow-hidden">
      <div className="border-b border-aegis-border/60 px-4 py-3">
        <h2 className="text-lg font-semibold text-aegis-text">Alert Feed</h2>
        <p className="text-sm text-aegis-muted">Latest suspicious/ransomware telemetry</p>
      </div>

      <div className="max-h-[640px] space-y-3 overflow-auto p-4">
        {alerts.length === 0 ? (
          <EmptyState title="No active alerts" description="Suspicious or ransomware events will appear here." />
        ) : (
          alerts.map((alert) => (
            <article key={alert.id} className="card-soft p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-medium text-aegis-text">{alert.agentLabel}</p>
                <VerdictBadge verdict={alert.verdict} />
              </div>
              <p className="mt-2 text-xs text-aegis-muted">{formatDateTime(alert.timestamp)}</p>
              <p className="mt-2 text-sm text-aegis-text">Score: {alert.score !== null ? alert.score.toFixed(2) : '-'}</p>
              {alert.flags.length > 0 ? (
                <p className="mt-2 text-xs text-aegis-muted">Flags: {alert.flags.slice(0, 6).join(', ')}</p>
              ) : null}
            </article>
          ))
        )}
      </div>
    </section>
  );
}
