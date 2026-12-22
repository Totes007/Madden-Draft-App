import React, { useMemo, useState } from 'react';
import { Flame, Sparkles } from 'lucide-react';
import type {
  DraftStatus,
  FormulaSettings,
  Position,
  ScoredProspect,
  TeamNeed,
} from '../types/scouting';
import {
  DEFAULT_SKILL_WEIGHTS,
  getBenchmarks,
  getEffectivePhysicalWeights,
  POSITION_GROUPS,
} from '../lib/scoring';

interface PositionBoardsViewProps {
  prospects: ScoredProspect[];
  settings: FormulaSettings;
  teamNeeds: TeamNeed[];
  readOnly?: boolean;
  onSelectProspect: (p: ScoredProspect) => void;
  onSetDraftStatus: (id: string, status: DraftStatus) => void;
}

export const PositionBoardsView: React.FC<PositionBoardsViewProps> = ({
  prospects,
  settings,
  teamNeeds,
  readOnly,
  onSelectProspect,
  onSetDraftStatus,
}) => {
  const [selectedPos, setSelectedPos] = useState<Position>('CB');
  const [hideTaken, setHideTaken] = useState(false);

  const benchmarks = getBenchmarks().positions as Record<
    string,
    {
      countPerClass: number;
      normalAvgGrade: number;
      veryStrongAvgGrade: number;
      veryWeakAvgGrade: number;
      normalTopQuarterGrade: number;
      draftTiming: string;
    }
  >;

  const countByPos = useMemo(() => {
    const map: Partial<Record<Position, { total: number; avgGrade: number; elite: number }>> = {};
    for (const p of prospects) {
      const cur = map[p.pos] ?? { total: 0, avgGrade: 0, elite: 0 };
      cur.total += 1;
      cur.avgGrade += p.breakdown.grade;
      if (p.tier === 'Elite' || p.tier === 'Starter') cur.elite += 1;
      map[p.pos] = cur;
    }
    return map;
  }, [prospects]);

  const posProspects = useMemo(() => {
    return prospects
      .filter((p) => p.pos === selectedPos && (!hideTaken || p.drafted === 'N/A'))
      .sort((a, b) => a.posRank - b.posRank);
  }, [prospects, selectedPos, hideTaken]);

  const weights = settings.skillWeights[selectedPos] ?? DEFAULT_SKILL_WEIGHTS[selectedPos] ?? [];
  const bm = benchmarks[selectedPos];
  const need = teamNeeds.find((n) => n.pos === selectedPos);

  const posAvg =
    posProspects.length > 0
      ? posProspects.reduce((acc, p) => acc + p.breakdown.grade, 0) / posProspects.length
      : 0;

  const strengthLabel = useMemo(() => {
    if (!bm || posProspects.length === 0) return 'No data';
    const topSlice = posProspects.slice(0, Math.max(1, Math.ceil(posProspects.length / 3)));
    const topAvg = topSlice.reduce((a, b) => a + b.breakdown.grade, 0) / topSlice.length;
    if (topAvg >= bm.normalTopQuarterGrade + 3.5) return 'Strong Group';
    if (topAvg <= bm.normalTopQuarterGrade - 3.5) return 'Thin Group';
    return 'Normal Depth';
  }, [bm, posProspects]);

  return (
    <div className="pos-layout">
      <aside className="panel" style={{ padding: 14 }}>
        <div className="display-font" style={{ fontSize: 15, fontWeight: 700, marginBottom: 10, color: 'var(--text-secondary)' }}>
          Position Groups
        </div>
        {POSITION_GROUPS.map((group) => (
          <div key={group.label} style={{ marginBottom: 12 }}>
            <div style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--text-muted)', marginBottom: 4, paddingLeft: 6 }}>
              {group.label}
            </div>
            <div className="pos-group-list">
              {group.positions.map((pos) => {
                const info = countByPos[pos];
                const isNeed = teamNeeds.some((n) => n.pos === pos);
                return (
                  <button
                    key={pos}
                    className={`pos-btn ${selectedPos === pos ? 'active' : ''}`}
                    onClick={() => setSelectedPos(pos)}
                  >
                    <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span className="mono">{pos}</span>
                      {isNeed && <span style={{ width: 6, height: 6, borderRadius: 99, background: '#f59e0b' }} title="Team Need" />}
                    </span>
                    <span className="mono" style={{ fontSize: 11, opacity: 0.8 }}>
                      {info?.total ?? 0}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </aside>

      <div className="panel">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">
              <span className="pos-pill" style={{ fontSize: 14 }}>{selectedPos}</span>
              Position Board
              <span className={`badge ${strengthLabel === 'Strong Group' ? 'badge-elite' : strengthLabel === 'Thin Group' ? 'badge-need-high' : 'badge-starter'}`}>
                {strengthLabel}
              </span>
              {need && (
                <span className={`badge ${need.priority === 'High' ? 'badge-need-high' : 'badge-need-med'}`}>
                  {need.priority} Team Need
                </span>
              )}
            </h2>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 6, display: 'flex', gap: 14, flexWrap: 'wrap' }}>
              <span>Positional Value Bonus: <strong className="mono">+{settings.posBonuses[selectedPos] ?? 0}</strong></span>
              <span>Class Avg Grade: <strong className="mono">{posAvg.toFixed(1)}</strong></span>
              {bm && (
                <span>
                  Draft Strategy:{' '}
                  <strong style={{ color: bm.draftTiming === 'early' ? '#fbbf24' : bm.draftTiming === 'wait' ? '#34d399' : '#cbd5e1' }}>
                    {bm.draftTiming === 'early'
                      ? 'Target Early (drops off fast)'
                      : bm.draftTiming === 'wait'
                        ? 'Value Available Later'
                        : bm.draftTiming === 'undrafted'
                          ? 'Undrafted / Late'
                          : 'Balanced Across Rounds'}
                  </strong>
                </span>
              )}
            </div>
          </div>

          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: 12, color: 'var(--text-secondary)', cursor: 'pointer' }}>
            <input type="checkbox" checked={hideTaken} onChange={(e) => setHideTaken(e.target.checked)} />
            Hide Taken
          </label>
        </div>

        {/* Position-specific grading weights strip */}
        <div style={{ padding: '12px 18px', borderBottom: '1px solid var(--border-subtle)', background: 'rgba(255,255,255,0.015)', display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)', marginBottom: 6 }}>
              {selectedPos} Physical Weights ({settings.usePositionPhysicalWeights === false ? 'Uniform 1.0×' : 'Franchise-Smart'})
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {(selectedPos === 'QB'
                ? (['THP', 'SPD', 'ACC', 'AGI', 'COD', 'JMP', 'STR'] as const)
                : (['SPD', 'ACC', 'AGI', 'COD', 'JMP', 'STR'] as const)
              ).map((attr) => {
                const pw = getEffectivePhysicalWeights(selectedPos, settings);
                const val = pw[attr];
                return (
                  <div
                    key={attr}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                      padding: '3px 9px',
                      borderRadius: 6,
                      background: 'var(--bg-elevated)',
                      border: '1px solid var(--border-subtle)',
                      fontSize: 12,
                    }}
                  >
                    <span style={{ fontWeight: 700 }}>{attr}</span>
                    <span className="mono" style={{ color: val >= 1.4 ? '#34d399' : val >= 0.7 ? '#7dd3fc' : 'var(--text-muted)' }}>
                      {val}×
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div>
            <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)', marginBottom: 6 }}>
              {selectedPos} Weighted Skill Profile (M27 OVR-Regressed)
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {weights.map((w, idx) => {
                const eff = idx === 0 ? Number((w.weight * settings.awrBoost).toFixed(2)) : w.weight;
                return (
                  <div
                    key={w.attr}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                      padding: '3px 9px',
                      borderRadius: 6,
                      background: 'var(--bg-elevated)',
                      border: '1px solid var(--border-subtle)',
                      fontSize: 12,
                    }}
                  >
                    <span style={{ fontWeight: 700 }}>{w.attr}</span>
                    <span className="mono" style={{ color: eff >= 1.3 ? '#34d399' : eff >= 0.9 ? '#7dd3fc' : 'var(--text-muted)' }}>
                      {eff}×
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="table-wrap">
          <table className="board-table">
            <thead>
              <tr>
                <th>Pos Rk</th>
                <th>Ovr Rk</th>
                <th>Grade</th>
                <th>Prospect</th>
                <th>Tier</th>
                <th>Proj Rd</th>
                <th>{selectedPos === 'QB' ? 'THP / 40' : '40 / Bench'}</th>
                {weights.map((w) => (
                  <th key={w.attr} title={`Weight ${w.weight}x`}>
                    {w.attr}
                  </th>
                ))}
                {!readOnly && <th>Status</th>}
              </tr>
            </thead>
            <tbody>
              {posProspects.length === 0 ? (
                <tr>
                  <td colSpan={8 + weights.length} style={{ textAlign: 'center', padding: 34, color: 'var(--text-muted)' }}>
                    No {selectedPos} prospects scouted yet.
                  </td>
                </tr>
              ) : (
                posProspects.map((p) => {
                  const rowCls = p.drafted === 'Yes' ? 'row-taken' : p.drafted === 'Me' ? 'row-mine' : '';
                  return (
                    <tr key={p.id} className={rowCls} onClick={() => onSelectProspect(p)}>
                      <td className="mono" style={{ fontWeight: 700 }}>#{p.posRank}</td>
                      <td className="mono" style={{ color: 'var(--text-muted)' }}>#{p.overallRank}</td>
                      <td>
                        <span className={`grade-chip grade-${p.breakdown.letterGrade || 'C'}`}>
                          {p.breakdown.grade.toFixed(1)}
                        </span>
                      </td>
                      <td>
                        <div className="player-name">{p.name}</div>
                        <div className="player-meta">{p.age}y • {p.height} / {p.weight} lb</div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                          <span className={`badge badge-${p.tier.toLowerCase()}`}>{p.tier}</span>
                          {p.isSleeper && <span className="badge badge-sleeper"><Sparkles size={10} /></span>}
                          {p.breakdown.eliteCurveBonusPts >= 40 && <Flame size={12} color="#fbbf24" />}
                        </div>
                      </td>
                      <td className="mono">{p.round || '—'}</td>
                      <td className="mono" style={{ fontSize: 12 }}>
                        {selectedPos === 'QB'
                          ? `${p.thpTier || '—'} / ${p.forty ? p.forty.toFixed(2) + 's' : '—'}`
                          : `${p.forty ? p.forty.toFixed(2) + 's' : '—'} / ${p.bench ? p.bench + 'r' : '—'}`}
                      </td>
                      {weights.map((w, idx) => {
                        const letter = p.skills[idx] ?? '';
                        return (
                          <td key={w.attr}>
                            <span
                              className={`letter-pill grade-${letter || 'C'}`}
                              style={{ opacity: letter ? 1 : 0.25 }}
                            >
                              {letter || '—'}
                            </span>
                          </td>
                        );
                      })}
                      {!readOnly && (
                        <td onClick={(e) => e.stopPropagation()}>
                          <div className="draft-toggle">
                            <button className={p.drafted === 'N/A' ? 'active-avail' : ''} onClick={() => onSetDraftStatus(p.id, 'N/A')}>
                              Avail
                            </button>
                            <button className={p.drafted === 'Yes' ? 'active-taken' : ''} onClick={() => onSetDraftStatus(p.id, 'Yes')}>
                              Taken
                            </button>
                            <button className={p.drafted === 'Me' ? 'active-mine' : ''} onClick={() => onSetDraftStatus(p.id, 'Me')}>
                              Mine
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
