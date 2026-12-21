import React, { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Flame,
  Plus,
  Search,
  Sparkles,
  Target,
  Upload,
} from 'lucide-react';
import type {
  DraftStatus,
  Position,
  ProjectedRound,
  ProspectTier,
  ScoredProspect,
  TeamNeed,
} from '../types/scouting';
import { ALL_POSITIONS, PROJECTED_ROUNDS } from '../lib/scoring';

interface BigBoardViewProps {
  prospects: ScoredProspect[];
  teamNeeds: TeamNeed[];
  readOnly?: boolean;
  onSelectProspect: (p: ScoredProspect) => void;
  onSetDraftStatus: (id: string, status: DraftStatus) => void;
  onOpenAddModal: () => void;
  onOpenImportModal: () => void;
  onOpenTeamNeeds: () => void;
}

type SortKey = 'rank' | 'grade' | 'pos' | 'age' | 'forty' | 'bench' | 'round' | 'valueDelta';

const ROUND_ORDER: Record<string, number> = {
  'TOP 5': 1,
  '1': 2,
  '1-2': 3,
  '2-3': 4,
  '3-4': 5,
  'DAY 3': 6,
  UND: 7,
  '': 8,
};

export const BigBoardView: React.FC<BigBoardViewProps> = ({
  prospects,
  teamNeeds,
  readOnly,
  onSelectProspect,
  onSetDraftStatus,
  onOpenAddModal,
  onOpenImportModal,
  onOpenTeamNeeds,
}) => {
  const [search, setSearch] = useState('');
  const [posFilter, setPosFilter] = useState<Position | 'ALL'>('ALL');
  const [tierFilter, setTierFilter] = useState<ProspectTier | 'SLEEPER' | 'ALL'>('ALL');
  const [roundFilter, setRoundFilter] = useState<ProjectedRound | 'ALL'>('ALL');
  const [availFilter, setAvailFilter] = useState<'ALL' | 'AVAILABLE' | 'MINE' | 'TAKEN'>('ALL');
  const [needsOnly, setNeedsOnly] = useState(false);
  const [sortKey, setSortKey] = useState<SortKey>('rank');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');

  const needMap = useMemo(() => {
    const m = new Map<Position, TeamNeed>();
    for (const n of teamNeeds) m.set(n.pos, n);
    return m;
  }, [teamNeeds]);

  const stats = useMemo(() => {
    const elite = prospects.filter((p) => p.tier === 'Elite').length;
    const starter = prospects.filter((p) => p.tier === 'Starter').length;
    const sleepers = prospects.filter((p) => p.isSleeper).length;
    const available = prospects.filter((p) => p.drafted === 'N/A').length;
    const mine = prospects.filter((p) => p.drafted === 'Me').length;
    return { elite, starter, sleepers, available, mine };
  }, [prospects]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = prospects.filter((p) => {
      if (q && !p.name.toLowerCase().includes(q) && !p.pos.toLowerCase().includes(q)) return false;
      if (posFilter !== 'ALL' && p.pos !== posFilter) return false;
      if (tierFilter === 'SLEEPER' && !p.isSleeper) return false;
      if (tierFilter !== 'ALL' && tierFilter !== 'SLEEPER' && p.tier !== tierFilter) return false;
      if (roundFilter !== 'ALL' && p.round !== roundFilter) return false;
      if (availFilter === 'AVAILABLE' && p.drafted !== 'N/A') return false;
      if (availFilter === 'MINE' && p.drafted !== 'Me') return false;
      if (availFilter === 'TAKEN' && p.drafted !== 'Yes') return false;
      if (needsOnly && !needMap.has(p.pos)) return false;
      return true;
    });

    list.sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'rank') cmp = a.overallRank - b.overallRank;
      else if (sortKey === 'grade') cmp = a.breakdown.grade - b.breakdown.grade;
      else if (sortKey === 'pos') cmp = a.pos.localeCompare(b.pos) || a.posRank - b.posRank;
      else if (sortKey === 'age') cmp = a.age - b.age;
      else if (sortKey === 'forty') cmp = (a.forty ?? 9) - (b.forty ?? 9);
      else if (sortKey === 'bench') cmp = (a.bench ?? 0) - (b.bench ?? 0);
      else if (sortKey === 'round') cmp = (ROUND_ORDER[a.round] ?? 8) - (ROUND_ORDER[b.round] ?? 8);
      else if (sortKey === 'valueDelta') cmp = a.valueDelta - b.valueDelta;
      return sortDir === 'asc' ? cmp : -cmp;
    });

    return list;
  }, [prospects, search, posFilter, tierFilter, roundFilter, availFilter, needsOnly, needMap, sortKey, sortDir]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir(key === 'grade' || key === 'bench' || key === 'valueDelta' ? 'desc' : 'asc');
    }
  };

  return (
    <div>
      <div className="kpi-strip">
        <div className="kpi-card">
          <span className="kpi-label">Scouted Board</span>
          <span className="kpi-value">{prospects.length}</span>
          <span className="kpi-sub">{stats.available} available • {stats.mine} drafted by you</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Elite Tier</span>
          <span className="kpi-value" style={{ color: '#34d399' }}>{stats.elite}</span>
          <span className="kpi-sub">Blue-chip franchise cornerstones</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Starter Tier</span>
          <span className="kpi-value" style={{ color: '#7dd3fc' }}>{stats.starter}</span>
          <span className="kpi-sub">Immediate impact / physical standouts</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Flagged Sleepers</span>
          <span className="kpi-value" style={{ color: '#fbbf24' }}>{stats.sleepers}</span>
          <span className="kpi-sub">Late-round gems after Round 3</span>
        </div>
      </div>

      <div className="panel">
        <div className="panel-header">
          <h2 className="panel-title">
            Big Board
            <span className="nav-count">{filtered.length} shown</span>
          </h2>
          {!readOnly && (
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button id="bigboard-team-needs-btn" className="btn btn-amber btn-sm" onClick={onOpenTeamNeeds}>
                <Target size={14} /> Set Needs &amp; Picks ({teamNeeds.length})
              </button>
              <button id="bigboard-add-prospect-btn" className="btn btn-primary btn-sm" onClick={onOpenAddModal}>
                <Plus size={15} /> Scout Prospect
              </button>
              <button id="bigboard-import-btn" className="btn btn-sm" onClick={onOpenImportModal}>
                <Upload size={14} /> Import Sheet / Class
              </button>
            </div>
          )}
        </div>

        <div className="filter-bar">
          <div className="search-box">
            <Search size={15} />
            <input
              id="bigboard-search"
              className="input"
              placeholder="Search prospect name or position..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            id="bigboard-pos-filter"
            className="select"
            value={posFilter}
            onChange={(e) => setPosFilter(e.target.value as Position | 'ALL')}
          >
            <option value="ALL">All Positions</option>
            {ALL_POSITIONS.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>

          <select
            id="bigboard-tier-filter"
            className="select"
            value={tierFilter}
            onChange={(e) => setTierFilter(e.target.value as ProspectTier | 'SLEEPER' | 'ALL')}
          >
            <option value="ALL">All Tiers</option>
            <option value="Elite">Elite Only</option>
            <option value="Starter">Starter Only</option>
            <option value="Depth">Depth Only</option>
            <option value="SLEEPER">Sleepers Only</option>
          </select>

          <select
            id="bigboard-round-filter"
            className="select"
            value={roundFilter}
            onChange={(e) => setRoundFilter(e.target.value as ProjectedRound | 'ALL')}
          >
            <option value="ALL">All Rounds</option>
            {PROJECTED_ROUNDS.map((r) => (
              <option key={r} value={r}>Proj: {r}</option>
            ))}
          </select>

          <select
            id="bigboard-avail-filter"
            className="select"
            value={availFilter}
            onChange={(e) => setAvailFilter(e.target.value as 'ALL' | 'AVAILABLE' | 'MINE' | 'TAKEN')}
          >
            <option value="ALL">All Statuses</option>
            <option value="AVAILABLE">Available</option>
            <option value="MINE">Drafted by Me</option>
            <option value="TAKEN">Taken</option>
          </select>

          <button
            id="bigboard-needs-toggle"
            className={`btn btn-sm ${needsOnly ? 'btn-amber' : ''}`}
            onClick={() => setNeedsOnly((v) => !v)}
            title="Highlight and filter to your team needs"
          >
            <Target size={14} /> Needs Only {needsOnly ? 'ON' : ''}
          </button>
        </div>

        <div className="table-wrap">
          <table className="board-table">
            <thead>
              <tr>
                <th className="sortable" onClick={() => toggleSort('rank')}>
                  RK <ArrowUpDown size={11} style={{ verticalAlign: 'middle' }} />
                </th>
                <th className="sortable" onClick={() => toggleSort('grade')}>
                  Grade <ArrowUpDown size={11} style={{ verticalAlign: 'middle' }} />
                </th>
                <th className="sortable" onClick={() => toggleSort('pos')}>
                  Pos
                </th>
                <th>Prospect</th>
                <th>Tier & Flags</th>
                <th className="sortable" onClick={() => toggleSort('round')}>
                  Proj Rd
                </th>
                <th className="sortable" onClick={() => toggleSort('age')}>
                  Age / Size
                </th>
                <th className="sortable" onClick={() => toggleSort('forty')}>
                  40 / SPD
                </th>
                <th className="sortable" onClick={() => toggleSort('bench')}>
                  Bench / STR
                </th>
                <th>Top Weighted Skills</th>
                <th className="sortable" onClick={() => toggleSort('valueDelta')}>
                  Value
                </th>
                {!readOnly && <th>Status</th>}
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={readOnly ? 11 : 12} style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>
                    {prospects.length === 0 ? (
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
                        <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)' }}>
                          Your draft board is empty and ready to scout!
                        </div>
                        <div style={{ fontSize: 13, maxWidth: 460, whiteSpace: 'normal' }}>
                          Add prospects one by one as you scout in Madden, set your Team Needs &amp; Picks, or drop in a filled Excel sheet.
                        </div>
                        {!readOnly && (
                          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center', marginTop: 4 }}>
                            <button className="btn btn-primary btn-sm" onClick={onOpenAddModal}>
                              <Plus size={14} /> Scout First Prospect
                            </button>
                            <button className="btn btn-amber btn-sm" onClick={onOpenTeamNeeds}>
                              <Target size={14} /> Set Team Needs &amp; Picks
                            </button>
                            <button className="btn btn-sm" onClick={onOpenImportModal}>
                              <Upload size={14} /> Import Excel Sheet
                            </button>
                          </div>
                        )}
                      </div>
                    ) : (
                      'No prospects match your current filters.'
                    )}
                  </td>
                </tr>
              ) : (
                filtered.map((p) => {
                  const need = needMap.get(p.pos);
                  const rowCls = p.drafted === 'Yes' ? 'row-taken' : p.drafted === 'Me' ? 'row-mine' : '';
                  return (
                    <tr key={p.id} className={rowCls} onClick={() => onSelectProspect(p)}>
                      <td className="mono" style={{ fontWeight: 700 }}>
                        #{p.overallRank}
                        <div className="player-meta">{p.pos}#{p.posRank}</div>
                      </td>
                      <td>
                        <span className={`grade-chip grade-${p.breakdown.letterGrade || 'C'}`}>
                          {p.breakdown.grade.toFixed(1)}
                        </span>
                      </td>
                      <td>
                        <span className="pos-pill">{p.pos}</span>
                      </td>
                      <td>
                        <div className="player-name">{p.name}</div>
                        <div className="player-meta">
                          {p.notes ? p.notes.slice(0, 38) + (p.notes.length > 38 ? '…' : '') : p.breakdown.summaryLine.slice(0, 40)}
                        </div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 5, alignItems: 'center', flexWrap: 'wrap' }}>
                          <span className={`badge badge-${p.tier.toLowerCase()}`}>{p.tier}</span>
                          {p.isSleeper && (
                            <span className="badge badge-sleeper">
                              <Sparkles size={10} /> Sleeper
                            </span>
                          )}
                          {need && (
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
                          )}
                          {p.breakdown.eliteCurveBonusPts >= 40 && (
                            <span title="Elite combine speed/strength curve triggered" style={{ color: '#fbbf24' }}>
                              <Flame size={13} />
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="mono" style={{ fontWeight: 600 }}>{p.round || '—'}</td>
                      <td className="mono" style={{ fontSize: 12 }}>
                        {p.age}y <span style={{ color: 'var(--text-muted)' }}>• {p.height} / {p.weight}</span>
                      </td>
                      <td className="mono" style={{ fontSize: 12 }}>
                        {p.forty ? `${p.forty.toFixed(2)}s` : '—'}{' '}
                        <span className={`tier-word ${p.spdTier}`}>{p.breakdown.estSpd ? `(${p.breakdown.estSpd})` : p.spdTier}</span>
                      </td>
                      <td className="mono" style={{ fontSize: 12 }}>
                        {p.bench ? `${p.bench}r` : '—'}{' '}
                        <span className={`tier-word ${p.strTier}`}>{p.breakdown.estStr ? `(${p.breakdown.estStr})` : p.strTier}</span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 4 }}>
                          {p.breakdown.skillDetails.slice(0, 4).map((sd) => (
                            <span
                              key={sd.label}
                              title={`${sd.label}: ${sd.letter || '—'} (weight ${sd.weight}x)`}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 3,
                                padding: '2px 5px',
                                borderRadius: 4,
                                background: 'rgba(255,255,255,0.04)',
                                fontSize: 11,
                              }}
                            >
                              <span style={{ color: 'var(--text-muted)' }}>{sd.label}</span>
                              <span
                                className="mono"
                                style={{
                                  fontWeight: 700,
                                  color:
                                    sd.letter === 'A'
                                      ? '#34d399'
                                      : sd.letter === 'B'
                                        ? '#7dd3fc'
                                        : sd.letter === 'C'
                                          ? '#cbd5e1'
                                          : sd.letter === 'D'
                                            ? '#fb923c'
                                            : '#f87171',
                                }}
                              >
                                {sd.letter || '-'}
                              </span>
                            </span>
                          ))}
                        </div>
                      </td>
                      <td
                        className="mono"
                        style={{
                          fontWeight: 700,
                          color: p.valueDelta >= 25 ? '#34d399' : p.valueDelta <= -25 ? '#f87171' : 'var(--text-muted)',
                        }}
                      >
                        {p.valueDelta > 0 ? `+${p.valueDelta}` : p.valueDelta}
                      </td>
                      {!readOnly && (
                        <td onClick={(e) => e.stopPropagation()}>
                          <div className="draft-toggle">
                            <button
                              className={p.drafted === 'N/A' ? 'active-avail' : ''}
                              onClick={() => onSetDraftStatus(p.id, 'N/A')}
                            >
                              Avail
                            </button>
                            <button
                              className={p.drafted === 'Yes' ? 'active-taken' : ''}
                              onClick={() => onSetDraftStatus(p.id, 'Yes')}
                            >
                              Taken
                            </button>
                            <button
                              className={p.drafted === 'Me' ? 'active-mine' : ''}
                              onClick={() => onSetDraftStatus(p.id, 'Me')}
                            >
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
