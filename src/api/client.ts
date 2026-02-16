import {
  ActionRequest,
  ActionResponse,
  Agent,
  ApiOkResponse,
  Job,
  TelemetryEvent
} from '../types';

export const API_BASE = (import.meta.env.VITE_API_BASE as string | undefined)?.trim() || 'http://localhost:3000';

export class ApiError extends Error {
  status: number;
  payload: unknown;

  constructor(message: string, status: number, payload: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.payload = payload;
  }
}

async function parseResponseBody(response: Response): Promise<unknown> {
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    try {
      return await response.json();
    } catch (_error) {
      return null;
    }
  }

  try {
    return await response.text();
  } catch (_error) {
    return null;
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  adminToken?: string
): Promise<T> {
  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (adminToken) {
    headers.set('X-Aegis-Admin', adminToken);
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers
  });

  const body = await parseResponseBody(response);

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    if (body && typeof body === 'object' && 'error' in body) {
      message = String((body as { error: string }).error);
    }
    throw new ApiError(message, response.status, body);
  }

  return body as T;
}

export const apiClient = {
  getAgents(): Promise<Agent[]> {
    return request<{ agents: Agent[] }>('/api/agents').then((result) => result.agents || []);
  },

  getEvents(limit = 500): Promise<TelemetryEvent[]> {
    return request<{ events: TelemetryEvent[] }>(`/api/events?limit=${encodeURIComponent(String(limit))}`).then(
      (result) => result.events || []
    );
  },

  getAgentEvents(agentKey: string, limit = 200): Promise<TelemetryEvent[]> {
    return request<{ events: TelemetryEvent[] }>(
      `/api/agents/${encodeURIComponent(agentKey)}/events?limit=${encodeURIComponent(String(limit))}`
    ).then((result) => result.events || []);
  },

  patchAlias(agentKey: string, alias: string, adminToken: string): Promise<ApiOkResponse> {
    return request<ApiOkResponse>(
      `/api/agents/${encodeURIComponent(agentKey)}/alias`,
      {
        method: 'PATCH',
        body: JSON.stringify({ alias })
      },
      adminToken
    );
  },

  triggerBackup(payload: ActionRequest, adminToken: string): Promise<ActionResponse> {
    return request<ActionResponse>(
      '/api/actions/backup',
      {
        method: 'POST',
        body: JSON.stringify(payload)
      },
      adminToken
    );
  },

  triggerRestore(payload: ActionRequest, adminToken: string): Promise<ActionResponse> {
    return request<ActionResponse>(
      '/api/actions/restore',
      {
        method: 'POST',
        body: JSON.stringify(payload)
      },
      adminToken
    );
  },

  getJobs(limit = 50): Promise<Job[]> {
    return request<{ jobs: Job[] }>(`/api/jobs?limit=${encodeURIComponent(String(limit))}`).then(
      (result) => result.jobs || []
    );
  },

  getJob(jobId: string): Promise<Job> {
    return request<Job>(`/api/jobs/${encodeURIComponent(jobId)}`);
  }
};
