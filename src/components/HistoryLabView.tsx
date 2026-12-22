import React, { useState } from 'react';
import {
  Archive,
  CheckCircle2,
  RotateCcw,
  Sliders,
  Trash2,
} from 'lucide-react';
import type {
  DraftClassDoc,
  FormulaSettings,
  PhysicalWeightProfile,
  Position,
  ProjectedRound,
  ScoredProspect,
} from '../types/scouting';
import {
  ALL_POSITIONS,
  createDefaultSettings,
  DEFAULT_PHYSICAL_WEIGHTS,
} from '../lib/scoring';

interface HistoryLabViewProps {
  savedClasses: DraftClassDoc[];
  activeClassId: string;
  activeClassName: string;
  prospects: ScoredProspect[];
  settings: FormulaSettings;
  isSignedIn: boolean;
  readOnly?: boolean;
  onSelectClass: (id: string) => void;
  onDeleteClass: (id: string) => void;
  onUpdateSettings: (next: FormulaSettings) => void;
  onUpdatePostDraft: (prospectId: string, ovr: number | null, note: string) => void;
  onSaveAsNewClass: () => void;
}

const LATE_ROUNDS: ProjectedRound[] = ['2-3', '3-4', 'DAY 3', 'UND'];

export const HistoryLabView: React.FC<HistoryLabViewProps> = ({
  savedClasses,
  activeClassId,
  activeClassName,
  prospects,
  settings,
  isSignedIn,
  readOnly,
  onSelectClass,
  onDeleteClass,
  onUpdateSettings,
  onUpdatePostDraft,
  onSaveAsNewClass,
}) => {
  const [editPhysPos, setEditPhysPos] = useState<Position>('CB');
  const myDrafted = prospects.filter((p) => p.drafted === 'Me');

  const activePhysRow: PhysicalWeightProfile =
    settings.physicalWeights?.[editPhysPos] ?? DEFAULT_PHYSICAL_WEIGHTS[editPhysPos];
  const activePhysRowTotal =
    activePhysRow.SPD +
    activePhysRow.ACC +
    activePhysRow.AGI +
    activePhysRow.COD +
    activePhysRow.JMP +
    activePhysRow.STR +
    (editPhysPos === 'QB' ? activePhysRow.THP : 0);

  const updatePhysicalWeight = (
    pos: Position,
    attr: keyof PhysicalWeightProfile,
    val: number
  ) => {
    const baseMap = settings.physicalWeights
      ? { ...settings.physicalWeights }
      : JSON.parse(JSON.stringify(DEFAULT_PHYSICAL_WEIGHTS));
    const curRow = baseMap[pos] ?? DEFAULT_PHYSICAL_WEIGHTS[pos];
    baseMap[pos] = { ...curRow, [attr]: Math.max(0, Math.min(4, Number.isFinite(val) ? val : 0)) };
    onUpdateSettings({ ...settings, physicalWeights: baseMap });
  };

  const toggleSleeperRound = (rd: ProjectedRound) => {
    const cur = settings.tierCutoffs.sleeperRounds;
    const next = cur.includes(rd) ? cur.filter((x) => x !== rd) : [...cur, rd];
    onUpdateSettings({
      ...settings,
      tierCutoffs: { ...settings.tierCutoffs, sleeperRounds: next },
    });
  };

  const updatePosBonus = (pos: Position, val: number) => {
    onUpdateSettings({
      ...settings,
      posBonuses: { ...settings.posBonuses, [pos]: val },
    });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Top Row: Saved Classes Archive + Post-Draft Outcome Tracker */}
      <div className="insights-grid">
        <div className="panel">
          <div className="panel-header">
            <h2 className="panel-title">
              <Archive size={17} color="#38bdf8" /> Saved Draft Classes
              <span className="nav-count">{savedClasses.length}</span>
            </h2>
            {!readOnly && (
              <button className="btn btn-primary btn-sm" onClick={onSaveAsNewClass}>
                Save Current Class
              </button>
            )}
          </div>
          <div className="panel-body">
            {!isSignedIn ? (
              <div style={{ fontSize: 13, color: 'var(--text-secondary)', padding: '12px 0' }}>
                Sign in with Google to save unlimited draft classes to your franchise archive, compare past seasons, and access your war room from any device.
              </div>
            ) : savedClasses.length === 0 ? (
              <div style={{ fontSize: 13, color: 'var(--text-muted)', padding: '12px 0' }}>
                No classes saved yet. Click <strong>Save Current Class</strong> to archive "{activeClassName}".
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {savedClasses.map((cls) => {
                  const isActive = cls.id === activeClassId;
                  const mine = cls.prospects.filter((p) => p.drafted === 'Me').length;
                  return (
                    <div
                      key={cls.id}
                      style={{
                        padding: '10px 12px',
                        borderRadius: 10,
                        background: isActive ? 'rgba(16, 185, 129, 0.1)' : 'var(--bg-elevated)',
                        border: `1px solid ${isActive ? 'rgba(16, 185, 129, 0.35)' : 'var(--border-subtle)'}`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 10,
                      }}
                    >
                      <div style={{ cursor: 'pointer', flex: 1 }} onClick={() => onSelectClass(cls.id)}>
                        <div style={{ fontWeight: 700, fontSize: 14 }}>
                          {cls.name} {isActive && <span className="badge badge-elite" style={{ marginLeft: 6 }}>Active</span>}
                        </div>
                        <div className="mono" style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
                          {cls.season} • {cls.prospects.length} prospects • {mine} drafted by you • Updated {cls.updatedAt.slice(0, 10)}
                        </div>
                      </div>
                      {!readOnly && (
                        <button
                          className="btn btn-ghost btn-xs"
                          onClick={() => onDeleteClass(cls.id)}
                          aria-label={`Delete ${cls.name}`}
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="panel">
          <div className="panel-header">
            <h2 className="panel-title">
              <CheckCircle2 size={17} color="#10b981" /> Post-Draft Pick Review
              <span className="nav-count">{myDrafted.length} picks</span>
            </h2>
          </div>
          <div className="panel-body">
            <p style={{ margin: '0 0 12px', fontSize: 12, color: 'var(--text-secondary)' }}>
              After your league draft finishes, log each pick's revealed starting OVR and outcome notes to see how well your pre-draft scouting Grade predicted hits.
            </p>
            {myDrafted.length === 0 ? (
              <div style={{ padding: 20, textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
                Mark prospects as <strong>Mine</strong> during Draft Day to track them here.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {myDrafted.map((p) => (
                  <div key={p.id} className="post-draft-row">
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 13 }}>
                        {p.name} <span className="pos-pill" style={{ marginLeft: 4 }}>{p.pos}</span>
                      </div>
                      <div className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                        Pre-Draft Grade: {p.breakdown.grade.toFixed(1)} (#{p.overallRank})
                      </div>
                    </div>
                    <input
                      className="input mono"
                      type="number"
                      min={40}
                      max={99}
                      disabled={readOnly}
                      placeholder="True OVR"
                      value={p.postDraftOvr ?? ''}
                      onChange={(e) =>
                        onUpdatePostDraft(
                          p.id,
                          e.target.value ? Number(e.target.value) : null,
                          p.postDraftNote ?? ''
                        )
                      }
                    />
                    <input
                      className="input"
                      disabled={readOnly}
                      placeholder="Outcome note (e.g. Yr 2 Starter)"
                      value={p.postDraftNote ?? ''}
                      onChange={(e) =>
                        onUpdatePostDraft(p.id, p.postDraftOvr ?? null, e.target.value)
                      }
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Formula & Tier Calibration Lab */}
      <div className="panel">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">
              <Sliders size={17} color="#f59e0b" /> Tier Cutoffs & Scoring Formula Calibration
            </h2>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4 }}>
              Adjust tier thresholds, elite speed/strength curves, AWR boost, and positional bonuses—the entire Big Board re-grades instantly.
            </div>
          </div>
          {!readOnly && (
            <button
              className="btn btn-sm"
              onClick={() => onUpdateSettings(createDefaultSettings())}
            >
              <RotateCcw size={13} /> Reset to M27 Sheet Defaults
            </button>
          )}
        </div>

        <div className="panel-body" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Tier & Sleeper Thresholds */}
          <div>
            <h3 className="display-font" style={{ margin: '0 0 10px', fontSize: 15, color: 'var(--text-secondary)' }}>
              Tier & Sleeper Thresholds
            </h3>
            <div className="form-grid">
              <div className="field">
                <label>Elite Min Grade (Current: {settings.tierCutoffs.elite})</label>
                <input
                  type="range"
                  min={80}
                  max={97}
                  step={0.5}
                  disabled={readOnly}
                  value={settings.tierCutoffs.elite}
                  onChange={(e) =>
                    onUpdateSettings({
                      ...settings,
                      tierCutoffs: { ...settings.tierCutoffs, elite: Number(e.target.value) },
                    })
                  }
                />
              </div>
              <div className="field">
                <label>Starter Min Grade (Current: {settings.tierCutoffs.starter})</label>
                <input
                  type="range"
                  min={65}
                  max={89}
                  step={0.5}
                  disabled={readOnly}
                  value={settings.tierCutoffs.starter}
                  onChange={(e) =>
                    onUpdateSettings({
                      ...settings,
                      tierCutoffs: { ...settings.tierCutoffs, starter: Number(e.target.value) },
                    })
                  }
                />
              </div>
              <div className="field">
                <label>Sleeper Min Grade (Current: {settings.tierCutoffs.sleeperMinGrade})</label>
                <input
                  type="range"
                  min={55}
                  max={85}
                  step={0.5}
                  disabled={readOnly}
                  value={settings.tierCutoffs.sleeperMinGrade}
                  onChange={(e) =>
                    onUpdateSettings({
                      ...settings,
                      tierCutoffs: { ...settings.tierCutoffs, sleeperMinGrade: Number(e.target.value) },
                    })
                  }
                />
              </div>
              <div className="field">
                <label>Sleeper Eligible Rounds</label>
                <div className="pill-group">
                  {LATE_ROUNDS.map((rd) => (
                    <button
                      key={rd}
                      type="button"
                      disabled={readOnly}
                      className={`pill-opt ${settings.tierCutoffs.sleeperRounds.includes(rd) ? 'selected' : ''}`}
                      onClick={() => toggleSleeperRound(rd)}
                    >
                      {rd}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Elite Curve & AWR Boost */}
          <div>
            <h3 className="display-font" style={{ margin: '0 0 10px', fontSize: 15, color: 'var(--text-secondary)' }}>
              Elite Combine Curve & AWR Boost (Matches Skill Weights C3:C6)
            </h3>
            <div className="form-grid">
              <div className="field">
                <label>AWR Boost Multiplier (1.00 = Off)</label>
                <input
                  className="input mono"
                  type="number"
                  step={0.1}
                  min={0.5}
                  max={3}
                  disabled={readOnly}
                  value={settings.awrBoost}
                  onChange={(e) => onUpdateSettings({ ...settings, awrBoost: Number(e.target.value) || 1 })}
                />
              </div>
              <div className="field">
                <label>Elite Curve Starts At (Default: 90)</label>
                <input
                  className="input mono"
                  type="number"
                  min={80}
                  max={98}
                  disabled={readOnly}
                  value={settings.eliteStart}
                  onChange={(e) => onUpdateSettings({ ...settings, eliteStart: Number(e.target.value) || 90 })}
                />
              </div>
              <div className="field">
                <label>Linear Bonus / Pt Above Start (15)</label>
                <input
                  className="input mono"
                  type="number"
                  min={0}
                  max={50}
                  disabled={readOnly}
                  value={settings.eliteLinear}
                  onChange={(e) => onUpdateSettings({ ...settings, eliteLinear: Number(e.target.value) })}
                />
              </div>
              <div className="field">
                <label>Squared Acceleration (Default: 1)</label>
                <input
                  className="input mono"
                  type="number"
                  step={0.25}
                  min={0}
                  max={5}
                  disabled={readOnly}
                  value={settings.eliteAccel}
                  onChange={(e) => onUpdateSettings({ ...settings, eliteAccel: Number(e.target.value) })}
                />
              </div>
            </div>
          </div>

          {/* Position-Weighted Physicals Toggle & Editor */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', marginBottom: 10 }}>
              <h3 className="display-font" style={{ margin: 0, fontSize: 15, color: 'var(--text-secondary)' }}>
                Per-Position Physical Weights (SPD / ACC / AGI / COD / JMP / STR{editPhysPos === 'QB' ? ' / THP' : ''})
              </h3>
              <div className="draft-toggle">
                <button
                  type="button"
                  disabled={readOnly}
                  className={settings.usePositionPhysicalWeights !== false ? 'active-mine' : ''}
                  onClick={() => onUpdateSettings({ ...settings, usePositionPhysicalWeights: true })}
                >
                  Position-Weighted
                </button>
                <button
                  type="button"
                  disabled={readOnly}
                  className={settings.usePositionPhysicalWeights === false ? 'active-avail' : ''}
                  onClick={() => onUpdateSettings({ ...settings, usePositionPhysicalWeights: false })}
                >
                  Uniform (Original Sheet)
                </button>
              </div>
            </div>

            {settings.usePositionPhysicalWeights !== false && (
              <div style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)', borderRadius: 10, padding: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 12 }}>
                  <label style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-secondary)' }}>Edit Position:</label>
                  <select
                    className="select"
                    value={editPhysPos}
                    onChange={(e) => setEditPhysPos(e.target.value as Position)}
                  >
                    {ALL_POSITIONS.map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                  <span className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                    Row total: {activePhysRowTotal.toFixed(2)} (target 6.00)
                  </span>
                </div>
                <div className="form-grid">
                  {(editPhysPos === 'QB'
                    ? (['THP', 'SPD', 'ACC', 'AGI', 'COD', 'JMP', 'STR'] as const)
                    : (['SPD', 'ACC', 'AGI', 'COD', 'JMP', 'STR'] as const)
                  ).map((attr) => (
                    <div key={attr} className="field">
                      <label>{attr} Weight</label>
                      <input
                        className="input mono"
                        type="number"
                        step={0.05}
                        min={0}
                        max={4}
                        disabled={readOnly}
                        value={activePhysRow[attr]}
                        onChange={(e) => updatePhysicalWeight(editPhysPos, attr, Number(e.target.value))}
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Positional Value Bonuses */}
          <div>
            <h3 className="display-font" style={{ margin: '0 0 10px', fontSize: 15, color: 'var(--text-secondary)' }}>
              Positional Value Bonuses (Matches Lookup AP2:AR19)
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(118px, 1fr))', gap: 8 }}>
              {ALL_POSITIONS.map((pos) => (
                <div
                  key={pos}
                  style={{
                    background: 'var(--bg-elevated)',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: 8,
                    padding: '6px 8px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 6,
                  }}
                >
                  <span className="mono" style={{ fontSize: 12, fontWeight: 700 }}>{pos}</span>
                  <input
                    className="input mono"
                    type="number"
                    step={0.25}
                    min={0}
                    max={5}
                    disabled={readOnly}
                    style={{ width: 58, padding: '3px 6px', fontSize: 12 }}
                    value={settings.posBonuses[pos] ?? 0}
                    onChange={(e) => updatePosBonus(pos, Number(e.target.value))}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
