import {
  createContext,
  PropsWithChildren,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState
} from 'react';

import { ApiError, apiClient } from '../api/client';
import { subscribeToStream } from '../api/sse';
import {
  dedupeEvents,
  getEventAgentKey,
  mergeAgentFromTelemetry,
  sortEventsChronological
} from '../lib/telemetry';
import { ADMIN_TOKEN_KEY, getStoredString, setStoredString } from '../lib/storage';
import { ActionRequest, Agent, Job, TelemetryEvent } from '../types';

interface ActionResult {
  ok: boolean;
  error?: string;
  jobId?: string;
}

interface DashboardContextValue {
  agents: Agent[];
  events: TelemetryEvent[];
  jobs: Job[];
  loading: boolean;
  loadError: string | null;
  sseConnected: boolean;
  sseMessage: string | null;
  adminToken: string;
  setAdminToken: (value: string) => void;
  refreshAll: () => Promise<void>;
  saveAlias: (agentKey: string, alias: string) => Promise<ActionResult>;
  triggerBackup: (payload: ActionRequest) => Promise<ActionResult>;
  triggerRestore: (payload: ActionRequest) => Promise<ActionResult>;
  findAgent: (agentKey: string) => Agent | undefined;
}

const DashboardContext = createContext<DashboardContextValue | undefined>(undefined);

const MAX_EVENTS_CLIENT = 2000;
const MAX_JOBS_CLIENT = 500;

function sortAgentsByLastSeen(agents: Agent[]): Agent[] {
  return [...agents].sort((a, b) => {
    const aTime = a.lastSeen ? Date.parse(a.lastSeen) : 0;
    const bTime = b.lastSeen ? Date.parse(b.lastSeen) : 0;
    return bTime - aTime;
  });
}

function sortJobsNewest(jobs: Job[]): Job[] {
  return [...jobs].sort((a, b) => {
    const aTime = a.startedAt ? Date.parse(a.startedAt) : 0;
    const bTime = b.startedAt ? Date.parse(b.startedAt) : 0;
    return bTime - aTime;
  });
}

function mergeJobList(current: Job[], incoming: Job): Job[] {
  const index = current.findIndex((job) => job.jobId === incoming.jobId);
  const next = [...current];

  if (index >= 0) {
    next[index] = incoming;
  } else {
    next.unshift(incoming);
  }

  return sortJobsNewest(next).slice(0, MAX_JOBS_CLIENT);
}

function mergeTelemetryAgent(current: Agent[], event: TelemetryEvent): Agent[] {
  const agentKey = getEventAgentKey(event);
  if (!agentKey) {
    return current;
  }

  const index = current.findIndex((agent) => agent.agentKey === agentKey);
  const existing = index >= 0 ? current[index] : undefined;
  const merged = mergeAgentFromTelemetry(existing, event);

  if (!merged) {
    return current;
  }

  const next = [...current];
  if (index >= 0) {
    next[index] = merged;
  } else {
    next.push(merged);
  }

  return sortAgentsByLastSeen(next);
}

function withApiErrorPrefix(prefix: string, error: unknown): string {
  if (error instanceof ApiError) {
    return `${prefix}: ${error.message}`;
  }

  if (error instanceof Error) {
    return `${prefix}: ${error.message}`;
  }

  return `${prefix}: unknown_error`;
}

