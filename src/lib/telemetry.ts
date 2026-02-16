import { Agent, TelemetryEvent, Verdict } from '../types';

const KNOWN_VERDICTS: Verdict[] = ['SAFE', 'SUSPICIOUS', 'RANSOMWARE'];

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return null;
  }
  return value as Record<string, unknown>;
}

function asString(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function asNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === 'string') {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }

  return null;
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map((item) => asString(item))
    .filter((item): item is string => Boolean(item));
}

export function getEventAgentKey(event: TelemetryEvent): string | null {
  return asString(event.agentKey) ?? asString(event.agentId);
}

export function getEventTimestamp(event: TelemetryEvent): string | null {
  const candidates = [event.serverReceivedAt, event.timestamp, event.time, event.createdAt];

  for (const candidate of candidates) {
    const value = asString(candidate);
    if (!value) {
      continue;
    }

    const date = new Date(value);
    if (!Number.isNaN(date.getTime())) {
      return date.toISOString();
    }
  }

  return null;
}

export function getEventVerdict(event: TelemetryEvent): Verdict | null {
  const classifier = asRecord(event.classifier);
  const candidates = [event.lastVerdict, event.verdict, classifier?.verdict];

  for (const candidate of candidates) {
    const value = asString(candidate);
    if (!value) {
      continue;
    }

    const normalized = value.toUpperCase() as Verdict;
    if (KNOWN_VERDICTS.includes(normalized)) {
      return normalized;
    }
  }

  return null;
}

export function getEventScore(event: TelemetryEvent): number | null {
  const classifier = asRecord(event.classifier);
  const candidates = [
    event.lastScore,
    event.score,
    event.ransomwareScore,
    classifier?.score,
    classifier?.ransomwareScore
  ];

  for (const candidate of candidates) {
    const value = asNumber(candidate);
    if (value !== null) {
      return value;
    }
  }

  return null;
}

export function getEventRansomwareScore(event: TelemetryEvent): number | null {
  const classifier = asRecord(event.classifier);
  const candidates = [event.ransomwareScore, classifier?.ransomwareScore, classifier?.score, event.score];

  for (const candidate of candidates) {
    const value = asNumber(candidate);
    if (value !== null) {
      return value;
    }
  }

  return null;
}

export function getEventAnomalyScore(event: TelemetryEvent): number | null {
  const anomaly = asRecord(event.anomaly);
  return asNumber(anomaly?.score);
}

export function getEventFlags(event: TelemetryEvent): string[] {
  const anomaly = asRecord(event.anomaly);
  const classifier = asRecord(event.classifier);

  const candidates = [event.lastFlags, event.flags, anomaly?.flags, classifier?.flags];

  for (const candidate of candidates) {
    const values = asStringArray(candidate);
    if (values.length > 0) {
      return values;
    }
  }

  return [];
}

export function isAlertVerdict(verdict: Verdict | null): boolean {
  return verdict === 'SUSPICIOUS' || verdict === 'RANSOMWARE';
}

export function mergeAgentFromTelemetry(existing: Agent | undefined, event: TelemetryEvent): Agent | null {
  const agentKey = getEventAgentKey(event);
  if (!agentKey) {
    return null;
  }

  const host = asString(event.host);
  const agentId = asString(event.agentId);
  const lastSeen = getEventTimestamp(event) ?? new Date().toISOString();
  const lastVerdict = getEventVerdict(event);
  const lastScore = getEventScore(event);
  const lastFlags = getEventFlags(event);

  return {
    agentKey,
    agentId: existing?.agentId ?? agentId ?? null,
    host: host ?? existing?.host ?? null,
    alias: existing?.alias ?? null,
    lastSeen,
    status: 'Online',
    lastVerdict: lastVerdict ?? existing?.lastVerdict ?? null,
    lastScore: lastScore ?? existing?.lastScore ?? null,
    lastFlags: lastFlags.length > 0 ? lastFlags : existing?.lastFlags ?? []
  };
}

export function sortEventsChronological(events: TelemetryEvent[]): TelemetryEvent[] {
  return [...events].sort((a, b) => {
    const aTs = getEventTimestamp(a);
    const bTs = getEventTimestamp(b);
    return (aTs ? Date.parse(aTs) : 0) - (bTs ? Date.parse(bTs) : 0);
  });
}

export function dedupeEvents(events: TelemetryEvent[]): TelemetryEvent[] {
  const unique = new Map<string, TelemetryEvent>();

  for (const event of events) {
    const key = buildEventKey(event);
    if (!unique.has(key)) {
      unique.set(key, event);
    }
  }

  return [...unique.values()];
}

function buildEventKey(event: TelemetryEvent): string {
  const agentKey = getEventAgentKey(event) ?? 'unknown-agent';
  const timestamp = getEventTimestamp(event) ?? 'unknown-time';
  const verdict = getEventVerdict(event) ?? 'NONE';
  const score = getEventScore(event);
  const flags = getEventFlags(event).join(',');

  return `${agentKey}|${timestamp}|${verdict}|${score ?? 'na'}|${flags}`;
}
