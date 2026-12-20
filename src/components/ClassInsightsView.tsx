import React, { useMemo } from 'react';
import { BarChart3, Clock, TrendingUp } from 'lucide-react';
import type { Position, ScoredProspect } from '../types/scouting';
import { ALL_POSITIONS, getBenchmarks } from '../lib/scoring';

interface ClassInsightsViewProps {
  prospects: ScoredProspect[];
}

export const ClassInsightsView: React.FC<ClassInsightsViewProps> = ({ prospects }) => {
  const benchmarks = getBenchmarks();
  const posBenchmarks = benchmarks.positions as Record<
    string,
    {
      countPerClass: number;
      normalAvgOvr: number;
      veryStrongAvgOvr: number;
      veryWeakAvgOvr: number;
      normalAvgGrade: number;
      veryStrongAvgGrade: number;
      veryWeakAvgGrade: number;
      normalTopQuarterGrade: number;
      veryStrongTopQuarterGrade: number;
      veryWeakTopQuarterGrade: number;
      draftTiming: 'early' | 'wait' | 'balanced' | 'undrafted';
    }
  >;

  const groupMetrics = useMemo(() => {
    const byPos = new Map<Position, ScoredProspect[]>();
    for (const pos of ALL_POSITIONS) byPos.set(pos, []);
    for (const p of prospects) byPos.get(p.pos)?.push(p);

    return ALL_POSITIONS.map((pos) => {
      const list = (byPos.get(pos) ?? []).sort((a, b) => b.breakdown.grade - a.breakdown.grade);
      const bm = posBenchmarks[pos];
      const count = list.length;
      const topSlice = list.slice(0, Math.max(1, Math.ceil(count / 4)));
      const avgGrade = count ? list.reduce((a, b) => a + b.breakdown.grade, 0) / count : 0;
      const topGradeAvg = count ? topSlice.reduce((a, b) => a + b.breakdown.grade, 0) / topSlice.length : 0;
      const eliteCount = list.filter((p) => p.tier === 'Elite').length;
      const starterCount = list.filter((p) => p.tier === 'Starter').length;
      const sleeperCount = list.filter((p) => p.isSleeper).length;

      const deltaVsNormal = bm && count ? Number((topGradeAvg - bm.normalTopQuarterGrade).toFixed(1)) : 0;

      let verdict: 'Very Strong' | 'Strong' | 'Normal' | 'Weak' | 'Unscouted' = 'Unscouted';
      if (count > 0 && bm) {
        if (deltaVsNormal >= 5) verdict = 'Very Strong';
        else if (deltaVsNormal >= 2) verdict = 'Strong';
        else if (deltaVsNormal <= -3.5) verdict = 'Weak';
        else verdict = 'Normal';
      }

      return {
        pos,
        count,
        avgGrade: Number(avgGrade.toFixed(1)),
        topGradeAvg: Number(topGradeAvg.toFixed(1)),
        normalBench: bm?.normalTopQuarterGrade ?? 70,
        strongBench: bm?.veryStrongTopQuarterGrade ?? 76,
        weakBench: bm?.veryWeakTopQuarterGrade ?? 65,
        deltaVsNormal,
        verdict,
        eliteCount,
        starterCount,
        sleeperCount,
        timing: bm?.draftTiming ?? 'balanced',
      };
    });
  }, [prospects, posBenchmarks]);

  const strongest = useMemo(
    () => groupMetrics.filter((g) => g.count > 0).sort((a, b) => b.deltaVsNormal - a.deltaVsNormal).slice(0, 4),
    [groupMetrics]
  );

  const weakest = useMemo(
    () => groupMetrics.filter((g) => g.count > 0).sort((a, b) => a.deltaVsNormal - b.deltaVsNormal).slice(0, 4),
    [groupMetrics]
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Top Research Summary Strip */}
      <div className="kpi-strip">
        <div className="kpi-card">
          <span className="kpi-label">Strongest Position Groups</span>
          <span className="kpi-value" style={{ fontSize: 20, color: '#34d399' }}>
            {strongest.map((s) => s.pos).join(' • ') || '—'}
          </span>
          <span className="kpi-sub">Highest top-tier grade vs M27 Normal baseline</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Thinnest Position Groups</span>
          <span className="kpi-value" style={{ fontSize: 20, color: '#f87171' }}>
            {weakest.map((w) => w.pos).join(' • ') || '—'}
          </span>
          <span className="kpi-sub">Below M27 Normal baseline (consider trading/waiting)</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">M27 Strength Research</span>
          <span className="kpi-value" style={{ fontSize: 20 }}>+3.7 / −1.9 OVR</span>
          <span className="kpi-sub">Very Strong vs Very Weak across 23 classes (8,947 players)</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Round 1 Reality Check</span>
          <span className="kpi-value" style={{ fontSize: 20, color: '#fbbf24' }}>~17 of Top 32</span>
          <span className="kpi-sub">True top-32 talents projected in Rd 1 — value hides later</span>
        </div>
      </div>

      {/* Main Position Group Strength Chart */}
      <div className="panel">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">
              <BarChart3 size={18} color="#38bdf8" /> Position Group Strength vs. M27 Normal Benchmark
            </h2>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4 }}>
              Compares the top-quarter scouting Grade of each position in this class against the Normal / Very Strong / Very Weak baselines from your 23-class Madden 27 study.
            </div>
          </div>
          <div style={{ display: 'flex', gap: 14, fontSize: 11, color: 'var(--text-secondary)' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <span style={{ width: 10, height: 10, borderRadius: 2, background: '#10b981' }} /> This Class (Top 25%)
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <span style={{ width: 2, height: 12, background: '#f8fafc' }} /> Normal Baseline
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <span style={{ width: 2, height: 12, background: '#fbbf24' }} /> Very Strong
            </span>
          </div>
        </div>

        <div className="panel-body">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {groupMetrics.map((g) => {
              const barPct = Math.min(100, Math.max(0, g.topGradeAvg));
              const normPct = Math.min(100, Math.max(0, g.normalBench));
              const strongPct = Math.min(100, Math.max(0, g.strongBench));
              const barColor =
                g.verdict === 'Very Strong'
                  ? '#10b981'
                  : g.verdict === 'Strong'
                    ? '#38bdf8'
                    : g.verdict === 'Weak'
                      ? '#ef4444'
                      : '#64748b';
              return (
                <div
                  key={g.pos}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '64px 52px 1fr 105px 115px',
                    alignItems: 'center',
                    gap: 12,
                  }}
                >
                  <span className="pos-pill">{g.pos}</span>
                  <span className="mono" style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                    {g.count} ply
                  </span>
                  <div style={{ position: 'relative', height: 16, background: 'rgba(255,255,255,0.06)', borderRadius: 6 }}>
                    {g.count > 0 && (
                      <div
                        style={{
                          height: '100%',
                          width: `${barPct}%`,
                          background: barColor,
                          borderRadius: 6,
                          transition: 'width 0.3s ease',
                        }}
                      />
                    )}
                    <div
                      title={`M27 Normal Top-25% Baseline: ${g.normalBench}`}
                      style={{
                        position: 'absolute',
                        left: `${normPct}%`,
                        top: -2,
                        bottom: -2,
                        width: 2,
                        background: '#f8fafc',
                      }}
                    />
                    <div
                      title={`M27 Very Strong Top-25% Baseline: ${g.strongBench}`}
                      style={{
                        position: 'absolute',
                        left: `${strongPct}%`,
                        top: -2,
                        bottom: -2,
                        width: 2,
                        background: '#fbbf24',
                      }}
                    />
                  </div>
                  <div className="mono" style={{ fontSize: 12, textAlign: 'right' }}>
                    {g.count > 0 ? (
                      <>
                        <strong>{g.topGradeAvg.toFixed(1)}</strong>{' '}
                        <span style={{ color: g.deltaVsNormal >= 2 ? '#34d399' : g.deltaVsNormal <= -2 ? '#f87171' : 'var(--text-muted)' }}>
                          ({g.deltaVsNormal >= 0 ? `+${g.deltaVsNormal}` : g.deltaVsNormal})
                        </span>
                      </>
                    ) : (
                      <span style={{ color: 'var(--text-muted)' }}>—</span>
                    )}
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <span
                      className={`badge ${
                        g.verdict === 'Very Strong'
                          ? 'badge-elite'
                          : g.verdict === 'Strong'
                            ? 'badge-starter'
                            : g.verdict === 'Weak'
                              ? 'badge-need-high'
                              : 'badge-depth'
                      }`}
                    >
                      {g.verdict}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom 2-Column Insights: Tier Breakdown & Research Timing */}
      <div className="insights-grid">
        <div className="panel">
          <div className="panel-header">
            <h3 className="panel-title" style={{ fontSize: 16 }}>
              <TrendingUp size={15} color="#10b981" /> Elite, Starter & Sleeper Depth
            </h3>
          </div>
          <div className="table-wrap">
            <table className="board-table">
              <thead>
                <tr>
                  <th>Pos</th>
                  <th>Total</th>
                  <th>Elite</th>
                  <th>Starter</th>
                  <th>Sleepers</th>
                  <th>Avg Grade</th>
                </tr>
              </thead>
              <tbody>
                {groupMetrics
                  .filter((g) => g.count > 0)
                  .sort((a, b) => b.eliteCount * 10 + b.starterCount - (a.eliteCount * 10 + a.starterCount))
                  .map((g) => (
                    <tr key={g.pos} style={{ cursor: 'default' }}>
                      <td><span className="pos-pill">{g.pos}</span></td>
                      <td className="mono">{g.count}</td>
                      <td className="mono" style={{ color: g.eliteCount ? '#34d399' : 'var(--text-muted)', fontWeight: 700 }}>{g.eliteCount}</td>
                      <td className="mono" style={{ color: g.starterCount ? '#7dd3fc' : 'var(--text-muted)', fontWeight: 700 }}>{g.starterCount}</td>
                      <td className="mono" style={{ color: g.sleeperCount ? '#fbbf24' : 'var(--text-muted)', fontWeight: 700 }}>{g.sleeperCount}</td>
                      <td className="mono">{g.avgGrade.toFixed(1)}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="panel">
          <div className="panel-header">
            <h3 className="panel-title" style={{ fontSize: 16 }}>
              <Clock size={15} color="#f59e0b" /> Position Timing Guide (M27 Research)
            </h3>
          </div>
          <div className="panel-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ background: 'var(--bg-elevated)', padding: 14, borderRadius: 10, borderLeft: '3px solid #f59e0b' }}>
              <div style={{ fontWeight: 700, color: '#fbbf24', marginBottom: 5 }}>Get Early (High Scarcity / Steep Drop-Off)</div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 6 }}>
                {['QB', 'LT', 'RT', 'LEDGE', 'REDGE', 'SAM', 'WILL', 'SS'].map((p) => (
                  <span key={p} className="pos-pill">{p}</span>
                ))}
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                Top-end quality concentrates early and falls off sharply after Round 2. Prioritize these in Rounds 1–2 when this class grades Strong+.
              </div>
            </div>

            <div style={{ background: 'var(--bg-elevated)', padding: 14, borderRadius: 10, borderLeft: '3px solid #10b981' }}>
              <div style={{ fontWeight: 700, color: '#34d399', marginBottom: 5 }}>Can Wait (Deep Mid/Late Round Value)</div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 6 }}>
                {['CB', 'DT', 'FS', 'MIKE'].map((p) => (
                  <span key={p} className="pos-pill">{p}</span>
                ))}
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                High-grade starters and elite combine athletes reliably survive into Rounds 3–5 here. Prime targets for your Sleeper Finder.
              </div>
            </div>

            <div style={{ background: 'var(--bg-elevated)', padding: 14, borderRadius: 10, borderLeft: '3px solid #64748b' }}>
              <div style={{ fontWeight: 700, color: '#cbd5e1', marginBottom: 5 }}>Specialists (Undrafted / Pick 7)</div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 6 }}>
                {['K', 'P'].map((p) => (
                  <span key={p} className="pos-pill">{p}</span>
                ))}
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                Madden 27 generates 5 K and 6 P every class with solid baseline OVR—never burn mid-round capital.
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
