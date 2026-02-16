export type Verdict = 'SAFE' | 'SUSPICIOUS' | 'RANSOMWARE';
export type AgentStatus = 'Online' | 'Offline';
export type JobType = 'backup' | 'restore';
export type JobStatus = 'queued' | 'running' | 'success' | 'failed';

export interface Agent {
  agentKey: string;
  agentId: string | null;
  host: string | null;
  alias: string | null;
  lastSeen: string | null;
  status: AgentStatus;
  lastVerdict: Verdict | null;
  lastScore: number | null;
  lastFlags: string[];
}

export interface TelemetryEvent extends Record<string, unknown> {
  agentKey?: string;
  serverReceivedAt?: string;
}

export interface AgentsResponse {
  agents: Agent[];
}

export interface EventsResponse {
  events: TelemetryEvent[];
}

export interface AliasPatchRequest {
  alias: string;
}

export interface ActionRequest {
  agentKey: string;
  localPath: string;
  s3Prefix: string;
}

export interface ActionResponse {
  ok: boolean;
  jobId: string;
}

export interface Job {
  jobId: string;
  type: JobType;
  agentKey: string;
  status: JobStatus;
  startedAt: string | null;
  finishedAt: string | null;
  logs: string[];
  error: string | null;
}

export interface JobsResponse {
  jobs: Job[];
}

export interface ApiOkResponse {
  ok: boolean;
}
