interface SummaryCardsProps {
  onlineAgents: number;
  alerts24h: number;
  ransomware24h: number;
  jobsRunning: number;
}

const cards = [
  {
    key: 'online',
    label: 'Agents Online',
    accent: 'text-aegis-safe'
  },
  {
    key: 'alerts',
    label: 'Alerts (24h)',
    accent: 'text-aegis-suspicious'
  },
  {
    key: 'ransomware',
    label: 'Ransomware (24h)',
    accent: 'text-aegis-ransomware'
  },
  {
    key: 'jobs',
    label: 'Jobs Running',
    accent: 'text-sky-300'
  }
] as const;

export default function SummaryCards({
  onlineAgents,
  alerts24h,
  ransomware24h,
  jobsRunning
}: SummaryCardsProps) {
  const values = {
    online: onlineAgents,
    alerts: alerts24h,
    ransomware: ransomware24h,
    jobs: jobsRunning
  };

  return (
    <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => (
        <div key={card.key} className="card p-4">
          <p className="text-xs uppercase tracking-wide text-aegis-muted">{card.label}</p>
          <p className={`mt-2 text-3xl font-semibold ${card.accent}`}>{values[card.key]}</p>
        </div>
      ))}
    </section>
  );
}
