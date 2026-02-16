import { formatDateTime } from '../lib/format';
import { Job } from '../types';
import EmptyState from './EmptyState';
import JobStatusBadge from './JobStatusBadge';

interface JobsTableProps {
  jobs: Job[];
  selectedJobId?: string | null;
  onSelect?: (jobId: string) => void;
  resolveAgentLabel: (agentKey: string) => string;
  compact?: boolean;
}

export default function JobsTable({
  jobs,
  selectedJobId,
  onSelect,
  resolveAgentLabel,
  compact = false
}: JobsTableProps) {
  if (jobs.length === 0) {
    return (
      <EmptyState
        title="No jobs yet"
        description="Backup and restore actions will appear here with live status and logs."
      />
    );
  }

  const shown = compact ? jobs.slice(0, 8) : jobs;

  return (
    <div className="overflow-x-auto">
      <table className="min-w-[760px] w-full">
        <thead className="table-head">
          <tr>
            <th className="px-3 py-3">Type</th>
            <th className="px-3 py-3">Agent</th>
            <th className="px-3 py-3">Status</th>
            <th className="px-3 py-3">Started</th>
            <th className="px-3 py-3">Finished</th>
            <th className="px-3 py-3">Job ID</th>
          </tr>
        </thead>
        <tbody>
          {shown.map((job) => (
            <tr
              key={job.jobId}
              className={`cursor-pointer transition hover:bg-black/15 ${
                selectedJobId === job.jobId ? 'bg-aegis-glow/8' : ''
              }`}
              onClick={() => onSelect?.(job.jobId)}
            >
              <td className="table-cell capitalize text-aegis-text">{job.type}</td>
              <td className="table-cell text-aegis-text">{resolveAgentLabel(job.agentKey)}</td>
              <td className="table-cell">
                <JobStatusBadge status={job.status} />
              </td>
              <td className="table-cell text-aegis-muted">{formatDateTime(job.startedAt)}</td>
              <td className="table-cell text-aegis-muted">{formatDateTime(job.finishedAt)}</td>
              <td className="table-cell">
                <code className="rounded bg-black/30 px-2 py-1 font-mono text-xs text-aegis-muted">{job.jobId}</code>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
