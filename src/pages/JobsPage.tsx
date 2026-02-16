import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

import { apiClient } from '../api/client';
import EmptyState from '../components/EmptyState';
import JobsTable from '../components/JobsTable';
import JobStatusBadge from '../components/JobStatusBadge';
import { useDashboard } from '../context/DashboardContext';
import { formatDateTime } from '../lib/format';
import { Job } from '../types';

function fallbackAgentLabel(alias: string | null, host: string | null, agentKey: string): string {
  return alias?.trim() || host?.trim() || agentKey;
}

export default function JobsPage() {
  const { jobs, agents } = useDashboard();
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedJobId, setSelectedJobId] = useState<string | null>(searchParams.get('jobId'));
  const [jobDetail, setJobDetail] = useState<Job | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);

  const resolveAgentLabel = (agentKey: string): string => {
    const agent = agents.find((entry) => entry.agentKey === agentKey);
    if (!agent) {
      return agentKey;
    }
    return fallbackAgentLabel(agent.alias, agent.host, agent.agentKey);
  };

  useEffect(() => {
    const jobIdFromQuery = searchParams.get('jobId');
    if (jobIdFromQuery && jobIdFromQuery !== selectedJobId) {
      setSelectedJobId(jobIdFromQuery);
      return;
    }

    if (!jobIdFromQuery && !selectedJobId && jobs.length > 0) {
      setSelectedJobId(jobs[0].jobId);
    }
  }, [jobs, searchParams, selectedJobId]);

  useEffect(() => {
    if (!selectedJobId) {
      setJobDetail(null);
      return;
    }

    let cancelled = false;

    const loadDetail = async () => {
      setDetailLoading(true);
      setDetailError(null);

      try {
        const response = await apiClient.getJob(selectedJobId);
        if (!cancelled) {
          setJobDetail(response);
        }
      } catch (error) {
        if (!cancelled) {
          const message = error instanceof Error ? error.message : 'Unable to load job details';
          setDetailError(message);
          setJobDetail(null);
        }
      } finally {
        if (!cancelled) {
          setDetailLoading(false);
        }
      }
    };

    void loadDetail();

    return () => {
      cancelled = true;
    };
  }, [selectedJobId]);

  const selectedJob = useMemo(() => {
    if (!selectedJobId) {
      return null;
    }
    return jobs.find((job) => job.jobId === selectedJobId) || jobDetail;
  }, [jobs, jobDetail, selectedJobId]);

  const handleSelect = (jobId: string) => {
    setSelectedJobId(jobId);
    const next = new URLSearchParams(searchParams);
    next.set('jobId', jobId);
    setSearchParams(next, { replace: true });
  };

  return (
    <div className="space-y-6">
      <section className="card p-5">
        <h2 className="text-2xl font-semibold text-aegis-text">Jobs</h2>
        <p className="mt-1 text-sm text-aegis-muted">Track backup/restore execution status and inspect job logs.</p>
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <div className="card overflow-hidden">
          <div className="border-b border-aegis-border/60 px-4 py-3">
            <h3 className="text-lg font-semibold text-aegis-text">Latest Jobs</h3>
          </div>
          <div className="p-4">
            <JobsTable
              jobs={jobs}
              selectedJobId={selectedJobId}
              onSelect={handleSelect}
              resolveAgentLabel={resolveAgentLabel}
            />
          </div>
        </div>

        <div className="card p-4">
          <h3 className="text-lg font-semibold text-aegis-text">Job Detail</h3>

          {detailLoading ? <p className="mt-4 text-sm text-aegis-muted">Loading job detail...</p> : null}
          {detailError ? <p className="mt-4 text-sm text-aegis-ransomware">{detailError}</p> : null}

          {!detailLoading && !selectedJob ? (
            <div className="mt-4">
              <EmptyState title="Select a job" description="Choose a job to inspect logs and status details." />
            </div>
          ) : null}

          {selectedJob ? (
            <div className="mt-4 space-y-4">
              <div className="card-soft p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm text-aegis-muted">{selectedJob.type.toUpperCase()}</p>
                  <JobStatusBadge status={selectedJob.status} />
                </div>
                <p className="mt-2 text-sm text-aegis-text">Agent: {resolveAgentLabel(selectedJob.agentKey)}</p>
                <p className="mt-1 break-all font-mono text-xs text-aegis-muted">{selectedJob.agentKey}</p>
                <p className="mt-2 text-xs text-aegis-muted">Started: {formatDateTime(selectedJob.startedAt)}</p>
                <p className="mt-1 text-xs text-aegis-muted">Finished: {formatDateTime(selectedJob.finishedAt)}</p>
                {selectedJob.error ? (
                  <p className="mt-2 text-sm text-aegis-ransomware">Error: {selectedJob.error}</p>
                ) : null}
              </div>

              <div className="card-soft p-4">
                <h4 className="text-sm font-semibold text-aegis-text">Logs</h4>
                {selectedJob.logs.length === 0 ? (
                  <p className="mt-2 text-sm text-aegis-muted">No logs available yet.</p>
                ) : (
                  <pre className="mt-2 max-h-96 overflow-auto rounded-lg bg-black/30 p-3 font-mono text-xs text-aegis-text">
                    {selectedJob.logs.join('\n')}
                  </pre>
                )}
              </div>
            </div>
          ) : null}
        </div>
      </section>
    </div>
  );
}
