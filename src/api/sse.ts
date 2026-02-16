import { API_BASE } from './client';
import { Agent, Job, TelemetryEvent } from '../types';

interface StreamHandlers {
  onOpen?: () => void;
  onError?: (message: string) => void;
  onHello?: (payload: { ok: boolean }) => void;
  onTelemetry?: (payload: TelemetryEvent) => void;
  onAgents?: (payload: { agents: Agent[] }) => void;
  onJob?: (payload: Job) => void;
}

function parseJson<T>(raw: string): T | null {
  try {
    return JSON.parse(raw) as T;
  } catch (_error) {
    return null;
  }
}

export function subscribeToStream(handlers: StreamHandlers): () => void {
  const source = new EventSource(`${API_BASE}/api/stream`);

  source.onopen = () => {
    handlers.onOpen?.();
  };

  source.onerror = () => {
    handlers.onError?.('Realtime stream disconnected. Reconnecting...');
  };

  source.addEventListener('hello', (event) => {
    const payload = parseJson<{ ok: boolean }>((event as MessageEvent).data);
    if (payload) {
      handlers.onHello?.(payload);
    }
  });

  source.addEventListener('telemetry', (event) => {
    const payload = parseJson<TelemetryEvent>((event as MessageEvent).data);
    if (payload) {
      handlers.onTelemetry?.(payload);
    }
  });

  source.addEventListener('agents', (event) => {
    const payload = parseJson<{ agents: Agent[] }>((event as MessageEvent).data);
    if (payload && Array.isArray(payload.agents)) {
      handlers.onAgents?.(payload);
    }
  });

  source.addEventListener('job', (event) => {
    const payload = parseJson<Job>((event as MessageEvent).data);
    if (payload && payload.jobId) {
      handlers.onJob?.(payload);
    }
  });

  return () => {
    source.close();
  };
}
