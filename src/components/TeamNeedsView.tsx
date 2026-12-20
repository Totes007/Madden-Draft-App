import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Plus,
  Sparkles,
  Target,
  Trash2,
  Trophy,
  Wand2,
} from 'lucide-react';
import type {
  DraftPick,
  NeedPriority,
  Position,
  ScoredProspect,
  TeamNeed,
} from '../types/scouting';
import { POSITION_GROUPS } from '../lib/scoring';

interface TeamNeedsViewProps {
  prospects: ScoredProspect[];
  teamNeeds: TeamNeed[];
  myPicks: DraftPick[];
  readOnly?: boolean;
  onSelectProspect: (p: ScoredProspect) => void;
  onUpdateNeeds: (needs: TeamNeed[]) => void;
  onUpdatePicks: (picks: DraftPick[]) => void;
}

const PRIORITY_ORDER: Record<NeedPriority, number> = { High: 3, Medium: 2, Low: 1 };

export const TeamNeedsView: React.FC<TeamNeedsViewProps> = ({
  prospects,
  teamNeeds,
  myPicks,
  readOnly,
  onSelectProspect,
  onUpdateNeeds,
  onUpdatePicks,
}) => {
  const [slotSeed, setSlotSeed] = useState(14);
  const [newPickRound, setNewPickRound] = useState(1);
  const [newPickNumber, setNewPickNumber] = useState(14);
  const [newPickNote, setNewPickNote] = useState('');

  const needMap = useMemo(() => {
    const m = new Map<Position, TeamNeed>();
    for (const n of teamNeeds) m.set(n.pos, n);
    return m;
  }, [teamNeeds]);

  const sortedPicks = useMemo(
    () => [...myPicks].sort((a, b) => a.round - b.round || a.pickNumber - b.pickNumber),
    [myPicks]
  );

  const available = useMemo(() => prospects.filter((p) => p.drafted === 'N/A'), [prospects]);

  const setPositionPriority = (pos: Position, priority: NeedPriority | 'None') => {
    if (readOnly) return;
    const existing = needMap.get(pos);
    const rest = teamNeeds.filter((n) => n.pos !== pos);
    if (priority === 'None') {
      onUpdateNeeds(rest);
    } else {
      onUpdateNeeds([...rest, { pos, priority, note: existing?.note ?? '' }]);
    }
  };

  const updateNeedNote = (pos: Position, note: string) => {
    if (readOnly) return;
    onUpdateNeeds(teamNeeds.map((n) => (n.pos === pos ? { ...n, note } : n)));
  };

  const handleGenerateStandardPicks = () => {
    if (readOnly) return;
    const slot = Math.max(1, Math.min(32, Math.round(slotSeed) || 14));
    const generated: DraftPick[] = [1, 2, 3, 4, 5, 6, 7].map((rd) => {
      const pickNum = (rd - 1) * 32 + slot;
      return {
        id: `pk_${rd}_${pickNum}_${Date.now().toString(36)}`,
        round: rd,
        pickNumber: pickNum,
        label: `Rd ${rd} • Pick ${pickNum}`,
        prospectId: null,
      };
    });
    onUpdatePicks(generated);
  };

  const handleAddSinglePick = (e: React.FormEvent) => {
    e.preventDefault();
    if (readOnly) return;
    const rd = Math.max(1, Math.min(7, newPickRound));
    const num = Math.max(1, Math.min(262, newPickNumber));
    const suffix = newPickNote.trim() ? ` (${newPickNote.trim()})` : '';
    const next: DraftPick = {
      id: `pk_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      round: rd,
      pickNumber: num,
      label: `Rd ${rd} • Pick ${num}${suffix}`,
      prospectId: null,
    };
    onUpdatePicks([...myPicks, next]);
    setNewPickNote('');
    setNewPickRound((r) => Math.min(7, r + 1));
    setNewPickNumber((p) => Math.min(256, p + 32));
  };

  const targetsByNeed = useMemo(() => {
    const sortedNeeds = [...teamNeeds].sort(
      (a, b) => PRIORITY_ORDER[b.priority] - PRIORITY_ORDER[a.priority]
    );
    return sortedNeeds.map((need) => {
      const matches = available
        .filter((p) => p.pos === need.pos)
        .sort((a, b) => b.breakdown.grade - a.breakdown.grade)
        .slice(0, 3);
      return { need, matches };
    });
  }, [teamNeeds, available]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Top 2-Column Layout: Roster Needs Grid + My Draft Picks */}
      <div className="two-col-layout" style={{ gridTemplateColumns: 'minmax(0, 1.35fr) minmax(340px, 1fr)' }}>
        {/* Left: Interactive Team Needs Matrix */}
        <div className="panel">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">
                <Target size={18} color="#f59e0b" /> Team Needs & Roster Gaps
                <span className="nav-count">{teamNeeds.length} active</span>
              </h2>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4 }}>
                Set priority levels by position—matching prospects automatically highlight across the Big Board, Position Boards, Sleeper Finder, and Draft Day Mode.
              </div>
            </div>
            {!readOnly && teamNeeds.length > 0 && (
              <button className="btn btn-ghost btn-xs" onClick={() => onUpdateNeeds([])}>
                Clear All
              </button>
            )}
          </div>

          <div className="panel-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {POSITION_GROUPS.map((group) => (
              <div key={group.label}>
                <div
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.07em',
                    color: 'var(--text-muted)',
                    marginBottom: 8,
                  }}
                >
                  {group.label}
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(175px, 1fr))', gap: 8 }}>
                  {group.positions.map((pos) => {
                    const activeNeed = needMap.get(pos);
                    const prio = activeNeed?.priority ?? 'None';
                    const borderColor =
                      prio === 'High'
                        ? 'rgba(239, 68, 68, 0.5)'
                        : prio === 'Medium'
                          ? 'rgba(245, 158, 11, 0.45)'
                          : prio === 'Low'
                            ? 'rgba(56, 189, 248, 0.4)'
                            : 'var(--border-subtle)';
                    const bg =
                      prio === 'High'
                        ? 'rgba(239, 68, 68, 0.08)'
                        : prio === 'Medium'
                          ? 'rgba(245, 158, 11, 0.07)'
                          : prio === 'Low'
                            ? 'rgba(56, 189, 248, 0.06)'
                            : 'var(--bg-elevated)';
                    return (
                      <div
                        key={pos}
                        style={{
                          background: bg,
                          border: `1px solid ${borderColor}`,
                          borderRadius: 9,
                          padding: '9px 10px',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 7,
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span className="pos-pill">{pos}</span>
                          {prio !== 'None' && (
                            <span
                              className={`badge ${
                                prio === 'High'
                                  ? 'badge-need-high'
                                  : prio === 'Medium'
                                    ? 'badge-need-med'
                                    : 'badge-need-low'
                              }`}
                            >
                              {prio}
                            </span>
                          )}
                        </div>

                        {!readOnly && (
                          <div className="draft-toggle" style={{ width: '100%' }}>
                            {(['None', 'Low', 'Medium', 'High'] as const).map((level) => {
                              const selected = prio === level;
                              const cls = selected
                                ? level === 'High'
                                  ? 'active-taken'
                                  : level === 'Medium'
                                    ? 'active-avail'
                                    : level === 'Low'
                                      ? 'active-mine'
                                      : 'active-avail'
                                : '';
                              return (
                                <button
                                  key={level}
                                  type="button"
                                  className={cls}
                                  style={{
                                    flex: 1,
                                    padding: '4px 3px',
                                    ...(selected && level === 'Medium'
                                      ? { background: 'rgba(245, 158, 11, 0.28)', color: '#fcd34d' }
                                      : selected && level === 'Low'
                                        ? { background: 'rgba(56, 189, 248, 0.25)', color: '#7dd3fc' }
                                        : {}),
                                  }}
                                  onClick={() => setPositionPriority(pos, level)}
                                >
                                  {level === 'None' ? 'Off' : level === 'Medium' ? 'Med' : level}
                                </button>
                              );
                            })}
                          </div>
                        )}

                        {activeNeed && (
                          <input
                            className="input"
                            style={{ padding: '4px 7px', fontSize: 11 }}
                            disabled={readOnly}
                            placeholder="Roster note (e.g. CB2 speed)"
                            value={activeNeed.note}
                            onChange={(e) => updateNeedNote(pos, e.target.value)}
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right: My Draft Picks Manager */}
        <div className="panel">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">
                <Trophy size={18} color="#10b981" /> My Draft Picks
                <span className="nav-count">{sortedPicks.length} picks</span>
              </h2>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4 }}>
                Set your draft slot for all 7 rounds at once, or add individual traded picks.
              </div>
            </div>
            {!readOnly && sortedPicks.length > 0 && (
              <button className="btn btn-ghost btn-xs" onClick={() => onUpdatePicks([])}>
                Clear All
              </button>
            )}
          </div>

          <div className="panel-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* Quick 7-Round Generator */}
            {!readOnly && (
              <div
                style={{
                  background: 'var(--bg-elevated)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 10,
                  padding: 12,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                }}
              >
                <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#7dd3fc' }}>
                  Quick Setup: Standard 7-Round Picks
                </div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                  <label style={{ fontSize: 12, color: 'var(--text-secondary)' }}>My Draft Slot (1–32):</label>
                  <input
                    id="draft-slot-seed"
                    className="input mono"
                    type="number"
                    min={1}
                    max={32}
                    style={{ width: 72 }}
                    value={slotSeed}
                    onChange={(e) => setSlotSeed(Number(e.target.value))}
                  />
                  <button
                    id="generate-7rd-picks-btn"
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={handleGenerateStandardPicks}
                  >
                    <Wand2 size={14} /> Generate Rds 1–7
                  </button>
                </div>
              </div>
            )}

            {/* Add Single / Traded Pick */}
            {!readOnly && (
              <form
                onSubmit={handleAddSinglePick}
                style={{
                  background: 'var(--bg-elevated)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 10,
                  padding: 12,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                }}
              >
                <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-secondary)' }}>
                  Add Pick (Including Traded Picks)
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '90px 90px 1fr auto', gap: 6 }}>
                  <select
                    className="select"
                    value={newPickRound}
                    onChange={(e) => setNewPickRound(Number(e.target.value))}
                  >
                    {[1, 2, 3, 4, 5, 6, 7].map((r) => (
                      <option key={r} value={r}>Rd {r}</option>
                    ))}
                  </select>
                  <input
                    className="input mono"
                    type="number"
                    min={1}
                    max={262}
                    placeholder="Pick #"
                    value={newPickNumber}
                    onChange={(e) => setNewPickNumber(Number(e.target.value))}
                  />
                  <input
                    className="input"
                    placeholder="Note (e.g. via CHI)"
                    value={newPickNote}
                    onChange={(e) => setNewPickNote(e.target.value)}
                  />
                  <button type="submit" className="btn btn-primary btn-sm">
                    <Plus size={14} /> Add
                  </button>
                </div>
              </form>
            )}

            {/* Picks List with Recommended Target Around Slot */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {sortedPicks.length === 0 ? (
                <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
                  No draft picks added yet. Enter your draft slot above to generate Rounds 1–7, or add picks manually.
                </div>
              ) : (
                sortedPicks.map((pk) => {
                  const drafted = pk.prospectId ? prospects.find((p) => p.id === pk.prospectId) : null;
                  // Suggest top available need prospect near or after this pick slot
                  const suggested = !drafted
                    ? available.find(
                        (p) => needMap.has(p.pos) && (p.projRank ?? p.overallRank) >= pk.pickNumber - 12
                      ) ?? available.find((p) => needMap.has(p.pos))
                    : null;

                  return (
                    <div
                      key={pk.id}
                      style={{
                        padding: '10px 12px',
                        borderRadius: 10,
                        background: drafted ? 'rgba(16, 185, 129, 0.1)' : 'var(--bg-elevated)',
                        border: `1px solid ${drafted ? 'rgba(16, 185, 129, 0.35)' : 'var(--border-subtle)'}`,
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 10,
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div className="mono" style={{ fontWeight: 700, fontSize: 13, color: drafted ? '#34d399' : 'var(--text-primary)' }}>
                          {pk.label}
                        </div>
                        {drafted ? (
                          <div
                            style={{ fontSize: 12, marginTop: 3, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}
                            onClick={() => onSelectProspect(drafted)}
                          >
                            <CheckCircle2 size={13} color="#10b981" />
                            <strong>{drafted.name}</strong> ({drafted.pos}) • Grade {drafted.breakdown.grade.toFixed(1)}
                          </div>
                        ) : suggested ? (
                          <div
                            style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 3, cursor: 'pointer' }}
                            onClick={() => onSelectProspect(suggested)}
                          >
                            Target idea: <strong style={{ color: '#f1f5f9' }}>{suggested.name}</strong> ({suggested.pos}, Grade {suggested.breakdown.grade.toFixed(1)})
                          </div>
                        ) : (
                          <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>Open pick slot</div>
                        )}
                      </div>

                      {!readOnly && (
                        <button
                          className="btn btn-ghost btn-xs"
                          onClick={() => onUpdatePicks(myPicks.filter((x) => x.id !== pk.id))}
                          aria-label={`Remove ${pk.label}`}
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom: Live Board Preview by Your Active Needs */}
      {targetsByNeed.length > 0 && (
        <div className="panel">
          <div className="panel-header">
            <h2 className="panel-title">Top Available Prospects Matching Your Needs</h2>
            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Click any player to inspect their full scouting card</span>
          </div>
          <div className="panel-body" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))', gap: 14 }}>
            {targetsByNeed.map(({ need, matches }) => (
              <div
                key={need.pos}
                style={{
                  background: 'var(--bg-elevated)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 10,
                  padding: 13,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                    <span className="pos-pill">{need.pos}</span>
                    <span
                      className={`badge ${
                        need.priority === 'High'
                          ? 'badge-need-high'
                          : need.priority === 'Medium'
                            ? 'badge-need-med'
                            : 'badge-need-low'
                      }`}
                    >
                      {need.priority} Need
                    </span>
                  </div>
                  {need.note && <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{need.note}</span>}
                </div>

                {matches.length === 0 ? (
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>No available {need.pos} prospects on board.</div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                    {matches.map((p) => (
                      <div
                        key={p.id}
                        onClick={() => onSelectProspect(p)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '7px 9px',
                          borderRadius: 7,
                          background: 'rgba(255,255,255,0.03)',
                          cursor: 'pointer',
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: 600, fontSize: 13 }}>
                            {p.name}{' '}
                            {p.isSleeper && <Sparkles size={11} color="#f59e0b" style={{ verticalAlign: 'middle' }} />}
                          </div>
                          <div className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                            #{p.overallRank} Ovr • Proj {p.round || '—'} • {p.tier}
                          </div>
                        </div>
                        <span className={`grade-chip grade-${p.breakdown.letterGrade || 'C'}`}>
                          {p.breakdown.grade.toFixed(1)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
