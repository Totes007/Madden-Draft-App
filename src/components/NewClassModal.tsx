import React, { useState } from 'react';
import { FolderPlus, X } from 'lucide-react';

interface NewClassModalProps {
  defaultKeepNeeds?: boolean;
  onClose: () => void;
  onCreate: (opts: {
    name: string;
    season: string;
    keepSettings: boolean;
    keepNeedsAndPicks: boolean;
  }) => void;
}

export const NewClassModal: React.FC<NewClassModalProps> = ({
  defaultKeepNeeds = false,
  onClose,
  onCreate,
}) => {
  const [name, setName] = useState('');
  const [season, setSeason] = useState('');
  const [keepSettings, setKeepSettings] = useState(true);
  const [keepNeedsAndPicks, setKeepNeedsAndPicks] = useState(defaultKeepNeeds);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    onCreate({
      name: trimmed.slice(0, 100),
      season: season.trim().slice(0, 60) || `Season ${new Date().getFullYear()}`,
      keepSettings,
      keepNeedsAndPicks,
    });
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" style={{ width: 'min(480px, 100%)' }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="panel-title" style={{ fontSize: 18 }}>
            <FolderPlus size={17} color="#10b981" /> Start New Draft Class
          </h3>
          <button className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)' }}>
            Starts a clean, empty Big Board ready for you to scout your real franchise class (manually or by importing a sheet). Your calibration test class and saved classes stay untouched.
          </p>

          <div className="field">
            <label htmlFor="new-class-name">Draft Class Name *</label>
            <input
              id="new-class-name"
              className="input"
              required
              maxLength={100}
              autoFocus
              placeholder="e.g. Franchise Year 3 — 2029 Draft"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="new-class-season">Season / League Label (Optional)</label>
            <input
              id="new-class-season"
              className="input"
              maxLength={60}
              placeholder="e.g. Season 3 Offseason"
              value={season}
              onChange={(e) => setSeason(e.target.value)}
            />
          </div>

          <div
            style={{
              background: 'var(--bg-elevated)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 10,
              padding: 12,
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={keepSettings}
                onChange={(e) => setKeepSettings(e.target.checked)}
              />
              Keep my current tier cutoffs &amp; scoring formula
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={keepNeedsAndPicks}
                onChange={(e) => setKeepNeedsAndPicks(e.target.checked)}
              />
              Carry over my current Team Needs &amp; Draft Picks
            </label>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 4 }}>
            <button type="button" className="btn btn-sm" onClick={onClose}>
              Cancel
            </button>
            <button id="create-blank-class-btn" type="submit" className="btn btn-primary btn-sm">
              <FolderPlus size={14} /> Create Blank Class
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
