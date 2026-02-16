import { useCallback, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';

import ActionModal, { PendingAction } from '../components/ActionModal';
import AgentsTable from '../components/AgentsTable';
import AlertFeed from '../components/AlertFeed';
import EmptyState from '../components/EmptyState';
import JobsTable from '../components/JobsTable';
import SummaryCards from '../components/SummaryCards';
import { useDashboard } from '../context/DashboardContext';
import { useLocalStorageState } from '../hooks/useLocalStorageState';
import { getEventTimestamp, getEventVerdict, isAlertVerdict } from '../lib/telemetry';
import { ALIAS_DRAFTS_KEY } from '../lib/storage';
import { Agent, JobType } from '../types';

interface JobNotice {
  jobId: string;
  type: JobType;
}

function fallbackLabel(agent: Agent): string {
  return agent.alias?.trim() || agent.host?.trim() || 'Unnamed Agent';
}

export default function OverviewPage() {
  const { agents, events, jobs, loading, saveAlias, triggerBackup, triggerRestore } = useDashboard();
  const [aliasDrafts, setAliasDrafts] = useLocalStorageState<Record<string, string>>(ALIAS_DRAFTS_KEY, {});
  const [aliasErrors, setAliasErrors] = useState<Record<string, string | null>>({});
  const [savingAliasKey, setSavingAliasKey] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [submittingAction, setSubmittingAction] = useState(false);
  const [jobNotice, setJobNotice] = useState<JobNotice | null>(null);

  const resolveAgentLabel = useCallback(
    (agentKey: string | null): string => {
      if (!agentKey) {
        return 'Unknown Agent';
      }

      const agent = agents.find((entry) => entry.agentKey === agentKey);
      if (!agent) {
        return agentKey;
      }

      return fallbackLabel(agent);
    },
    [agents]
  );

  const summary = useMemo(() => {
    const now = Date.now();
    const dayAgo = now - 24 * 60 * 60 * 1000;

    let onlineAgents = 0;
    for (const agent of agents) {
      if (!agent.lastSeen) {
        continue;
      }
      const lastSeenMs = Date.parse(agent.lastSeen);
      if (!Number.isNaN(lastSeenMs) && now - lastSeenMs <= 30_000) {
        onlineAgents += 1;
      }
    }

    let alerts24h = 0;
    let ransomware24h = 0;

    for (const event of events) {
      const timestamp = getEventTimestamp(event);
      if (!timestamp) {
        continue;
      }

      const timestampMs = Date.parse(timestamp);
      if (Number.isNaN(timestampMs) || timestampMs < dayAgo) {
        continue;
      }

      const verdict = getEventVerdict(event);
      if (isAlertVerdict(verdict)) {
        alerts24h += 1;
      }
      if (verdict === 'RANSOMWARE') {
        ransomware24h += 1;
      }
    }

    const jobsRunning = jobs.filter((job) => job.status === 'running').length;

    return {
      onlineAgents,
      alerts24h,
      ransomware24h,
      jobsRunning
    };
  }, [agents, events, jobs]);

  const handleAliasDraftChange = (agentKey: string, value: string) => {
    setAliasDrafts((previous) => ({
      ...previous,
      [agentKey]: value
    }));
    setAliasErrors((previous) => ({ ...previous, [agentKey]: null }));
  };

  const handleAliasSave = async (agentKey: string, value: string) => {
    setSavingAliasKey(agentKey);
    setAliasErrors((previous) => ({ ...previous, [agentKey]: null }));

    const result = await saveAlias(agentKey, value);

    if (!result.ok) {
      setAliasErrors((previous) => ({
        ...previous,
        [agentKey]: result.error || 'Unable to save alias'
      }));
      setSavingAliasKey(null);
      return;
    }

    const normalized = value.trim();
    setAliasDrafts((previous) => ({
      ...previous,
      [agentKey]: normalized
    }));

    setSavingAliasKey(null);
  };

  const openAction = (type: JobType, agent: Agent) => {
    setActionError(null);
    setPendingAction({
      type,
      agentKey: agent.agentKey,
      agentLabel: fallbackLabel(agent)
    });
  };

  const handleConfirmAction = async (payload: {
    type: JobType;
    agentKey: string;
    localPath: string;
    s3Prefix: string;
  }) => {
    setSubmittingAction(true);
    setActionError(null);

    const result =
      payload.type === 'backup'
        ? await triggerBackup({
            agentKey: payload.agentKey,
            localPath: payload.localPath,
            s3Prefix: payload.s3Prefix
          })
        : await triggerRestore({
            agentKey: payload.agentKey,
            localPath: payload.localPath,
            s3Prefix: payload.s3Prefix
          });

    setSubmittingAction(false);

    if (!result.ok || !result.jobId) {
      setActionError(result.error || 'Action failed');
      return;
    }

    setJobNotice({ jobId: result.jobId, type: payload.type });
    setPendingAction(null);
  };

  return (
    <div className="space-y-6">
      <SummaryCards
        onlineAgents={summary.onlineAgents}
        alerts24h={summary.alerts24h}
        ransomware24h={summary.ransomware24h}
        jobsRunning={summary.jobsRunning}
      />

      {jobNotice ? (
        <div className="rounded-lg border border-aegis-safe/45 bg-aegis-safe/10 px-4 py-3 text-sm text-aegis-text">
          <p>
            {jobNotice.type === 'backup' ? 'Backup' : 'Restore'} queued successfully. Job ID:{' '}
            <code className="rounded bg-black/35 px-2 py-1 text-xs">{jobNotice.jobId}</code>
          </p>
          <Link
            className="mt-2 inline-flex text-sm font-medium text-aegis-safe underline-offset-2 hover:underline"
            to={`/jobs?jobId=${encodeURIComponent(jobNotice.jobId)}`}
          >
            Open Jobs panel
          </Link>
        </div>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-[1.65fr_1fr]">
        <div className="space-y-6">
          {loading && agents.length === 0 ? (
            <div className="card p-6 text-sm text-aegis-muted">Loading agents...</div>
          ) : agents.length === 0 ? (
            <EmptyState
              title="No agents yet"
              description="Start sending telemetry to the backend and agents will appear here."
            />
          ) : (
            <AgentsTable
              agents={agents}
              aliasDrafts={aliasDrafts}
              aliasErrors={aliasErrors}
              savingAliasKey={savingAliasKey}
              onAliasDraftChange={handleAliasDraftChange}
              onAliasSave={handleAliasSave}
              onOpenAction={openAction}
            />
          )}

          <section className="card overflow-hidden">
            <div className="flex items-center justify-between border-b border-aegis-border/60 px-4 py-3">
              <h2 className="text-lg font-semibold text-aegis-text">Latest Jobs</h2>
              <Link className="btn-subtle" to="/jobs">
                Open Jobs
              </Link>
            </div>
            <div className="p-4">
              <JobsTable jobs={jobs} resolveAgentLabel={(agentKey) => resolveAgentLabel(agentKey)} compact />
            </div>
          </section>
        </div>

        <AlertFeed events={events} resolveAgentLabel={resolveAgentLabel} />
      </div>

      <ActionModal
        pendingAction={pendingAction}
        submitting={submittingAction}
        error={actionError}
        onClose={() => {
          if (!submittingAction) {
            setPendingAction(null);
            setActionError(null);
          }
        }}
        onConfirm={handleConfirmAction}
      />
    </div>
  );
}
