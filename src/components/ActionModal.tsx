import { FormEvent, useEffect, useState } from 'react';

import { JobType } from '../types';

export interface PendingAction {
  type: JobType;
  agentKey: string;
  agentLabel: string;
}

interface ActionModalProps {
  pendingAction: PendingAction | null;
  submitting: boolean;
  error: string | null;
  onClose: () => void;
  onConfirm: (payload: { type: JobType; agentKey: string; localPath: string; s3Prefix: string }) => void;
}

export default function ActionModal({
  pendingAction,
  submitting,
  error,
  onClose,
  onConfirm
}: ActionModalProps) {
  const [localPath, setLocalPath] = useState('/home/ulio/aegis-test');
  const [s3Prefix, setS3Prefix] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (!pendingAction) {
      return;
    }

    setLocalPath('/home/ulio/aegis-test');
    setS3Prefix(`aegis-backups/${pendingAction.agentKey}/`);
    setValidationError(null);
  }, [pendingAction]);

  if (!pendingAction) {
    return null;
  }

  const title = pendingAction.type === 'backup' ? 'Trigger Backup' : 'Trigger Restore';

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const safeLocalPath = localPath.trim();
    const safePrefix = s3Prefix.trim();

    if (!safeLocalPath || !safePrefix) {
      setValidationError('Both localPath and s3Prefix are required.');
      return;
    }

    setValidationError(null);
    onConfirm({
      type: pendingAction.type,
      agentKey: pendingAction.agentKey,
      localPath: safeLocalPath,
      s3Prefix: safePrefix
    });
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4">
      <div className="card w-full max-w-lg p-6">
        <div className="mb-4">
          <h3 className="text-lg font-semibold text-aegis-text">{title}</h3>
          <p className="mt-1 text-sm text-aegis-muted">
            Agent: <span className="font-medium text-aegis-text">{pendingAction.agentLabel}</span>
          </p>
          <p className="text-xs text-aegis-muted">{pendingAction.agentKey}</p>
        </div>

        <form className="space-y-4" onSubmit={handleSubmit}>
          <label className="block">
            <span className="mb-2 block text-sm font-medium text-aegis-text">localPath</span>
            <input
              className="input-base"
              value={localPath}
              onChange={(event) => {
                setLocalPath(event.target.value);
                setValidationError(null);
              }}
              placeholder="/home/ulio/aegis-test"
            />
          </label>

          <label className="block">
            <span className="mb-2 block text-sm font-medium text-aegis-text">s3Prefix</span>
            <input
              className="input-base"
              value={s3Prefix}
              onChange={(event) => {
                setS3Prefix(event.target.value);
                setValidationError(null);
              }}
              placeholder="aegis-backups/<agentKey>/"
            />
          </label>

          {validationError ? <p className="text-sm text-aegis-ransomware">{validationError}</p> : null}
          {error ? <p className="text-sm text-aegis-ransomware">{error}</p> : null}

          <div className="flex flex-wrap gap-2">
            <button type="submit" className="btn-primary" disabled={submitting}>
              {submitting ? 'Submitting...' : title}
            </button>
            <button type="button" className="btn-subtle" onClick={onClose} disabled={submitting}>
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
