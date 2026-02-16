import { FormEvent, useEffect, useState } from 'react';

interface SettingsPanelProps {
  open: boolean;
  adminToken: string;
  onClose: () => void;
  onSave: (token: string) => void;
}

export default function SettingsPanel({ open, adminToken, onClose, onSave }: SettingsPanelProps) {
  const [draft, setDraft] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (open) {
      setDraft(adminToken);
      setSaved(false);
    }
  }, [open, adminToken]);

  if (!open) {
    return null;
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSave(draft.trim());
    setSaved(true);
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/65 p-4">
      <div className="card w-full max-w-lg p-6">
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-aegis-text">Dashboard Settings</h2>
            <p className="mt-1 text-sm text-aegis-muted">
              Store your Phase 1 admin token locally to enable alias saves and backup/restore actions.
            </p>
          </div>
          <button type="button" className="btn-subtle" onClick={onClose}>
            Close
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block">
            <span className="mb-2 block text-sm font-medium text-aegis-text">Admin Token</span>
            <input
              type="password"
              className="input-base"
              placeholder="Paste X-Aegis-Admin token"
              value={draft}
              onChange={(event) => {
                setDraft(event.target.value);
                setSaved(false);
              }}
            />
          </label>

          {saved ? <p className="text-sm text-aegis-safe">Token saved in localStorage.</p> : null}

          <div className="flex flex-wrap gap-2">
            <button type="submit" className="btn-primary">
              Save Token
            </button>
            <button
              type="button"
              className="btn-subtle"
              onClick={() => {
                setDraft('');
                onSave('');
                setSaved(true);
              }}
            >
              Clear Token
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
