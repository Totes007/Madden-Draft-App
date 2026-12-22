import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Edit3,
  Flame,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type { DraftClassDoc, DraftStatus, FormulaSettings, ScoredProspect } from '../types/scouting';
import { findSimilarHistoricalComps, getEffectivePhysicalWeights } from '../lib/scoring';

interface ProspectDrawerProps {
  prospect: ScoredProspect | null;
  settings: FormulaSettings;
  savedClasses?: DraftClassDoc[];
  activeClassId?: string;
  readOnly?: boolean;
  onClose: () => void;
  onSetDraftStatus: (id: string, status: DraftStatus) => void;
  onSaveNotes: (id: string, notes: string) => void;
  onEditProspect: (p: ScoredProspect) => void;
  onDeleteProspect: (id: string) => void;
}

export const ProspectDrawer: React.FC<ProspectDrawerProps> = ({
  prospect,
  settings,
  savedClasses = [],
  activeClassId,
  readOnly,
  onClose,
  onSetDraftStatus,
  onSaveNotes,
  onEditProspect,
  onDeleteProspect,
}) => {
  const [notes, setNotes] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (prospect) {
      setNotes(prospect.notes || '');
      setSavedNotice(false);
    }
  }, [prospect]);

  const comps = useMemo(() => {
    if (!prospect) return [];
    return findSimilarHistoricalComps(prospect, settings, savedClasses, activeClassId, 4);
  }, [prospect, settings, savedClasses, activeClassId]);

  if (!prospect) return null;

  const b = prospect.breakdown;
  const pw = getEffectivePhysicalWeights(prospect.pos, settings);

  const physBars = [
    { label: 'Speed', weight: pw.SPD, val: b.estSpd, tier: prospect.spdTier, raw: prospect.forty ? `${prospect.forty.toFixed(2)}s 40` : '' },
    { label: 'Accel', weight: pw.ACC, val: b.estAcc, tier: prospect.accTier, raw: prospect.threeCone ? `${prospect.threeCone.toFixed(2)}s 3C` : '' },
    { label: 'Agility', weight: pw.AGI, val: b.estAgi, tier: prospect.agiTier, raw: prospect.shuttle ? `${prospect.shuttle.toFixed(2)}s Sht` : '' },
    { label: 'Strength', weight: pw.STR, val: b.estStr, tier: prospect.strTier, raw: prospect.bench ? `${prospect.bench} reps` : '' },
    { label: 'Jumping', weight: pw.JMP, val: b.estJmp, tier: prospect.jmpTier, raw: prospect.vert ? `${prospect.vert}" vert` : '' },
  ];

  const breakdownRows = [
    { label: 'Age Value', pts: b.agePts, max: 100, color: '#38bdf8' },
    { label: 'Size / Weight', pts: b.weightPts, max: 105, color: '#38bdf8' },
    { label: 'Proj Round', pts: b.roundPts, max: 100, color: '#94a3b8' },
    { label: 'Physical Tiers (6)', pts: b.physTiersPts, max: 600, color: '#10b981' },
    { label: 'Combine Base (5)', pts: b.combineBasePts, max: 495, color: '#10b981' },
    { label: 'Elite Curve Bonus', pts: b.eliteCurveBonusPts, max: 300, color: '#f59e0b' },
    { label: 'Weighted Skills (7)', pts: b.skillsWeightedPts, max: 700, color: '#38bdf8' },
    ...(prospect.pos === 'QB' ? [{ label: 'QB Throw Power', pts: b.qbThpPts, max: 420, color: '#f59e0b' }] : []),
  ];

  const handleSaveNotes = () => {
    onSaveNotes(prospect.id, notes);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 1800);
  };

  return (
    <div className="backdrop" onClick={onClose}>
      <aside className="drawer" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-header">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span className="pos-pill" style={{ fontSize: 13 }}>{prospect.pos}</span>
              <span className={`badge badge-${prospect.tier.toLowerCase()}`}>{prospect.tier}</span>
              {prospect.isSleeper && (
                <span className="badge badge-sleeper">
                  <Sparkles size={11} /> Sleeper
                </span>
              )}
              <span className="mono" style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                #{prospect.overallRank} Overall • {prospect.pos} #{prospect.posRank}
              </span>
            </div>
            <h2 className="display-font" style={{ margin: '8px 0 4px', fontSize: 28, fontWeight: 800, lineHeight: 1.05 }}>
              {prospect.name}
            </h2>
            <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
              Age {prospect.age} • {prospect.height} • {prospect.weight} lbs • Projected: <strong>{prospect.round || 'Unprojected'}</strong>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ textAlign: 'right' }}>
              <span className={`grade-chip grade-${b.letterGrade || 'C'}`} style={{ fontSize: 20, padding: '6px 12px' }}>
                {b.grade.toFixed(1)}
              </span>
              <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 3 }}>SCOUT GRADE</div>
            </div>
            <button className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Close prospect card">
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="drawer-body">
          {/* Quick Draft Actions */}
          {!readOnly && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
              <div className="draft-toggle">
                <button className={prospect.drafted === 'N/A' ? 'active-avail' : ''} onClick={() => onSetDraftStatus(prospect.id, 'N/A')}>
                  Available
                </button>
                <button className={prospect.drafted === 'Yes' ? 'active-taken' : ''} onClick={() => onSetDraftStatus(prospect.id, 'Yes')}>
                  Mark Taken
                </button>
                <button className={prospect.drafted === 'Me' ? 'active-mine' : ''} onClick={() => onSetDraftStatus(prospect.id, 'Me')}>
                  Drafted By Me
                </button>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="btn btn-sm" onClick={() => onEditProspect(prospect)}>
                  <Edit3 size={13} /> Edit
                </button>
                <button
                  className="btn btn-danger btn-sm"
                  onClick={() => {
                    onDeleteProspect(prospect.id);
                    onClose();
                  }}
                >
                  <Trash2 size={13} /> Remove
                </button>
              </div>
            </div>
          )}

          {/* Sleeper Callout */}
          {prospect.isSleeper && prospect.sleeperReasons.length > 0 && (
            <div className="status-banner warn" style={{ marginBottom: 0 }}>
              <div>
                <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Sparkles size={14} /> Sleeper Radar Match (Value Delta: {prospect.valueDelta > 0 ? `+${prospect.valueDelta}` : prospect.valueDelta})
                </div>
                <div style={{ fontSize: 12, marginTop: 3 }}>
                  {prospect.sleeperReasons.join(' • ')}
                </div>
              </div>
            </div>
          )}

          {/* Key Physical Attributes as Bars */}
          <section>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, gap: 8, flexWrap: 'wrap' }}>
              <h3 className="display-font" style={{ margin: 0, fontSize: 16 }}>
                Physical Profile ({prospect.pos} Weighted)
              </h3>
              {prospect.pos === 'QB' && prospect.thpTier && (
                <span className="badge badge-sleeper">
                  THP ({pw.THP}×): {prospect.thpTier} ({b.thpRange})
                </span>
              )}
            </div>
            {physBars.map((bar) => {
              const pct = Math.max(8, Math.min(100, bar.val || 0));
              const fillColor = bar.val >= 91 ? '#10b981' : bar.val >= 82 ? '#38bdf8' : bar.val >= 72 ? '#f59e0b' : '#64748b';
              return (
                <div key={bar.label} className="bar-row">
                  <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)' }}>
                    {bar.label}{' '}
                    <span className="mono" style={{ fontSize: 10, color: bar.weight >= 1.3 ? '#34d399' : bar.weight <= 0.4 ? 'var(--text-muted)' : '#7dd3fc' }}>
                      {bar.weight}×
                    </span>
                  </span>
                  <div className="bar-track">
                    <div className="bar-fill" style={{ width: `${pct}%`, background: fillColor }} />
                  </div>
                  <span className="mono" style={{ fontSize: 12, fontWeight: 700, textAlign: 'right' }}>
                    {bar.val || '—'}
                  </span>
                  <span className={`tier-word ${bar.tier}`} style={{ textAlign: 'right', fontSize: 11 }}>
                    {bar.tier || bar.raw || '—'}
                  </span>
                </div>
              );
            })}
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 8, fontSize: 12, color: 'var(--text-muted)' }}>
              <span>COD ({pw.COD}×): <strong className={`tier-word ${prospect.codTier}`}>{prospect.codTier || '—'}</strong></span>
              {prospect.forty && <span>40-Yd: <strong className="mono">{prospect.forty.toFixed(2)}s</strong></span>}
              {prospect.bench && <span>Bench: <strong className="mono">{prospect.bench} reps</strong></span>}
              {prospect.threeCone && <span>3-Cone: <strong className="mono">{prospect.threeCone.toFixed(2)}s</strong></span>}
              {prospect.shuttle && <span>Shuttle: <strong className="mono">{prospect.shuttle.toFixed(2)}s</strong></span>}
              {prospect.vert && <span>Vert: <strong className="mono">{prospect.vert}"</strong></span>}
            </div>
          </section>

          {/* Position-Specific Weighted Skills */}
          <section>
            <h3 className="display-font" style={{ margin: '0 0 10px', fontSize: 16 }}>
              {prospect.pos} Weighted Skill Grades
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: 8 }}>
              {b.skillDetails.map((sd) => (
                <div
                  key={sd.label}
                  style={{
                    background: 'var(--bg-elevated)',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: 8,
                    padding: '8px 10px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 12 }}>{sd.label}</div>
                    <div className="mono" style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                      {sd.weight}× ({sd.points > 0 ? `+${sd.points}` : sd.points})
                    </div>
                  </div>
                  <span className={`letter-pill grade-${sd.letter || 'C'}`}>{sd.letter || '—'}</span>
                </div>
              ))}
            </div>
          </section>

          {/* Why He's Ranked Here (Score Breakdown) */}
          <section>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <h3 className="display-font" style={{ margin: 0, fontSize: 16 }}>Why He's Ranked #{prospect.overallRank}</h3>
              <span className="mono" style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                Raw {b.rawScore.toFixed(2)} (Pos Bonus +{b.posBonus})
              </span>
            </div>
            <div style={{ background: 'var(--bg-elevated)', borderRadius: 10, padding: 12, border: '1px solid var(--border-subtle)' }}>
              {breakdownRows.map((row) => {
                const isNeg = row.pts < 0;
                const width = Math.min(100, Math.max(4, Math.abs(row.pts) / row.max * 100));
                return (
                  <div key={row.label} className="breakdown-row">
                    <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{row.label}</span>
                    <div className="bar-track">
                      <div className="bar-fill" style={{ width: `${width}%`, background: isNeg ? '#ef4444' : row.color }} />
                    </div>
                    <span className="mono" style={{ fontSize: 12, textAlign: 'right', color: isNeg ? '#f87171' : 'var(--text-primary)' }}>
                      {row.pts > 0 ? `+${Math.round(row.pts)}` : Math.round(row.pts)}
                    </span>
                  </div>
                );
              })}
              {b.eliteCurveBonusPts > 0 && (
                <div style={{ marginTop: 8, fontSize: 12, color: '#fbbf24', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Flame size={13} /> Elite speed/strength curve added +{Math.round(b.eliteCurveBonusPts)} weighted bonus points before dividing by {b.divisor}.
                </div>
              )}
            </div>
          </section>

          {/* Historical Comps */}
          <section>
            <h3 className="display-font" style={{ margin: '0 0 6px', fontSize: 16 }}>
              Similar Past {prospect.pos} Prospects (3,770-Player M27 Pool)
            </h3>
            <p style={{ margin: '0 0 10px', fontSize: 12, color: 'var(--text-muted)' }}>
              Matched using {prospect.pos}-specific physical weights, all 7 weighted skills, size, and Grade across 10 Normal M27 classes + your logged franchise history.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {comps.map((c) => (
                <div key={`${c.name}-${c.classTag}`} className="comp-card">
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 13, display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      <span>{c.name}</span>
                      <span style={{ fontWeight: 500, fontSize: 11, color: 'var(--text-muted)' }}>
                        ({c.classTag} • Proj {c.round})
                      </span>
                      {c.source === 'Your Franchise' && (
                        <span className="badge badge-elite">Your Franchise</span>
                      )}
                    </div>
                    <div className="mono" style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 2 }}>
                      {prospect.pos === 'QB'
                        ? `${c.thp ? `${c.thp} THP • ` : ''}${c.forty.toFixed(2)}s 40 • ${c.height}/${c.weight} • Grade ${c.grade}`
                        : `${c.forty.toFixed(2)}s 40 • ${c.bench}r bench • ${c.height}/${c.weight} • Grade ${c.grade}`}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div className="badge badge-starter">{c.similarity}% Match</div>
                    <div className="mono" style={{ fontSize: 11, color: '#34d399', marginTop: 3 }}>
                      Turned out: {c.trueOvr} OVR
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Scouting Notes */}
          <section>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <h3 className="display-font" style={{ margin: 0, fontSize: 16 }}>Scouting Notes</h3>
              {savedNotice && (
                <span style={{ fontSize: 12, color: '#34d399', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <Check size={13} /> Saved
                </span>
              )}
            </div>
            <textarea
              className="textarea"
              rows={3}
              style={{ width: '100%', resize: 'vertical' }}
              placeholder="Scheme fit, red flags, target round, trade-up note..."
              value={notes}
              disabled={readOnly}
              onChange={(e) => setNotes(e.target.value)}
            />
            {!readOnly && (
              <div style={{ marginTop: 8, display: 'flex', justifyContent: 'flex-end' }}>
                <button className="btn btn-primary btn-sm" onClick={handleSaveNotes}>
                  Save Note
                </button>
              </div>
            )}
          </section>
        </div>
      </aside>
    </div>
  );
};