export function DashboardProvider({ children }: PropsWithChildren) {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [events, setEvents] = useState<TelemetryEvent[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [sseConnected, setSseConnected] = useState(false);
  const [sseMessage, setSseMessage] = useState<string | null>(null);
  const [adminTokenState, setAdminTokenState] = useState<string>(() => getStoredString(ADMIN_TOKEN_KEY));

  const setAdminToken = useCallback((value: string) => {
    const normalized = value.trim();
    setAdminTokenState(normalized);
    setStoredString(ADMIN_TOKEN_KEY, normalized);
  }, []);

  const refreshAll = useCallback(async () => {
    setLoading(true);
    setLoadError(null);

    const [agentsResult, eventsResult, jobsResult] = await Promise.allSettled([
      apiClient.getAgents(),
      apiClient.getEvents(600),
      apiClient.getJobs(100)
    ]);

    const errors: string[] = [];

    if (agentsResult.status === 'fulfilled') {
      setAgents(sortAgentsByLastSeen(agentsResult.value));
    } else {
      errors.push(withApiErrorPrefix('agents_load_failed', agentsResult.reason));
    }

    if (eventsResult.status === 'fulfilled') {
      const normalized = sortEventsChronological(dedupeEvents(eventsResult.value)).slice(-MAX_EVENTS_CLIENT);
      setEvents(normalized);
    } else {
      errors.push(withApiErrorPrefix('events_load_failed', eventsResult.reason));
    }

    if (jobsResult.status === 'fulfilled') {
      setJobs(sortJobsNewest(jobsResult.value).slice(0, MAX_JOBS_CLIENT));
    } else {
      errors.push(withApiErrorPrefix('jobs_load_failed', jobsResult.reason));
    }

    setLoadError(errors.length > 0 ? errors.join(' | ') : null);
    setLoading(false);
  }, []);

  useEffect(() => {
    void refreshAll();
  }, [refreshAll]);

  useEffect(() => {
    const unsubscribe = subscribeToStream({
      onOpen: () => {
        setSseConnected(true);
        setSseMessage(null);
      },
      onError: (message) => {
        setSseConnected(false);
        setSseMessage(message);
      },
      onTelemetry: (payload) => {
        setEvents((previous) => {
          const merged = sortEventsChronological(dedupeEvents([...previous, payload]));
          return merged.slice(-MAX_EVENTS_CLIENT);
        });
        setAgents((previous) => mergeTelemetryAgent(previous, payload));
      },
      onAgents: (payload) => {
        setAgents(sortAgentsByLastSeen(payload.agents));
      },
      onJob: (payload) => {
        setJobs((previous) => mergeJobList(previous, payload));
      }
    });

    return () => {
      unsubscribe();
    };
  }, []);

  const saveAlias = useCallback(
    async (agentKey: string, alias: string): Promise<ActionResult> => {
      if (!adminTokenState) {
        return { ok: false, error: 'Admin token missing. Set it in Settings before saving alias.' };
      }

      try {
        await apiClient.patchAlias(agentKey, alias, adminTokenState);
        setAgents((previous) =>
          sortAgentsByLastSeen(
            previous.map((agent) =>
              agent.agentKey === agentKey
                ? {
                    ...agent,
                    alias: alias.trim().length > 0 ? alias.trim() : null
                  }
                : agent
            )
          )
        );
        return { ok: true };
      } catch (error) {
        return { ok: false, error: withApiErrorPrefix('alias_save_failed', error) };
      }
    },
    [adminTokenState]
  );

  const triggerBackup = useCallback(
    async (payload: ActionRequest): Promise<ActionResult> => {
      if (!adminTokenState) {
        return {
          ok: false,
          error: 'Admin token missing. Set it in Settings before triggering backup.'
        };
      }

      try {
        const result = await apiClient.triggerBackup(payload, adminTokenState);
        return { ok: true, jobId: result.jobId };
      } catch (error) {
        return { ok: false, error: withApiErrorPrefix('backup_failed', error) };
      }
    },
    [adminTokenState]
  );

  const triggerRestore = useCallback(
    async (payload: ActionRequest): Promise<ActionResult> => {
      if (!adminTokenState) {
        return {
          ok: false,
          error: 'Admin token missing. Set it in Settings before triggering restore.'
        };
      }

      try {
        const result = await apiClient.triggerRestore(payload, adminTokenState);
        return { ok: true, jobId: result.jobId };
      } catch (error) {
        return { ok: false, error: withApiErrorPrefix('restore_failed', error) };
      }
    },
    [adminTokenState]
  );

  const findAgent = useCallback(
    (agentKey: string) => agents.find((agent) => agent.agentKey === agentKey),
    [agents]
  );

  const value = useMemo<DashboardContextValue>(
    () => ({
      agents,
      events,
      jobs,
      loading,
      loadError,
      sseConnected,
      sseMessage,
      adminToken: adminTokenState,
      setAdminToken,
      refreshAll,
      saveAlias,
      triggerBackup,
      triggerRestore,
      findAgent
    }),
    [
      agents,
      events,
      jobs,
      loading,
      loadError,
      sseConnected,
      sseMessage,
      adminTokenState,
      setAdminToken,
      refreshAll,
      saveAlias,
      triggerBackup,
      triggerRestore,
      findAgent
    ]
  );

  return <DashboardContext.Provider value={value}>{children}</DashboardContext.Provider>;
}

export function useDashboard(): DashboardContextValue {
  const context = useContext(DashboardContext);
  if (!context) {
    throw new Error('useDashboard must be used within DashboardProvider');
  }
  return context;
}
