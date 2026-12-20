import React, { useMemo, useState } from 'react';
import {
  Bell,
  CheckCircle2,
  Flame,
  Plus,
  RotateCcw,
  Sparkles,
  Target,
  Trash2,
  Trophy,
  XCircle,
} from 'lucide-react';
import type {
  DraftAlert,
  DraftPick,
  DraftStatus,
  NeedPriority,
  Position,
  ScoredProspect,
  TeamNeed,
} from '../types/scouting';
import { ALL_POSITIONS } from '../lib/scoring';

interface DraftDayViewProps {
  prospects: ScoredProspect[];
  teamNeeds: TeamNeed[];
  myPicks: DraftPick[];
  alerts: DraftAlert[];
  readOnly?: boolean;
  onSelectProspect: (p: ScoredProspect) => void;
  onSetDraftStatus: (id: string, status: DraftStatus, pickId?: string) => void;
  onUpdateNeeds: (needs: TeamNeed[]) => void;
  onUpdatePicks: (picks: DraftPick[]) => void;
  onUpdateAlerts: (alerts: DraftAlert[]) => void;
}

const PRIORITY_WEIGHT: Record<NeedPriority, number> = { High: 3, Medium: 2, Low: 1 };

export const DraftDayView: React.FC<DraftDayViewProps> = ({
  prospects,
  teamNeeds,
  myPicks,
  alerts,
  readOnly,
  onSelectProspect,
  onSetDraftStatus,
  onUpdateNeeds,
  onUpdatePicks,
  onUpdateAlerts,
}) => {
  const [search, setSearch] = useState('');
  const [posFilter, setPosFilter] = useState<Position | 'ALL' | 'NEEDS'>('ALL');
  const [showTaken, setShowTaken] = useState(false);

  // Add Need form
  const [newNeedPos, setNewNeedPos] = useState<Position>('CB');
  const [newNeedPriority, setNewNeedPriority] = useState<NeedPriority>('High');
  const [newNeedNote, setNewNeedNote] = useState('');

  // Add Pick form
  const [newPickRound, setNewPickRound] = useState(1);
  const [newPickNumber, setNewPickNumber] = useState(16);

  // Add Alert form
  const [newAlertPos, setNewAlertPos] = useState<Position | 'ALL'>('ALL');
  const [newAlertMinGrade, setNewAlertMinGrade] = useState(80);
  const [newAlertLabel, setNewAlertLabel] = useState('');

  const needMap = useMemo(() => {
    const m = new Map<Position, TeamNeed>();
    for (const n of teamNeeds) m.set(n.pos, n);
    return m;
  }, [teamNeeds]);

  const available = useMemo(() => prospects.filter((p) => p.drafted === 'N/A'), [prospects]);
  const myDrafted = useMemo(() => prospects.filter((p) => p.drafted === 'Me'), [prospects]);
  const takenCount = useMemo(() => prospects.filter((p) => p.drafted !== 'N/A').length, [prospects]);

  const sortedPicks = useMemo(
    () => [...myPicks].sort((a, b) => a.round - b.round || a.pickNumber - b.pickNumber),
    [myPicks]
  );

  const nextOpenPick = useMemo(() => sortedPicks.find((pk) => !pk.prospectId), [sortedPicks]);

  const bestAvailableByNeed = useMemo(() => {
    return available
      .filter((p) => needMap.has(p.pos))
      .sort((a, b) => {
        const pa = PRIORITY_WEIGHT[needMap.get(a.pos)!.priority];
        const pb = PRIORITY_WEIGHT[needMap.get(b.pos)!.priority];
        if (pb !== pa) return pb - pa;
        return b.breakdown.grade - a.breakdown.grade;
      })
      .slice(0, 6);
  }, [available, needMap]);

  const topSleeperAvail = useMemo(() => {
    return available.filter((p) => p.isSleeper).sort((a, b) => b.breakdown.grade - a.breakdown.grade)[0] ?? null;
  }, [available]);

  const elitesRemaining = useMemo(() => available.filter((p) => p.tier === 'Elite'), [available]);

  const topHighNeedAvail = useMemo(() => {
    const highPos = new Set(teamNeeds.filter((n) => n.priority === 'High').map((n) => n.pos));
    return available.find((p) => highPos.has(p.pos)) ?? bestAvailableByNeed[0] ?? null;
  }, [available, teamNeeds, bestAvailableByNeed]);

  // Evaluate custom alerts
  const triggeredCustomAlerts = useMemo(() => {
    return alerts
      .filter((a) => a.enabled && a.type === 'custom_threshold')
      .map((a) => {
        const matches = available.filter(
          (p) =>
            (a.position === 'ALL' || !a.position || p.pos === a.position) &&
            p.breakdown.grade >= (a.minGrade ?? 75)
        );
        return { alert: a, top: matches[0] ?? null, count: matches.length };
      })
      .filter((x) => x.count > 0);
  }, [alerts, available]);

  const boardList = useMemo(() => {
    const q = search.trim().toLowerCase();
    return prospects.filter((p) => {
      if (!showTaken && p.drafted !== 'N/A') return false;
      if (q && !p.name.toLowerCase().includes(q) && !p.pos.toLowerCase().includes(q)) return false;
      if (posFilter === 'NEEDS' && !needMap.has(p.pos)) return false;
      if (posFilter !== 'ALL' && posFilter !== 'NEEDS' && p.pos !== posFilter) return false;
      return true;
    });
  }, [prospects, showTaken, search, posFilter, needMap]);

  const handleAddNeed = (e: React.FormEvent) => {
    e.preventDefault();
    const rest = teamNeeds.filter((n) => n.pos !== newNeedPos);
    onUpdateNeeds([...rest, { pos: newNeedPos, priority: newNeedPriority, note: newNeedNote.trim() }]);
    setNewNeedNote('');
  };

  const handleAddPick = (e: React.FormEvent) => {
    e.preventDefault();
    const id = `pk_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    onUpdatePicks([
      ...myPicks,
      {
        id,
        round: newPickRound,
        pickNumber: newPickNumber,
        label: `Rd ${newPickRound} • Pick ${newPickNumber}`,
        prospectId: null,
      },
    ]);
    setNewPickRound((r) => Math.min(7, r + 1));
    setNewPickNumber((p) => Math.min(256, p + 32));
  };

  const handleAddAlert = (e: React.FormEvent) => {
    e.preventDefault();
    const label =
      newAlertLabel.trim() ||
      `Alert: ${newAlertPos === 'ALL' ? 'Any Pos' : newAlertPos} Grade ${newAlertMinGrade}+ Available`;
    const id = `al_${Date.now().toString(36)}`;
    onUpdateAlerts([
      ...alerts,
      {
        id,
        label,
        type: 'custom_threshold',
        position: newAlertPos,
        minGrade: newAlertMinGrade,
        enabled: true,
      },
    ]);
    setNewAlertLabel('');
  };

  return (
    <div>
      {/* Live Alerts Ribbon */}
      <div className="alerts-ribbon">
        <div
          className="alert-tile"
          onClick={() => topSleeperAvail && onSelectProspect(topSleeperAvail)}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: '#fbbf24' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Sparkles size={13} /> Highest-Ranked Sleeper Available
            </span>
            <span className="mono">{available.filter((p) => p.isSleeper).length} left</span>
          </div>
          {topSleeperAvail ? (
            <>
              <div style={{ fontWeight: 700, fontSize: 15 }}>
                {topSleeperAvail.name}{' '}
                <span className="pos-pill" style={{ marginLeft: 4 }}>{topSleeperAvail.pos}</span>
              </div>
              <div className="mono" style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                Grade {topSleeperAvail.breakdown.grade.toFixed(1)} • Proj {topSleeperAvail.round} • #{topSleeperAvail.overallRank} Ovr
              </div>
            </>
          ) : (
            <div style={{ color: 'var(--text-muted)', fontSize: 13 }}>No flagged sleepers left available.</div>
          )}
        </div>

        <div
          className="alert-tile emerald"
          onClick={() => topHighNeedAvail && onSelectProspect(topHighNeedAvail)}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: '#34d399' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Target size={13} /> Best Available at Team Need
            </span>
            <span className="mono">{teamNeeds.length} needs</span>
          </div>
          {topHighNeedAvail ? (
            <>
              <div style={{ fontWeight: 700, fontSize: 15 }}>
                {topHighNeedAvail.name}{' '}
                <span className="pos-pill" style={{ marginLeft: 4 }}>{topHighNeedAvail.pos}</span>
              </div>
              <div className="mono" style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                Grade {topHighNeedAvail.breakdown.grade.toFixed(1)} • {needMap.get(topHighNeedAvail.pos)?.priority} Need • Proj {topHighNeedAvail.round}
              </div>
            </>
          ) : (
            <div style={{ color: 'var(--text-muted)', fontSize: 13 }}>Add your team needs on the right to track targets.</div>
          )}
        </div>

        <div
          className={`alert-tile ${elitesRemaining.length <= 1 ? 'crimson' : 'sky'}`}
          onClick={() => elitesRemaining[0] && onSelectProspect(elitesRemaining[0])}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: elitesRemaining.length <= 1 ? '#fca5a5' : '#7dd3fc' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Flame size={13} /> Draft Clock Status
            </span>
            <span className="mono">{takenCount} off board</span>
          </div>
          <div style={{ fontWeight: 700, fontSize: 15 }}>
            {nextOpenPick ? `On Deck: ${nextOpenPick.label}` : `${elitesRemaining.length} Elite Tier Left`}
          </div>
          <div className="mono" style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
            {elitesRemaining.length} Elite • {available.filter((p) => p.tier === 'Starter').length} Starters left • {myDrafted.length} picked by you
          </div>
        </div>

        {triggeredCustomAlerts.map(({ alert, top, count }) => (
          <div
            key={alert.id}
            className="alert-tile sky"
            onClick={() => top && onSelectProspect(top)}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: '#7dd3fc' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <Bell size={13} /> {alert.label}
              </span>
              <span className="mono">{count} match</span>
            </div>
            {top && (
              <>
                <div style={{ fontWeight: 700, fontSize: 14 }}>
                  Top: {top.name} ({top.pos})
                </div>
                <div className="mono" style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                  Grade {top.breakdown.grade.toFixed(1)} • Proj {top.round}
                </div>
              </>
            )}
          </div>
        ))}
      </div>

      {/* Main Two-Column Draft Room */}
      <div className="two-col-layout">
        {/* Left: Best Available + Live Board */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {bestAvailableByNeed.length > 0 && (
            <div className="panel">
              <div className="panel-header">
                <h2 className="panel-title">
                  <Target size={17} color="#10b981" /> Best Available For Your Needs
                </h2>
                <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Updates live as players go off the board</span>
              </div>
              <div className="panel-body" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 10 }}>
                {bestAvailableByNeed.map((p) => {
                  const need = needMap.get(p.pos);
                  return (
                    <div
                      key={p.id}
                      onClick={() => onSelectProspect(p)}
                      style={{
                        background: 'var(--bg-elevated)',
                        border: '1px solid var(--border-subtle)',
                        borderRadius: 10,
                        padding: '10px 12px',
                        cursor: 'pointer',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 6,
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span className="pos-pill">{p.pos}</span>
                        <span className={`grade-chip grade-${p.breakdown.letterGrade || 'C'}`}>
                          {p.breakdown.grade.toFixed(1)}
                        </span>
                      </div>
                      <div style={{ fontWeight: 700, fontSize: 14 }}>{p.name}</div>
                      <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                        {need && (
                          <span className={`badge ${need.priority === 'High' ? 'badge-need-high' : need.priority === 'Medium' ? 'badge-need-med' : 'badge-need-low'}`}>
                            {need.priority} Need
                          </span>
                        )}
                        <span className="badge badge-depth">Proj {p.round || '—'}</span>
                        {p.isSleeper && <span className="badge badge-sleeper">Sleeper</span>}
                      </div>
                      {!readOnly && (
                        <div style={{ display: 'flex', gap: 6, marginTop: 4 }} onClick={(e) => e.stopPropagation()}>
                          <button
                            className="btn btn-primary btn-xs"
                            style={{ flex: 1 }}
                            onClick={() => onSetDraftStatus(p.id, 'Me', nextOpenPick?.id)}
                          >
                            <CheckCircle2 size={12} /> Draft Me
                          </button>
                          <button
                            className="btn btn-danger btn-xs"
                            onClick={() => onSetDraftStatus(p.id, 'Yes')}
                          >
                            Taken
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="panel">
            <div className="panel-header">
              <h2 className="panel-title">
                Live Draft Board <span className="nav-count">{available.length} available</span>
              </h2>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                <input
                  className="input"
                  style={{ flex: '1 1 160px', minWidth: 0, maxWidth: 240 }}
                  placeholder="Quick search player..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                <select
                  className="select"
                  value={posFilter}
                  onChange={(e) => setPosFilter(e.target.value as Position | 'ALL' | 'NEEDS')}
                >
                  <option value="ALL">All Positions</option>
                  <option value="NEEDS">Team Needs Only</option>
                  {ALL_POSITIONS.map((pos) => (
                    <option key={pos} value={pos}>{pos}</option>
                  ))}
                </select>
                <label style={{ fontSize: 12, color: 'var(--text-secondary)', display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                  <input type="checkbox" checked={showTaken} onChange={(e) => setShowTaken(e.target.checked)} />
                  Show Taken
                </label>
              </div>
            </div>

            <div className="table-wrap">
              <table className="board-table">
                <thead>
                  <tr>
                    <th>RK</th>
                    <th>Grade</th>
                    <th>Pos</th>
                    <th>Prospect</th>
                    <th>Tags</th>
                    <th>Proj</th>
                    <th>40 / Bench</th>
                    {!readOnly && <th>Quick Action</th>}
                  </tr>
                </thead>
                <tbody>
                  {boardList.slice(0, 120).map((p) => {
                    const need = needMap.get(p.pos);
                    const rowCls = p.drafted === 'Yes' ? 'row-taken' : p.drafted === 'Me' ? 'row-mine' : '';
                    return (
                      <tr key={p.id} className={rowCls} onClick={() => onSelectProspect(p)}>
                        <td className="mono" style={{ fontWeight: 700 }}>#{p.overallRank}</td>
                        <td>
                          <span className={`grade-chip grade-${p.breakdown.letterGrade || 'C'}`}>
                            {p.breakdown.grade.toFixed(1)}
                          </span>
                        </td>
                        <td><span className="pos-pill">{p.pos}</span></td>
                        <td>
                          <div className="player-name">{p.name}</div>
                          <div className="player-meta">{p.age}y • {p.height} / {p.weight} lb</div>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                            <span className={`badge badge-${p.tier.toLowerCase()}`}>{p.tier}</span>
                            {p.isSleeper && <span className="badge badge-sleeper">Sleeper</span>}
                            {need && (
                              <span className={`badge ${need.priority === 'High' ? 'badge-need-high' : need.priority === 'Medium' ? 'badge-need-med' : 'badge-need-low'}`}>
                                {need.priority} Need
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="mono">{p.round || '—'}</td>
                        <td className="mono" style={{ fontSize: 12 }}>
                          {p.forty ? `${p.forty.toFixed(2)}s` : '—'} / {p.bench ? `${p.bench}r` : '—'}
                        </td>
                        {!readOnly && (
                          <td onClick={(e) => e.stopPropagation()}>
                            {p.drafted === 'N/A' ? (
                              <div style={{ display: 'flex', gap: 6 }}>
                                <button
                                  className="btn btn-danger btn-xs"
                                  onClick={() => onSetDraftStatus(p.id, 'Yes')}
                                >
                                  <XCircle size={12} /> Taken
                                </button>
                                <button
                                  className="btn btn-primary btn-xs"
                                  onClick={() => onSetDraftStatus(p.id, 'Me', nextOpenPick?.id)}
                                >
                                  <CheckCircle2 size={12} /> Mine
                                </button>
                              </div>
                            ) : (
                              <button
                                className="btn btn-xs"
                                onClick={() => onSetDraftStatus(p.id, 'N/A')}
                              >
                                <RotateCcw size={11} /> Undo ({p.drafted === 'Me' ? 'Mine' : 'Taken'})
                              </button>
                            )}
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right Sidebar: Team Needs + My Draft Picks + Custom Alerts */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Team Needs */}
          <div className="panel">
            <div className="panel-header">
              <h3 className="panel-title" style={{ fontSize: 16 }}>
                <Target size={15} color="#f59e0b" /> Team Needs
              </h3>
            </div>
            <div className="panel-body">
              {teamNeeds.length === 0 ? (
                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 12 }}>
                  No roster needs added yet. Add positions below to highlight targets across your board.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 14 }}>
                  {teamNeeds
                    .slice()
                    .sort((a, b) => PRIORITY_WEIGHT[b.priority] - PRIORITY_WEIGHT[a.priority])
                    .map((n) => (
                      <div
                        key={n.pos}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 8,
                          padding: '8px 10px',
                          background: 'var(--bg-elevated)',
                          borderRadius: 8,
                          border: '1px solid var(--border-subtle)',
                        }}
                      >
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                            <span className="pos-pill">{n.pos}</span>
                            <span
                              className={`badge ${
                                n.priority === 'High'
                                  ? 'badge-need-high'
                                  : n.priority === 'Medium'
                                    ? 'badge-need-med'
                                    : 'badge-need-low'
                              }`}
                            >
                              {n.priority}
                            </span>
                          </div>
                          {n.note && <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 3 }}>{n.note}</div>}
                        </div>
                        {!readOnly && (
                          <button
                            className="btn btn-ghost btn-xs"
                            onClick={() => onUpdateNeeds(teamNeeds.filter((x) => x.pos !== n.pos))}
                            aria-label={`Remove ${n.pos} need`}
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>
                    ))}
                </div>
              )}

              {!readOnly && (
                <form onSubmit={handleAddNeed} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                    <select className="select" value={newNeedPos} onChange={(e) => setNewNeedPos(e.target.value as Position)}>
                      {ALL_POSITIONS.map((pos) => (
                        <option key={pos} value={pos}>{pos}</option>
                      ))}
                    </select>
                    <select className="select" value={newNeedPriority} onChange={(e) => setNewNeedPriority(e.target.value as NeedPriority)}>
                      <option value="High">High Priority</option>
                      <option value="Medium">Medium Priority</option>
                      <option value="Low">Low / Depth</option>
                    </select>
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <input
                      className="input"
                      style={{ flex: 1 }}
                      placeholder="Optional note (e.g. CB2 starter)"
                      value={newNeedNote}
                      onChange={(e) => setNewNeedNote(e.target.value)}
                    />
                    <button type="submit" className="btn btn-primary btn-sm">
                      <Plus size={14} /> Add
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>

          {/* My Draft Picks */}
          <div className="panel">
            <div className="panel-header">
              <h3 className="panel-title" style={{ fontSize: 16 }}>
                <Trophy size={15} color="#10b981" /> My Draft Picks
              </h3>
              <span className="nav-count">{sortedPicks.length}</span>
            </div>
            <div className="panel-body">
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 14 }}>
                {sortedPicks.length === 0 ? (
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                    Add your franchise pick slots below to track your haul on draft night.
                  </div>
                ) : (
                  sortedPicks.map((pk) => {
                    const picked = pk.prospectId ? prospects.find((p) => p.id === pk.prospectId) : null;
                    return (
                      <div
                        key={pk.id}
                        style={{
                          padding: '8px 10px',
                          background: picked ? 'rgba(16, 185, 129, 0.1)' : 'var(--bg-elevated)',
                          borderRadius: 8,
                          border: `1px solid ${picked ? 'rgba(16, 185, 129, 0.3)' : 'var(--border-subtle)'}`,
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: 8,
                        }}
                      >
                        <div>
                          <div className="mono" style={{ fontSize: 12, fontWeight: 700, color: picked ? '#34d399' : 'var(--text-primary)' }}>
                            {pk.label}
                          </div>
                          {picked ? (
                            <div style={{ fontSize: 12, marginTop: 2, cursor: 'pointer' }} onClick={() => onSelectProspect(picked)}>
                              <strong>{picked.name}</strong> ({picked.pos}) • Grade {picked.breakdown.grade.toFixed(1)}
                            </div>
                          ) : (
                            <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>Open pick slot</div>
                          )}
                        </div>
                        {!readOnly && (
                          <button
                            className="btn btn-ghost btn-xs"
                            onClick={() => onUpdatePicks(myPicks.filter((x) => x.id !== pk.id))}
                            aria-label="Remove pick"
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>
                    );
                  })
                )}
              </div>

              {!readOnly && (
                <form onSubmit={handleAddPick} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: 6 }}>
                  <select className="select" value={newPickRound} onChange={(e) => setNewPickRound(Number(e.target.value))}>
                    {[1, 2, 3, 4, 5, 6, 7].map((r) => (
                      <option key={r} value={r}>Rd {r}</option>
                    ))}
                  </select>
                  <input
                    className="input mono"
                    type="number"
                    min={1}
                    max={260}
                    value={newPickNumber}
                    onChange={(e) => setNewPickNumber(Number(e.target.value))}
                    placeholder="Pick #"
                  />
                  <button type="submit" className="btn btn-primary btn-sm">
                    <Plus size={14} />
                  </button>
                </form>
              )}
            </div>
          </div>

          {/* Custom Draft Alerts */}
          {!readOnly && (
            <div className="panel">
              <div className="panel-header">
                <h3 className="panel-title" style={{ fontSize: 16 }}>
                  <Bell size={15} color="#38bdf8" /> Custom Watch Alerts
                </h3>
              </div>
              <div className="panel-body">
                {alerts.filter((a) => a.type === 'custom_threshold').length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 12 }}>
                    {alerts
                      .filter((a) => a.type === 'custom_threshold')
                      .map((al) => (
                        <div
                          key={al.id}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            padding: '6px 9px',
                            background: 'var(--bg-elevated)',
                            borderRadius: 6,
                            fontSize: 12,
                          }}
                        >
                          <span>{al.label}</span>
                          <button
                            className="btn btn-ghost btn-xs"
                            onClick={() => onUpdateAlerts(alerts.filter((x) => x.id !== al.id))}
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      ))}
                  </div>
                )}

                <form onSubmit={handleAddAlert} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                    <select className="select" value={newAlertPos} onChange={(e) => setNewAlertPos(e.target.value as Position | 'ALL')}>
                      <option value="ALL">Any Pos</option>
                      {ALL_POSITIONS.map((pos) => (
                        <option key={pos} value={pos}>{pos}</option>
                      ))}
                    </select>
                    <input
                      className="input mono"
                      type="number"
                      min={50}
                      max={99}
                      value={newAlertMinGrade}
                      onChange={(e) => setNewAlertMinGrade(Number(e.target.value))}
                      placeholder="Min Grade"
                    />
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <input
                      className="input"
                      style={{ flex: 1 }}
                      placeholder="Alert label (optional)"
                      value={newAlertLabel}
                      onChange={(e) => setNewAlertLabel(e.target.value)}
                    />
                    <button type="submit" className="btn btn-sm">
                      <Plus size={14} /> Watch
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
