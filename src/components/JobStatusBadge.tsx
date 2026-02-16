import { JobStatus } from '../types';

interface JobStatusBadgeProps {
  status: JobStatus;
}

function statusClasses(status: JobStatus) {
  if (status === 'running') {
    return 'border-sky-400/50 bg-sky-500/10 text-sky-300';
  }
  if (status === 'success') {
    return 'border-aegis-safe/50 bg-aegis-safe/15 text-aegis-safe';
  }
  if (status === 'failed') {
    return 'border-aegis-ransomware/50 bg-aegis-ransomware/15 text-aegis-ransomware';
  }
  return 'border-aegis-suspicious/50 bg-aegis-suspicious/15 text-aegis-suspicious';
}

export default function JobStatusBadge({ status }: JobStatusBadgeProps) {
  return (
    <span className={`inline-flex rounded-full border px-2 py-1 text-xs font-medium capitalize ${statusClasses(status)}`}>
      {status}
    </span>
  );
}
