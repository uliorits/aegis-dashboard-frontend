interface EmptyStateProps {
  title: string;
  description: string;
}

export default function EmptyState({ title, description }: EmptyStateProps) {
  return (
    <div className="rounded-xl border border-dashed border-aegis-border/60 bg-black/15 px-5 py-8 text-center">
      <p className="text-sm font-semibold text-aegis-text">{title}</p>
      <p className="mt-2 text-sm text-aegis-muted">{description}</p>
    </div>
  );
}
