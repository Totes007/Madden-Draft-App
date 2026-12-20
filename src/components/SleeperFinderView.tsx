import React, { useMemo, useState } from 'react';
import { Flame, Sparkles, Target } from 'lucide-react';
import type { DraftStatus, Position, ScoredProspect, TeamNeed } from '../types/scouting';
import { ALL_POSITIONS } from '../lib/scoring';

interface SleeperFinderViewProps {
  prospects: ScoredProspect[];
  teamNeeds: TeamNeed[];
  readOnly?: boolean;
  onSelectProspect: (p: ScoredProspect) => void;
  onSetDraftStatus: (id: string, status: DraftStatus) => void;
}

export const SleeperFinderView: React.FC<SleeperFinderViewProps> = ({
  prospects,
  teamNeeds,
  readOnly,
  onSelectProspect,
  onSetDraftStatus,
}) => {
  const [posFilter, setPosFilter] = useState<Position | 'ALL'>('ALL');
  const [availOnly, setAvailOnly] = useState(true);

  const needSet = useMemo(() => new Set(teamNeeds.map((n) => n.pos)), [teamNeeds]);

  const sleepers = useMemo(() => {
    return prospects
      .filter((p) => {
        if (!p.isSleeper) return false;
        if (posFilter !== 'ALL' && p.pos !== posFilter) return false;
        if (availOnly && p.drafted !== 'N/A') return false;
        return true;
      })
      .sort((a, b) => b.sleeperScore - a.sleeperScore || b.breakdown.grade - a.breakdown.grade);
  }, [prospects, posFilter, availOnly]);

  return (
    <div className="panel">
      <div className="panel-header">
        <div>
          <h2 className="panel-title">
            <Sparkles size={18} color="#f59e0b" /> Sleeper Finder
            <span className="nav-count">{sleepers.length} gems</span>
          </h2>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4 }}>
            Flags prospects projected after Round 3 (3-4, Day 3, Undrafted) with strong custom Grades, elite physical combine curves, or A/B weighted skills.
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <select className="select" value={posFilter} onChange={(e) => setPosFilter(e.target.value as Position | 'ALL')}>
            <option value="ALL">All Positions</option>
            {ALL_POSITIONS.map((pos) => (
              <option key={pos} value={pos}>{pos}</option>
            ))}
          </select>
          <label style={{ fontSize: 12, color: 'var(--text-secondary)', display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
            <input type="checkbox" checked={availOnly} onChange={(e) => setAvailOnly(e.target.checked)} />
            Available Only
          </label>
        </div>
      </div>

      <div className="panel-body">
        {sleepers.length === 0 ? (
          <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>
            No sleepers match these filters. You can adjust Sleeper cutoffs in the History & Formula Lab tab.
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(330px, 1fr))', gap: 14 }}>
            {sleepers.map((p) => {
              const isNeed = needSet.has(p.pos);
              return (
                <div
                  key={p.id}
                  onClick={() => onSelectProspect(p)}
                  style={{
                    background: 'var(--bg-elevated)',
                    border: '1px solid var(--border-subtle)',
                    borderLeft: `3px solid ${p.breakdown.eliteCurveBonusPts >= 40 ? '#10b981' : '#f59e0b'}`,
                    borderRadius: 12,
                    padding: 15,
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 10,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <span className="pos-pill">{p.pos}</span>
                        <span className="badge badge-sleeper">Proj {p.round}</span>
                        {isNeed && (
                          <span className="badge badge-need-high">
                            <Target size={10} /> Need
                          </span>
                        )}
                      </div>
                      <div style={{ fontWeight: 700, fontSize: 16, marginTop: 6 }}>{p.name}</div>
                      <div className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                        Board #{p.overallRank} ({p.pos} #{p.posRank}) • {p.age}y • {p.height} / {p.weight} lb
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <span className={`grade-chip grade-${p.breakdown.letterGrade || 'C'}`} style={{ fontSize: 16 }}>
                        {p.breakdown.grade.toFixed(1)}
                      </span>
                      <div className="mono" style={{ fontSize: 11, color: '#34d399', marginTop: 3 }}>
                        {p.valueDelta > 0 ? `+${p.valueDelta} val` : `${p.valueDelta} val`}
                      </div>
                    </div>
                  </div>

                  {/* Why Flagged */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                    {p.sleeperReasons.map((reason) => (
                      <div
                        key={reason}
                        style={{
                          fontSize: 12,
                          color: '#fde68a',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 6,
                        }}
                      >
                        <Flame size={12} color="#f59e0b" style={{ flexShrink: 0 }} />
                        <span>{reason}</span>
                      </div>
                    ))}
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 6, borderTop: '1px solid var(--border-subtle)' }}>
                    <span className="mono" style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                      {p.forty ? `${p.forty.toFixed(2)}s 40` : 'No 40'} • {p.bench ? `${p.bench} reps` : 'No bench'}
                    </span>
                    {!readOnly && (
                      <div onClick={(e) => e.stopPropagation()} className="draft-toggle">
                        <button className={p.drafted === 'N/A' ? 'active-avail' : ''} onClick={() => onSetDraftStatus(p.id, 'N/A')}>Avail</button>
                        <button className={p.drafted === 'Yes' ? 'active-taken' : ''} onClick={() => onSetDraftStatus(p.id, 'Yes')}>Taken</button>
                        <button className={p.drafted === 'Me' ? 'active-mine' : ''} onClick={() => onSetDraftStatus(p.id, 'Me')}>Mine</button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
