import React, { useMemo, useState } from 'react';
import {
  Database,
  Download,
  FileSpreadsheet,
  Plus,
  Upload,
  X,
} from 'lucide-react';
import type {
  FormulaSettings,
  PhysicalTier,
  Position,
  ProjectedRound,
  Prospect,
  ScoredProspect,
  SkillLetter,
} from '../types/scouting';
import {
  ALL_POSITIONS,
  computeRawBreakdown,
  DEFAULT_SKILL_WEIGHTS,
  PHYSICAL_TIERS,
  PROJECTED_ROUNDS,
  SKILL_LETTERS,
} from '../lib/scoring';
import {
  exportToExcel,
  importCareerDraftBinary,
  importExcelFile,
} from '../lib/importers';

interface ScoutImportModalProps {
  initialTab: 'scout' | 'import';
  editingProspect?: Prospect | null;
  settings: FormulaSettings;
  currentClassName: string;
  currentScoredProspects: ScoredProspect[];
  onClose: () => void;
  onSaveProspect: (p: Prospect) => void;
  onImportClass: (name: string, prospects: Prospect[]) => void;
  onLoadSampleClass: () => void;
}

function emptyProspect(): Prospect {
  return {
    id: `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    name: '',
    pos: 'CB',
    age: 21,
    height: "6'0\"",
    weight: 195,
    round: '1-2',
    accTier: 'Great',
    agiTier: 'Good',
    codTier: 'Good',
    jmpTier: 'Solid',
    spdTier: 'Great',
    strTier: 'Solid',
    thpTier: '',
    forty: 4.38,
    bench: 16,
    threeCone: 6.85,
    shuttle: 4.12,
    vert: 37.5,
    skills: ['B', 'B', 'B', 'B', 'C', 'C', 'B'],
    extraSkill: '',
    drafted: 'N/A',
    notes: '',
  };
}

export const ScoutImportModal: React.FC<ScoutImportModalProps> = ({
  initialTab,
  editingProspect,
  settings,
  currentClassName,
  currentScoredProspects,
  onClose,
  onSaveProspect,
  onImportClass,
  onLoadSampleClass,
}) => {
  const [tab, setTab] = useState<'scout' | 'import'>(editingProspect ? 'scout' : initialTab);
  const [form, setForm] = useState<Prospect>(() =>
    editingProspect ? { ...editingProspect, skills: [...editingProspect.skills] } : emptyProspect()
  );
  const [importError, setImportError] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const [dragging, setDragging] = useState(false);

  const posWeights = settings.skillWeights[form.pos] ?? DEFAULT_SKILL_WEIGHTS[form.pos] ?? [];

  const livePreview = useMemo(() => {
    const raw = computeRawBreakdown({ ...form, name: form.name || 'Preview' }, settings);
    const maxExisting = currentScoredProspects.reduce((m, p) => Math.max(m, p.breakdown.rawScore), raw.rawScore);
    const grade = maxExisting > 0 ? Number(((raw.rawScore / (maxExisting + 0.1)) * 100).toFixed(1)) : 0;
    return { raw, grade };
  }, [form, settings, currentScoredProspects]);

  const handleSubmitProspect = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    onSaveProspect({ ...form, name: form.name.trim() });
    onClose();
  };

  const handleFile = async (file: File) => {
    setImportError(null);
    setImporting(true);
    try {
      const lower = file.name.toLowerCase();
      if (lower.endsWith('.xlsx') || lower.endsWith('.xls') || lower.endsWith('.csv')) {
        const res = await importExcelFile(file);
        if (res.prospects.length === 0) {
          throw new Error('No prospects found in this sheet. Make sure the GM Tool tab has player names in column G and positions in column E.');
        }
        onImportClass(res.name, res.prospects);
        onClose();
      } else if (lower.endsWith('.json')) {
        const text = await file.text();
        const parsed = JSON.parse(text);
        const list = Array.isArray(parsed) ? parsed : parsed.prospects;
        if (!Array.isArray(list) || list.length === 0) {
          throw new Error('JSON file did not contain a valid prospects array.');
        }
        onImportClass(parsed.name || file.name.replace(/\.json$/i, ''), list);
        onClose();
      } else {
        // Treat as Madden 27 binary CAREERDRAFT-* export
        const res = await importCareerDraftBinary(file, 220);
        if (res.prospects.length === 0) {
          throw new Error('No valid prospects decoded from this CAREERDRAFT file.');
        }
        onImportClass(res.name, res.prospects);
        onClose();
      }
    } catch (err) {
      setImportError(err instanceof Error ? err.message : String(err));
    } finally {
      setImporting(false);
    }
  };

  const handleExportJson = () => {
    const payload = {
      name: currentClassName,
      exportedAt: new Date().toISOString(),
      prospects: currentScoredProspects.map(({ overallRank, posRank, breakdown, tier, isSleeper, sleeperScore, sleeperReasons, valueDelta, ...base }) => base),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${currentClassName.replace(/[^a-zA-Z0-9_-]+/g, '_')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              className={`btn btn-sm ${tab === 'scout' ? 'btn-primary' : ''}`}
              onClick={() => setTab('scout')}
            >
              <Plus size={14} /> {editingProspect ? 'Edit Prospect' : 'Scout Prospect'}
            </button>
            {!editingProspect && (
              <button
                type="button"
                className={`btn btn-sm ${tab === 'import' ? 'btn-primary' : ''}`}
                onClick={() => setTab('import')}
              >
                <Upload size={14} /> Import / Export Class
              </button>
            )}
          </div>
          <button className="btn btn-ghost btn-sm" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          {tab === 'scout' ? (
            <form onSubmit={handleSubmitProspect} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {/* Live Grade Bar */}
              <div
                style={{
                  background: 'var(--bg-elevated)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 10,
                  padding: '10px 14px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <div>
                  <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                    Live Scouting Projection
                  </div>
                  <div className="mono" style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
                    {livePreview.raw.summaryLine}
                  </div>
                </div>
                <span className="grade-chip grade-A" style={{ fontSize: 18 }}>
                  {livePreview.grade.toFixed(1)}
                </span>
              </div>

              {/* Bio Row */}
              <div className="form-grid">
                <div className="field" style={{ gridColumn: 'span 2' }}>
                  <label>Prospect Name *</label>
                  <input
                    className="input"
                    required
                    placeholder="e.g. Marcus Vance"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Position</label>
                  <select
                    className="select"
                    value={form.pos}
                    onChange={(e) => setForm({ ...form, pos: e.target.value as Position })}
                  >
                    {ALL_POSITIONS.map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label>Projected Round</label>
                  <select
                    className="select"
                    value={form.round}
                    onChange={(e) => setForm({ ...form, round: e.target.value as ProjectedRound })}
                  >
                    {PROJECTED_ROUNDS.map((r) => (
                      <option key={r} value={r}>{r}</option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label>Age</label>
                  <select
                    className="select mono"
                    value={form.age}
                    onChange={(e) => setForm({ ...form, age: Number(e.target.value) })}
                  >
                    {[20, 21, 22, 23, 24].map((a) => (
                      <option key={a} value={a}>{a}</option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label>Height</label>
                  <input
                    className="input mono"
                    placeholder={`6'1"`}
                    value={form.height}
                    onChange={(e) => setForm({ ...form, height: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Weight (lbs)</label>
                  <input
                    className="input mono"
                    type="number"
                    min={160}
                    max={380}
                    value={form.weight}
                    onChange={(e) => setForm({ ...form, weight: Number(e.target.value) })}
                  />
                </div>
              </div>

              {/* Physical Tiers */}
              <div>
                <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-secondary)', marginBottom: 8 }}>
                  In-Game Physical Tiers
                </div>
                <div className="form-grid">
                  {(
                    [
                      ['spdTier', 'SPD'],
                      ['accTier', 'ACC'],
                      ['agiTier', 'AGI'],
                      ['codTier', 'COD'],
                      ['jmpTier', 'JMP'],
                      ['strTier', 'STR'],
                      ...(form.pos === 'QB' ? [['thpTier', 'QB THP']] : []),
                    ] as [keyof Prospect, string][]
                  ).map(([field, label]) => (
                    <div key={field} className="field">
                      <label>{label}</label>
                      <select
                        className="select"
                        value={String(form[field] ?? '')}
                        onChange={(e) => setForm({ ...form, [field]: e.target.value as PhysicalTier })}
                      >
                        <option value="">—</option>
                        {PHYSICAL_TIERS.map((t) => (
                          <option key={t} value={t}>{t}</option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
              </div>

              {/* Combine Drills */}
              <div>
                <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-secondary)', marginBottom: 8 }}>
                  Combine / Pro Day Numbers
                </div>
                <div className="form-grid">
                  <div className="field">
                    <label>40-Yard (sec)</label>
                    <input
                      className="input mono"
                      type="number"
                      step={0.01}
                      value={form.forty ?? ''}
                      onChange={(e) => setForm({ ...form, forty: e.target.value ? Number(e.target.value) : null })}
                    />
                  </div>
                  <div className="field">
                    <label>Bench (reps)</label>
                    <input
                      className="input mono"
                      type="number"
                      value={form.bench ?? ''}
                      onChange={(e) => setForm({ ...form, bench: e.target.value ? Number(e.target.value) : null })}
                    />
                  </div>
                  <div className="field">
                    <label>3-Cone (sec)</label>
                    <input
                      className="input mono"
                      type="number"
                      step={0.01}
                      value={form.threeCone ?? ''}
                      onChange={(e) => setForm({ ...form, threeCone: e.target.value ? Number(e.target.value) : null })}
                    />
                  </div>
                  <div className="field">
                    <label>20-Yd Shuttle</label>
                    <input
                      className="input mono"
                      type="number"
                      step={0.01}
                      value={form.shuttle ?? ''}
                      onChange={(e) => setForm({ ...form, shuttle: e.target.value ? Number(e.target.value) : null })}
                    />
                  </div>
                  <div className="field">
                    <label>Vert Jump (in)</label>
                    <input
                      className="input mono"
                      type="number"
                      step={0.5}
                      value={form.vert ?? ''}
                      onChange={(e) => setForm({ ...form, vert: e.target.value ? Number(e.target.value) : null })}
                    />
                  </div>
                </div>
              </div>

              {/* 7 Position-Specific Skills */}
              <div>
                <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-secondary)', marginBottom: 8 }}>
                  {form.pos} Key Skill Letter Grades (Auto-Weighted)
                </div>
                <div className="form-grid">
                  {posWeights.map((w, idx) => (
                    <div key={w.attr} className="field">
                      <label>{w.attr} ({w.weight}×)</label>
                      <div className="pill-group">
                        {SKILL_LETTERS.map((l) => (
                          <button
                            key={l}
                            type="button"
                            className={`pill-opt mono ${form.skills[idx] === l ? 'selected' : ''}`}
                            style={{ padding: '4px 8px' }}
                            onClick={() => {
                              const next = [...form.skills];
                              next[idx] = next[idx] === l ? '' : l;
                              setForm({ ...form, skills: next });
                            }}
                          >
                            {l}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="field">
                <label>Scouting Notes</label>
                <textarea
                  className="textarea"
                  rows={2}
                  placeholder="Scheme fit, traits, target round..."
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" className="btn" onClick={onClose}>Cancel</button>
                <button type="submit" className="btn btn-primary">
                  {editingProspect ? 'Save Changes' : 'Add to Big Board'}
                </button>
              </div>
            </form>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              <div
                className={`dropzone ${dragging ? 'dragging' : ''}`}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragging(false);
                  const f = e.dataTransfer.files?.[0];
                  if (f) handleFile(f);
                }}
              >
                <FileSpreadsheet size={34} color="#10b981" style={{ marginBottom: 10 }} />
                <div style={{ fontWeight: 700, fontSize: 16 }}>
                  Drop your Scouting Sheet or Madden Draft Class File
                </div>
                <p style={{ margin: '6px 0 16px', fontSize: 13, color: 'var(--text-secondary)' }}>
                  Supports <strong>M27 Scouting Sheet (.xlsx)</strong>, raw Madden 27 <strong>CAREERDRAFT-*</strong> exports (dev traits stripped automatically), or saved <strong>.json</strong> backups.
                </p>
                <label className="btn btn-primary" style={{ display: 'inline-flex' }}>
                  <Upload size={14} /> {importing ? 'Importing...' : 'Choose File'}
                  <input
                    type="file"
                    style={{ display: 'none' }}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleFile(f);
                    }}
                  />
                </label>
              </div>

              {importError && (
                <div className="status-banner error" role="alert" style={{ marginBottom: 0 }}>
                  {importError}
                </div>
              )}

              <div
                style={{
                  background: 'var(--bg-elevated)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 12,
                  padding: 16,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  flexWrap: 'wrap',
                }}
              >
                <div>
                  <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Database size={15} color="#38bdf8" /> Built-In M27 Calibration Class (NORMAL01)
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 3 }}>
                    Load 180 real Madden 27 prospects converted to spoiler-free scouting grades so you can inspect and tune your Elite / Starter / Sleeper buckets.
                  </div>
                </div>
                <button
                  className="btn btn-sm"
                  onClick={() => {
                    onLoadSampleClass();
                    onClose();
                  }}
                >
                  Load Test Class
                </button>
              </div>

              <div
                style={{
                  background: 'var(--bg-elevated)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 12,
                  padding: 16,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  flexWrap: 'wrap',
                }}
              >
                <div>
                  <div style={{ fontWeight: 700 }}>Export Current Class</div>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 3 }}>
                    Download your ranked Big Board as an Excel spreadsheet or JSON backup.
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    className="btn btn-sm"
                    onClick={() => exportToExcel(currentClassName, currentScoredProspects)}
                  >
                    <Download size={14} /> Export .xlsx
                  </button>
                  <button className="btn btn-sm" onClick={handleExportJson}>
                    <Download size={14} /> Export .json
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
