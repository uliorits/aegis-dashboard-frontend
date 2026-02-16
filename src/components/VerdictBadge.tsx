import { Verdict } from '../types';

interface VerdictBadgeProps {
  verdict: Verdict | string | null | undefined;
}

function verdictClasses(verdict: string) {
  if (verdict === 'SAFE') {
    return 'border-aegis-safe/50 bg-aegis-safe/15 text-aegis-safe';
  }
  if (verdict === 'SUSPICIOUS') {
    return 'border-aegis-suspicious/50 bg-aegis-suspicious/10 text-aegis-suspicious';
  }
  if (verdict === 'RANSOMWARE') {
    return 'border-aegis-ransomware/55 bg-aegis-ransomware/15 text-aegis-ransomware';
  }
  return 'border-aegis-border/60 bg-black/20 text-aegis-muted';
}

export default function VerdictBadge({ verdict }: VerdictBadgeProps) {
  const normalized = typeof verdict === 'string' ? verdict.toUpperCase() : 'UNKNOWN';
  return (
    <span
      className={`inline-flex rounded-full border px-2 py-1 text-xs font-semibold tracking-wide ${verdictClasses(
        normalized
      )}`}
    >
      {normalized}
    </span>
  );
}
