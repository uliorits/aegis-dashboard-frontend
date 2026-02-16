export function formatDateTime(value: string | null | undefined): string {
  if (!value) {
    return 'Never';
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return 'Unknown';
  }

  return new Intl.DateTimeFormat(undefined, {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  }).format(date);
}

export function formatRelativeTime(value: string | null | undefined): string {
  if (!value) {
    return 'Never';
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return 'Unknown';
  }

  const diffMs = Date.now() - date.getTime();
  const absMs = Math.abs(diffMs);
  const rtf = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' });

  if (absMs < 60_000) {
    return rtf.format(Math.round(-diffMs / 1_000), 'second');
  }

  if (absMs < 3_600_000) {
    return rtf.format(Math.round(-diffMs / 60_000), 'minute');
  }

  if (absMs < 86_400_000) {
    return rtf.format(Math.round(-diffMs / 3_600_000), 'hour');
  }

  return rtf.format(Math.round(-diffMs / 86_400_000), 'day');
}

export function formatNumeric(value: number | null | undefined, digits = 2): string {
  if (typeof value !== 'number' || Number.isNaN(value)) {
    return '-';
  }

  return value.toFixed(digits);
}

export function shortenAgentKey(agentKey: string, visible = 8): string {
  if (agentKey.length <= visible * 2) {
    return agentKey;
  }

  return `${agentKey.slice(0, visible)}...${agentKey.slice(-visible)}`;
}
