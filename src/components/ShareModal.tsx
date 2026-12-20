import React, { useState } from 'react';
import { Check, Copy, Link2, Share2, Trash2, X } from 'lucide-react';

interface ShareModalProps {
  className: string;
  shareUrl: string | null;
  publishing: boolean;
  onClose: () => void;
  onPublish: () => Promise<void>;
  onRevoke: () => Promise<void>;
}

export const ShareModal: React.FC<ShareModalProps> = ({
  className,
  shareUrl,
  publishing,
  onClose,
  onPublish,
  onRevoke,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback ignored
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" style={{ width: 'min(520px, 100%)' }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="panel-title" style={{ fontSize: 18 }}>
            <Share2 size={17} color="#10b981" /> Share Read-Only Board
          </h3>
          <button className="btn btn-ghost btn-sm" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)' }}>
            Publish a read-only snapshot of <strong>{className}</strong> so league mates or friends can inspect your Big Board, Position Boards, Sleepers, and Class Insights from a direct link without editing your private board.
          </p>

          {shareUrl ? (
            <>
              <div style={{ display: 'flex', gap: 8 }}>
                <input className="input mono" style={{ flex: 1, fontSize: 12 }} readOnly value={shareUrl} />
                <button className="btn btn-primary btn-sm" onClick={handleCopy}>
                  {copied ? <Check size={14} /> : <Copy size={14} />} {copied ? 'Copied' : 'Copy'}
                </button>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 }}>
                <button className="btn btn-sm" disabled={publishing} onClick={onPublish}>
                  <Link2 size={14} /> {publishing ? 'Updating...' : 'Update Snapshot'}
                </button>
                <button className="btn btn-danger btn-sm" disabled={publishing} onClick={onRevoke}>
                  <Trash2 size={14} /> Revoke Link
                </button>
              </div>
            </>
          ) : (
            <button className="btn btn-primary" disabled={publishing} onClick={onPublish}>
              <Share2 size={15} /> {publishing ? 'Publishing Snapshot...' : 'Publish Shareable Link'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
