import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';

import { apiClient } from '../api/client';
import EmptyState from '../components/EmptyState';
import VerdictBadge from '../components/VerdictBadge';
import { useDashboard } from '../context/DashboardContext';
import { formatDateTime } from '../lib/format';
import {
  dedupeEvents,
  getEventAgentKey,
  getEventAnomalyScore,
  getEventFlags,
  getEventRansomwareScore,
  getEventScore,
  getEventTimestamp,
  getEventVerdict,
  isAlertVerdict,
  sortEventsChronological
} from '../lib/telemetry';
import { TelemetryEvent } from '../types';

interface ScorePoint {
  index: number;
  time: string;
  ransomwareScore: number | null;
  anomalyScore: number | null;
}

interface FlagPoint {
  flag: string;
  count: number;
}

function toTimeLabel(timestamp: string | null, index: number): string {
  if (!timestamp) {
    return `#${index + 1}`;
  }
  return new Date(timestamp).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });
}

export default function AgentDetailsPage() {
  const { agentKey = '' } = useParams();
  const { events: liveEvents, findAgent } = useDashboard();
  const [agentEvents, setAgentEvents] = useState<TelemetryEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [alertsOnly, setAlertsOnly] = useState(false);

  const agent = findAgent(agentKey);
  const agentName = agent?.alias?.trim() || agent?.host?.trim() || 'Unnamed Agent';

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      if (!agentKey) {
        setAgentEvents([]);
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);

      try {
        const response = await apiClient.getAgentEvents(agentKey, 200);
        if (cancelled) {
          return;
        }

        const normalized = sortEventsChronological(dedupeEvents(response)).slice(-200);
        setAgentEvents(normalized);
      } catch (loadError) {
        if (!cancelled) {
          const message = loadError instanceof Error ? loadError.message : 'Unable to load agent events';
          setError(message);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void load();

    return () => {
      cancelled = true;
    };
  }, [agentKey]);

  useEffect(() => {
    if (!agentKey) {
      return;
    }

    const relevantLive = liveEvents.filter((event) => getEventAgentKey(event) === agentKey);
    if (relevantLive.length === 0) {
      return;
    }

    setAgentEvents((previous) => {
      const merged = sortEventsChronological(dedupeEvents([...previous, ...relevantLive]));
      return merged.slice(-200);
    });
  }, [liveEvents, agentKey]);

  const scoreSeries = useMemo<ScorePoint[]>(() => {
    return agentEvents
      .map((event, index) => {
        const timestamp = getEventTimestamp(event);
        const ransomwareScore = getEventRansomwareScore(event);
        const anomalyScore = getEventAnomalyScore(event);

        return {
          index,
          time: toTimeLabel(timestamp, index),
          ransomwareScore,
          anomalyScore
        };
      })
      .filter((point) => point.ransomwareScore !== null || point.anomalyScore !== null);
  }, [agentEvents]);

  const flagData = useMemo<FlagPoint[]>(() => {
    const counts = new Map<string, number>();

    for (const event of agentEvents) {
      for (const flag of getEventFlags(event)) {
        counts.set(flag, (counts.get(flag) || 0) + 1);
      }
    }

    return [...counts.entries()]
      .map(([flag, count]) => ({ flag, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);
  }, [agentEvents]);

  const latestFlags = useMemo<string[]>(() => {
    for (let i = agentEvents.length - 1; i >= 0; i -= 1) {
      const flags = getEventFlags(agentEvents[i]);
      if (flags.length > 0) {
        return flags;
      }
    }
    return [];
  }, [agentEvents]);

  const rawEvents = useMemo(() => {
    const descending = [...agentEvents].sort((a, b) => {
      const aTime = getEventTimestamp(a);
      const bTime = getEventTimestamp(b);
      return (bTime ? Date.parse(bTime) : 0) - (aTime ? Date.parse(aTime) : 0);
    });

    if (!alertsOnly) {
      return descending;
    }

    return descending.filter((event) => isAlertVerdict(getEventVerdict(event)));
  }, [agentEvents, alertsOnly]);

  return (
    <div className="space-y-6">
      <section className="card p-5">
        <p className="text-xs uppercase tracking-wide text-aegis-muted">Agent Details</p>
        <h2 className="mt-2 text-2xl font-semibold text-aegis-text">{agentName}</h2>
        <p className="mt-2 text-sm text-aegis-muted">Host: {agent?.host || '-'}</p>
        <p className="mt-1 break-all font-mono text-xs text-aegis-muted">{agentKey}</p>
        <div className="mt-4 flex gap-2">
          <Link to="/" className="btn-subtle">
            Back to Overview
          </Link>
        </div>
      </section>

      <section className="card p-4">
        <h3 className="text-lg font-semibold text-aegis-text">Score Trends</h3>
        <p className="text-sm text-aegis-muted">Ransomware and anomaly score history from recent telemetry.</p>
        <div className="mt-4 h-80 w-full">
          {scoreSeries.length === 0 ? (
            <EmptyState title="No score data" description="Score data appears after classifier telemetry arrives." />
          ) : (
            <ResponsiveContainer>
              <LineChart data={scoreSeries}>
                <CartesianGrid stroke="#1f473e" strokeDasharray="3 3" />
                <XAxis dataKey="time" tick={{ fill: '#87bda5', fontSize: 11 }} minTickGap={24} />
                <YAxis tick={{ fill: '#87bda5', fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    background: '#0b1a16',
                    border: '1px solid #1f473e',
                    borderRadius: '0.5rem'
                  }}
                />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="ransomwareScore"
                  name="Ransomware Score"
                  stroke="#f06d6d"
                  strokeWidth={2}
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="anomalyScore"
                  name="Anomaly Score"
                  stroke="#42c4ff"
                  strokeWidth={2}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="card p-4">
          <h3 className="text-lg font-semibold text-aegis-text">Flag Frequency (Last 200 Events)</h3>
          <div className="mt-4 h-72 w-full">
            {flagData.length === 0 ? (
              <EmptyState title="No flags found" description="No anomaly/classifier flags are present in recent events." />
            ) : (
              <ResponsiveContainer>
                <BarChart data={flagData} layout="vertical" margin={{ left: 12, right: 12 }}>
                  <CartesianGrid stroke="#1f473e" strokeDasharray="3 3" />
                  <XAxis type="number" tick={{ fill: '#87bda5', fontSize: 11 }} />
                  <YAxis
                    dataKey="flag"
                    type="category"
                    width={140}
                    tick={{ fill: '#87bda5', fontSize: 11 }}
                    interval={0}
                  />
                  <Tooltip
                    contentStyle={{
                      background: '#0b1a16',
                      border: '1px solid #1f473e',
                      borderRadius: '0.5rem'
                    }}
                  />
                  <Bar dataKey="count" fill="#3ee090" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="card p-4">
          <h3 className="text-lg font-semibold text-aegis-text">Latest Flags</h3>
          <div className="mt-4 flex flex-wrap gap-2">
            {latestFlags.length === 0 ? (
              <p className="text-sm text-aegis-muted">No recent flags.</p>
            ) : (
              latestFlags.map((flag) => (
                <span
                  key={flag}
                  className="rounded-full border border-aegis-border/70 bg-black/25 px-3 py-1 text-xs text-aegis-text"
                >
                  {flag}
                </span>
              ))
            )}
          </div>
        </div>
      </section>

      <section className="card p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold text-aegis-text">Raw Telemetry</h3>
            <p className="text-sm text-aegis-muted">Pretty-printed payloads from recent events for this agent.</p>
          </div>

          <label className="inline-flex items-center gap-2 rounded-lg border border-aegis-border/60 bg-black/20 px-3 py-2 text-sm text-aegis-text">
            <input
              type="checkbox"
              checked={alertsOnly}
              onChange={(event) => setAlertsOnly(event.target.checked)}
              className="h-4 w-4"
            />
            Show alerts only
          </label>
        </div>

        {loading ? <p className="mt-4 text-sm text-aegis-muted">Loading telemetry...</p> : null}
        {error ? <p className="mt-4 text-sm text-aegis-ransomware">{error}</p> : null}

        <div className="mt-4 space-y-3">
          {!loading && rawEvents.length === 0 ? (
            <EmptyState title="No telemetry available" description="Events will appear here as this agent sends telemetry." />
          ) : null}

          {rawEvents.map((event, index) => {
            const timestamp = getEventTimestamp(event);
            const verdict = getEventVerdict(event);
            const score = getEventScore(event);
            return (
              <details key={`${timestamp || 'unknown'}-${index}`} className="card-soft overflow-hidden">
                <summary className="flex cursor-pointer flex-wrap items-center gap-3 px-4 py-3">
                  <span className="text-sm text-aegis-muted">{formatDateTime(timestamp)}</span>
                  <VerdictBadge verdict={verdict} />
                  <span className="text-sm text-aegis-text">Score: {score !== null ? score.toFixed(2) : '-'}</span>
                </summary>
                <pre className="max-h-96 overflow-auto border-t border-aegis-border/60 bg-black/30 p-4 text-xs text-aegis-text">
                  {JSON.stringify(event, null, 2)}
                </pre>
              </details>
            );
          })}
        </div>
      </section>
    </div>
  );
}
