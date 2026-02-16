import { useState } from 'react';
import { Link } from 'react-router-dom';

import { formatDateTime, formatNumeric, formatRelativeTime, shortenAgentKey } from '../lib/format';
import { Agent, JobType } from '../types';
import VerdictBadge from './VerdictBadge';

interface AgentsTableProps {
  agents: Agent[];
  aliasDrafts: Record<string, string>;
  aliasErrors: Record<string, string | null>;
  savingAliasKey: string | null;
  onAliasDraftChange: (agentKey: string, value: string) => void;
  onAliasSave: (agentKey: string, value: string) => void;
  onOpenAction: (type: JobType, agent: Agent) => void;
}

function statusClass(status: Agent['status']) {
  return status === 'Online'
    ? 'border-aegis-safe/45 bg-aegis-safe/15 text-aegis-safe'
    : 'border-aegis-border/70 bg-black/20 text-aegis-muted';
}

function fallbackAgentLabel(agent: Agent): string {
  return agent.alias?.trim() || agent.host?.trim() || 'Unnamed Agent';
}

export default function AgentsTable({
  agents,
  aliasDrafts,
  aliasErrors,
  savingAliasKey,
  onAliasDraftChange,
  onAliasSave,
  onOpenAction
}: AgentsTableProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const copyToClipboard = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(value);
      setTimeout(() => setCopiedKey((current) => (current === value ? null : current)), 1200);
    } catch (_error) {
      setCopiedKey(null);
    }
  };

  return (
    <section className="card overflow-hidden">
      <div className="flex items-center justify-between gap-3 border-b border-aegis-border/60 px-4 py-3">
        <h2 className="text-lg font-semibold text-aegis-text">Agents</h2>
        <p className="text-sm text-aegis-muted">{agents.length} tracked</p>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-[1080px] w-full">
          <thead className="table-head">
            <tr>
              <th className="px-3 py-3">Alias</th>
              <th className="px-3 py-3">Host</th>
              <th className="px-3 py-3">Agent Key</th>
              <th className="px-3 py-3">Status</th>
              <th className="px-3 py-3">Last Verdict</th>
              <th className="px-3 py-3">Last Score</th>
              <th className="px-3 py-3">Last Seen</th>
              <th className="px-3 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {agents.map((agent) => {
              const draftAlias = aliasDrafts[agent.agentKey] ?? agent.alias ?? '';
              const aliasError = aliasErrors[agent.agentKey];

              return (
                <tr key={agent.agentKey}>
                  <td className="table-cell min-w-[260px]">
                    <div className="space-y-2">
                      <input
                        value={draftAlias}
                        className="input-base"
                        placeholder={fallbackAgentLabel(agent)}
                        onChange={(event) => onAliasDraftChange(agent.agentKey, event.target.value)}
                      />
                      <p className="text-xs text-aegis-muted">
                        Display name: {draftAlias.trim() || fallbackAgentLabel(agent)}
                      </p>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          className="btn-primary"
                          disabled={savingAliasKey === agent.agentKey}
                          onClick={() => onAliasSave(agent.agentKey, draftAlias)}
                        >
                          {savingAliasKey === agent.agentKey ? 'Saving...' : 'Save'}
                        </button>
                        <Link className="btn-subtle" to={`/agents/${encodeURIComponent(agent.agentKey)}`}>
                          Details
                        </Link>
                      </div>
                      {aliasError ? <p className="text-xs text-aegis-ransomware">{aliasError}</p> : null}
                    </div>
                  </td>

                  <td className="table-cell text-aegis-muted">{agent.host || '-'}</td>

                  <td className="table-cell">
                    <div className="flex items-center gap-2">
                      <code className="rounded bg-black/30 px-2 py-1 font-mono text-xs text-aegis-text">
                        {shortenAgentKey(agent.agentKey)}
                      </code>
                      <button
                        type="button"
                        className="btn-subtle"
                        onClick={() => void copyToClipboard(agent.agentKey)}
                      >
                        {copiedKey === agent.agentKey ? 'Copied' : 'Copy'}
                      </button>
                    </div>
                  </td>

                  <td className="table-cell">
                    <span className={`inline-flex rounded-full border px-2 py-1 text-xs font-medium ${statusClass(agent.status)}`}>
                      {agent.status}
                    </span>
                  </td>

                  <td className="table-cell">
                    <VerdictBadge verdict={agent.lastVerdict} />
                  </td>

                  <td className="table-cell text-aegis-text">{formatNumeric(agent.lastScore)}</td>

                  <td className="table-cell">
                    <p className="text-aegis-text">{formatRelativeTime(agent.lastSeen)}</p>
                    <p className="text-xs text-aegis-muted">{formatDateTime(agent.lastSeen)}</p>
                  </td>

                  <td className="table-cell">
                    <div className="flex flex-wrap gap-2">
                      <button type="button" className="btn-subtle" onClick={() => onOpenAction('backup', agent)}>
                        Backup
                      </button>
                      <button type="button" className="btn-subtle" onClick={() => onOpenAction('restore', agent)}>
                        Restore
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
