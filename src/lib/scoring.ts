import type {
  FormulaSettings,
  HistoricalComp,
  PhysicalTier,
  Position,
  ProjectedRound,
  Prospect,
  ProspectTier,
  ScoreBreakdown,
  ScoredProspect,
  SkillLetter,
  SkillWeightEntry,
} from '../types/scouting';
import benchmarksData from '../data/maddenBenchmarks.json';

export const ALL_POSITIONS: Position[] = [
  'QB', 'HB', 'FB', 'WR', 'TE',
  'LT', 'LG', 'C', 'RG', 'RT',
  'LEDGE', 'REDGE', 'DT',
  'MIKE', 'SAM', 'WILL',
  'CB', 'FS', 'SS',
  'K', 'P',
];

export const POSITION_GROUPS: { label: string; positions: Position[] }[] = [
  { label: 'Offense — Skill', positions: ['QB', 'HB', 'WR', 'TE', 'FB'] },
  { label: 'Offense — Line', positions: ['LT', 'LG', 'C', 'RG', 'RT'] },
  { label: 'Defense — Front 7', positions: ['LEDGE', 'REDGE', 'DT', 'MIKE', 'SAM', 'WILL'] },
  { label: 'Defense — Secondary', positions: ['CB', 'FS', 'SS'] },
  { label: 'Special Teams', positions: ['K', 'P'] },
];

export const PHYSICAL_TIERS: PhysicalTier[] = [
  'Elite', 'Great', 'Good', 'Solid', 'Decent', 'Marginal', 'Poor',
];

export const SKILL_LETTERS: SkillLetter[] = ['A', 'B', 'C', 'D', 'F'];

export const PROJECTED_ROUNDS: ProjectedRound[] = [
  'TOP 5', '1', '1-2', '2-3', '3-4', 'DAY 3', 'UND',
];

export const DEFAULT_POS_BONUSES: Record<Position, number> = {
  QB: 2.0,
  LEDGE: 2.5,
  REDGE: 2.5,
  CB: 2.0,
  WR: 1.75,
  TE: 1.5,
  LT: 1.5,
  RT: 1.5,
  LG: 1.5,
  RG: 1.5,
  C: 1.5,
  DT: 1.5,
  HB: 1.25,
  FS: 1.0,
  SS: 1.0,
  WILL: 1.0,
  MIKE: 0.75,
  SAM: 0.75,
  FB: 0.0,
  K: 0.0,
  P: 0.0,
};

export const DEFAULT_SKILL_WEIGHTS: Record<Position, SkillWeightEntry[]> = {
  QB: [
    { attr: 'AWR', weight: 1.31 },
    { attr: 'SAC', weight: 1.03 },
    { attr: 'MAC', weight: 1.03 },
    { attr: 'DAC', weight: 1.03 },
    { attr: 'TUP', weight: 1.03 },
    { attr: 'PAC', weight: 1.03 },
    { attr: 'TOR', weight: 0.54 },
  ],
  HB: [
    { attr: 'AWR', weight: 1.98 },
    { attr: 'BCV', weight: 1.14 },
    { attr: 'CAR', weight: 1.98 },
    { attr: 'JKE', weight: 0.8 },
    { attr: 'SPN', weight: 0.72 },
    { attr: 'TRK', weight: 0.21 },
    { attr: 'SFA', weight: 0.16 },
  ],
  FB: [
    { attr: 'AWR', weight: 1.97 },
    { attr: 'CAR', weight: 1.03 },
    { attr: 'LBK', weight: 1.98 },
    { attr: 'RBK', weight: 0.8 },
    { attr: 'CAT', weight: 0.58 },
    { attr: 'TRK', weight: 0.38 },
    { attr: 'PBK', weight: 0.26 },
  ],
  WR: [
    { attr: 'AWR', weight: 1.19 },
    { attr: 'CAT', weight: 1.24 },
    { attr: 'CIT', weight: 1.19 },
    { attr: 'SRR', weight: 1.09 },
    { attr: 'MRR', weight: 1.01 },
    { attr: 'DRR', weight: 0.64 },
    { attr: 'RLS', weight: 0.63 },
  ],
  TE: [
    { attr: 'AWR', weight: 1.54 },
    { attr: 'CAT', weight: 1.24 },
    { attr: 'CIT', weight: 1.18 },
    { attr: 'SRR', weight: 0.88 },
    { attr: 'MRR', weight: 0.72 },
    { attr: 'DRR', weight: 0.51 },
    { attr: 'RBK', weight: 0.93 },
  ],
  LT: [
    { attr: 'AWR', weight: 1.1 },
    { attr: 'RBK', weight: 1.34 },
    { attr: 'PBK', weight: 1.31 },
    { attr: 'IMP', weight: 0.32 },
    { attr: 'LBK', weight: 0.28 },
    { attr: 'RBP/F', weight: 1.34 },
    { attr: 'PBP/F', weight: 1.31 },
  ],
  LG: [
    { attr: 'AWR', weight: 1.16 },
    { attr: 'RBK', weight: 0.89 },
    { attr: 'PBK', weight: 1.41 },
    { attr: 'IMP', weight: 0.67 },
    { attr: 'LBK', weight: 0.56 },
    { attr: 'RBP/F', weight: 0.89 },
    { attr: 'PBP/F', weight: 1.41 },
  ],
  C: [
    { attr: 'AWR', weight: 1.43 },
    { attr: 'RBK', weight: 0.84 },
    { attr: 'PBK', weight: 1.37 },
    { attr: 'IMP', weight: 0.77 },
    { attr: 'LBK', weight: 0.38 },
    { attr: 'RBP/F', weight: 0.84 },
    { attr: 'PBP/F', weight: 1.37 },
  ],
  RG: [
    { attr: 'AWR', weight: 1.01 },
    { attr: 'RBK', weight: 0.93 },
    { attr: 'PBK', weight: 1.46 },
    { attr: 'IMP', weight: 0.62 },
    { attr: 'LBK', weight: 0.59 },
    { attr: 'RBP/F', weight: 0.93 },
    { attr: 'PBP/F', weight: 1.46 },
  ],
  RT: [
    { attr: 'AWR', weight: 1.28 },
    { attr: 'RBK', weight: 1.22 },
    { attr: 'PBK', weight: 1.29 },
    { attr: 'IMP', weight: 0.56 },
    { attr: 'LBK', weight: 0.15 },
    { attr: 'RBP/F', weight: 1.22 },
    { attr: 'PBP/F', weight: 1.29 },
  ],
  LEDGE: [
    { attr: 'AWR', weight: 1.51 },
    { attr: 'PRC', weight: 2.03 },
    { attr: 'BSH', weight: 0.26 },
    { attr: 'PMV', weight: 0.87 },
    { attr: 'FMV', weight: 1.2 },
    { attr: 'TAK', weight: 0.26 },
    { attr: 'PUR', weight: 0.86 },
  ],
  REDGE: [
    { attr: 'AWR', weight: 1.56 },
    { attr: 'PRC', weight: 1.64 },
    { attr: 'BSH', weight: 0.41 },
    { attr: 'PMV', weight: 0.93 },
    { attr: 'FMV', weight: 1.36 },
    { attr: 'TAK', weight: 0.38 },
    { attr: 'PUR', weight: 0.72 },
  ],
  DT: [
    { attr: 'AWR', weight: 0.94 },
    { attr: 'PRC', weight: 1.96 },
    { attr: 'BSH', weight: 1.73 },
    { attr: 'PMV', weight: 0.76 },
    { attr: 'FMV', weight: 0.4 },
    { attr: 'TAK', weight: 0.26 },
    { attr: 'PUR', weight: 0.95 },
  ],
  MIKE: [
    { attr: 'AWR', weight: 0.72 },
    { attr: 'PRC', weight: 2.17 },
    { attr: 'MCV', weight: 0.02 },
    { attr: 'ZCV', weight: 1.02 },
    { attr: 'POW', weight: 1.13 },
    { attr: 'TAK', weight: 0.22 },
    { attr: 'PUR', weight: 1.71 },
  ],
  SAM: [
    { attr: 'AWR', weight: 0.81 },
    { attr: 'PRC', weight: 1.63 },
    { attr: 'MCV', weight: 0.04 },
    { attr: 'ZCV', weight: 1.09 },
    { attr: 'POW', weight: 1.29 },
    { attr: 'TAK', weight: 0.34 },
    { attr: 'PUR', weight: 1.79 },
  ],
  WILL: [
    { attr: 'AWR', weight: 0.9 },
    { attr: 'PRC', weight: 1.69 },
    { attr: 'MCV', weight: 0.0 },
    { attr: 'ZCV', weight: 1.05 },
    { attr: 'POW', weight: 1.2 },
    { attr: 'TAK', weight: 0.37 },
    { attr: 'PUR', weight: 1.78 },
  ],
  CB: [
    { attr: 'AWR', weight: 1.5 },
    { attr: 'PRC', weight: 0.94 },
    { attr: 'MCV', weight: 0.65 },
    { attr: 'ZCV', weight: 0.94 },
    { attr: 'POW', weight: 1.3 },
    { attr: 'TAK', weight: 0.0 },
    { attr: 'PRS', weight: 1.67 },
  ],
  FS: [
    { attr: 'AWR', weight: 1.96 },
    { attr: 'PRC', weight: 1.32 },
    { attr: 'MCV', weight: 0.14 },
    { attr: 'ZCV', weight: 1.94 },
    { attr: 'POW', weight: 0.76 },
    { attr: 'TAK', weight: 0.15 },
    { attr: 'PUR', weight: 0.73 },
  ],
  SS: [
    { attr: 'AWR', weight: 1.71 },
    { attr: 'PRC', weight: 1.55 },
    { attr: 'MCV', weight: 0.19 },
    { attr: 'ZCV', weight: 1.57 },
    { attr: 'POW', weight: 0.9 },
    { attr: 'TAK', weight: 0.22 },
    { attr: 'PUR', weight: 0.86 },
  ],
  K: [
    { attr: 'AWR', weight: 2.87 },
    { attr: 'KPW', weight: 2.72 },
    { attr: 'KAC', weight: 1.41 },
  ],
  P: [
    { attr: 'AWR', weight: 2.91 },
    { attr: 'KPW', weight: 2.53 },
    { attr: 'KAC', weight: 1.57 },
  ],
};

export function createDefaultSettings(): FormulaSettings {
  return {
    awrBoost: 1.0,
    eliteStart: 90,
    eliteLinear: 15,
    eliteAccel: 1,
    tierCutoffs: {
      elite: 90,
      starter: 78,
      sleeperMinGrade: 68,
      sleeperRounds: ['3-4', 'DAY 3', 'UND'],
    },
    posBonuses: { ...DEFAULT_POS_BONUSES },
    skillWeights: JSON.parse(JSON.stringify(DEFAULT_SKILL_WEIGHTS)),
  };
}

const AGE_POINTS: Record<number, number> = {
  20: 100,
  21: 75,
  22: 50,
  23: 25,
  24: 0,
};

const ROUND_POINTS: Record<string, number> = {
  'TOP 5': 100,
  '1': 75,
  '1-2': 50,
  '2-3': 25,
  '3-4': 0,
  'DAY 3': -25,
  UND: -50,
};

const ROUND_EXPECTED_PICK: Record<string, number> = {
  'TOP 5': 3,
  '1': 18,
  '1-2': 38,
  '2-3': 70,
  '3-4': 105,
  'DAY 3': 165,
  UND: 235,
};

const PHYS_TIER_POINTS: Record<string, number> = {
  Elite: 100,
  Great: 75,
  Good: 50,
  Solid: 25,
  Decent: 0,
  Marginal: -25,
  Poor: -50,
};

const THP_TIER_POINTS: Record<string, number> = {
  Elite: 100,
  Great: 75,
  Good: 50,
  Solid: 0,
  Decent: -25,
  Marginal: -50,
  Poor: -75,
};

const THP_RANGES: Record<string, string> = {
  Elite: '94 to 99',
  Great: '92 to 93',
  Good: '90 to 91',
  Solid: '87 to 89',
  Decent: '84 to 86',
  Marginal: '81 to 83',
  Poor: '80 and below',
};

const SKILL_LETTER_POINTS: Record<string, number> = {
  A: 100,
  B: 60,
  C: 0,
  D: -20,
  F: -40,
};

const EXTRA_SKILL_POINTS: Record<string, number> = {
  A: 80,
  B: 75,
  C: 70,
  D: 65,
  F: 60,
};

export function applyEliteCurve(val: number, settings: FormulaSettings): number {
  if (val <= settings.eliteStart) return val;
  const d = val - settings.eliteStart;
  return settings.eliteStart + settings.eliteLinear * d + settings.eliteAccel * d * d;
}

export function calcThpEliteBonus(tier: PhysicalTier, settings: FormulaSettings): number {
  const midMap: Record<string, number> = { Elite: 96.5, Great: 92.5, Good: 90.5 };
  const mid = midMap[tier];
  if (!mid || mid <= settings.eliteStart) return 0;
  const d = mid - settings.eliteStart;
  return settings.eliteLinear * d + settings.eliteAccel * d * d + settings.eliteStart - mid;
}

export function estimateVertRating(vert: number | null): number {
  if (vert === null || Number.isNaN(vert) || vert <= 0) return 0;
  if (vert >= 43) return 99;
  if (vert > 42.5) return 98;
  if (vert > 42) return 97;
  if (vert > 41.5) return 96;
  if (vert > 41) return 95;
  if (vert > 40.5) return 94;
  if (vert > 39.75) return 93;
  if (vert > 39) return 92;
  if (vert > 38.5) return 91;
  if (vert > 38) return 90;
  if (vert > 37.5) return 89;
  if (vert > 37) return 88;
  if (vert > 36.5) return 87;
  if (vert > 36) return 86;
  if (vert > 35.5) return 85;
  if (vert > 35) return 84;
  if (vert > 34.5) return 83;
  if (vert > 34) return 82;
  if (vert > 33.5) return 81;
  if (vert > 33) return 80;
  if (vert > 32.5) return 79;
  if (vert > 32) return 78;
  if (vert > 31.5) return 77;
  if (vert > 31) return 76;
  if (vert > 30.5) return 75;
  if (vert > 30) return 74;
  if (vert > 29.5) return 73;
  if (vert > 29) return 72;
  if (vert > 28.5) return 71;
  if (vert > 28) return 70;
  if (vert > 27.5) return 69;
  if (vert > 27) return 68;
  if (vert > 26.5) return 67;
  if (vert > 26) return 66;
  if (vert > 25.5) return 65;
  if (vert > 25) return 64;
  return 60;
}

export function computeRawBreakdown(
  prospect: Prospect,
  settings: FormulaSettings
): Omit<ScoreBreakdown, 'grade' | 'letterGrade'> {
  const agePts = AGE_POINTS[prospect.age] ?? 0;
  const weightPts = prospect.weight ? Math.round(prospect.weight / 3.5) : 0;
  const roundPts = prospect.round ? (ROUND_POINTS[prospect.round] ?? -75) : -75;

  const physTiersPts =
    (PHYS_TIER_POINTS[prospect.accTier] ?? -75) +
    (PHYS_TIER_POINTS[prospect.agiTier] ?? -75) +
    (PHYS_TIER_POINTS[prospect.codTier] ?? -75) +
    (PHYS_TIER_POINTS[prospect.jmpTier] ?? -75) +
    (PHYS_TIER_POINTS[prospect.spdTier] ?? -75) +
    (PHYS_TIER_POINTS[prospect.strTier] ?? -75);

  const estSpd =
    prospect.forty && prospect.forty > 0
      ? Math.max(0, Math.min(99, 100 - Math.ceil((prospect.forty - 4.2) / 0.03)))
      : 0;
  const agCurved = applyEliteCurve(estSpd, settings);

  const estStr =
    prospect.bench && prospect.bench > 0
      ? Math.max(0, Math.min(99, Math.floor(100 - (46 - prospect.bench))))
      : 0;
  const aiCurved = applyEliteCurve(estStr, settings);

  const estAcc =
    prospect.threeCone && prospect.threeCone > 0
      ? Math.max(0, Math.min(99, Math.floor(100 - (prospect.threeCone - 6.47) / 0.042)))
      : 0;

  const estAgi =
    prospect.shuttle && prospect.shuttle > 0
      ? Math.max(0, Math.min(99, Math.floor(100 - (prospect.shuttle - 3.8) / 0.032)))
      : 0;

  const estJmp = estimateVertRating(prospect.vert);

  const combineBasePts = estSpd + estStr + estAcc + estAgi + estJmp;
  const eliteCurveBonusPts = (agCurved - estSpd) + (aiCurved - estStr);

  const posWeights = settings.skillWeights[prospect.pos] ?? DEFAULT_SKILL_WEIGHTS[prospect.pos] ?? [];
  let skillsWeightedPts = 0;
  const skillDetails: ScoreBreakdown['skillDetails'] = [];

  for (let i = 0; i < 7; i++) {
    const entry = posWeights[i];
    const letter = (prospect.skills?.[i] ?? '') as SkillLetter;
    const basePts = SKILL_LETTER_POINTS[letter] ?? 0;
    const w = entry ? entry.weight : 1.0;
    const mult = i === 0 ? w * settings.awrBoost : w;
    const pts = basePts * mult;
    skillsWeightedPts += pts;
    if (entry) {
      skillDetails.push({
        label: entry.attr,
        letter,
        weight: Number(mult.toFixed(2)),
        points: Number(pts.toFixed(1)),
      });
    }
  }

  const extraPts = prospect.extraSkill ? (EXTRA_SKILL_POINTS[prospect.extraSkill] ?? 0) : 0;
  skillsWeightedPts += extraPts;

  const isQb = prospect.pos === 'QB';
  const thpBase = THP_TIER_POINTS[prospect.thpTier] ?? -75;
  const thpBonus = calcThpEliteBonus(prospect.thpTier, settings);
  const qbThpPts = isQb ? thpBase + thpBonus : 0;

  const divisor = isQb ? 220 : 210;
  const posBonus = settings.posBonuses[prospect.pos] ?? DEFAULT_POS_BONUSES[prospect.pos] ?? 0;

  const numerator =
    agePts +
    weightPts +
    roundPts +
    physTiersPts +
    combineBasePts +
    eliteCurveBonusPts +
    skillsWeightedPts +
    qbThpPts;

  const rawScore = prospect.name.trim() ? numerator / divisor + posBonus : 0;
  const thpRange = THP_RANGES[prospect.thpTier] ?? '';

  const topSkillsText = skillDetails
    .slice(0, 4)
    .filter((s) => s.letter)
    .map((s) => `${s.letter} ${s.label}`)
    .join(', ');

  const summaryLine = `${estSpd || '—'} SPD, ${estAcc || '—'} ACC, ${estAgi || '—'} AGI, ${estStr || '—'} STR${
    isQb && thpRange ? `, ${thpRange} THP` : ''
  }${topSkillsText ? `, ${topSkillsText}` : ''}`;

  return {
    agePts,
    weightPts,
    roundPts,
    physTiersPts,
    combineBasePts,
    eliteCurveBonusPts: Number(eliteCurveBonusPts.toFixed(1)),
    skillsWeightedPts: Number(skillsWeightedPts.toFixed(1)),
    qbThpPts: Number(qbThpPts.toFixed(1)),
    posBonus,
    divisor,
    rawScore,
    estSpd,
    estStr,
    estAcc,
    estAgi,
    estJmp,
    thpRange,
    skillDetails,
    summaryLine,
  };
}

export function scoreProspectList(
  prospects: Prospect[],
  settings: FormulaSettings
): ScoredProspect[] {
  const rawItems = prospects.map((p) => ({
    prospect: p,
    raw: computeRawBreakdown(p, settings),
  }));

  const maxRaw = rawItems.reduce((acc, item) => Math.max(acc, item.raw.rawScore), 0);
  const normDenom = maxRaw + 0.1;

  const withGrades = rawItems.map(({ prospect, raw }) => {
    const grade = maxRaw > 0 && raw.rawScore > 0 ? Number(((raw.rawScore / normDenom) * 100).toFixed(1)) : 0;
    const letterGrade: ScoreBreakdown['letterGrade'] =
      grade === 0
        ? ''
        : grade > 89.5
          ? 'A'
          : grade > 79.5
            ? 'B'
            : grade > 69.5
              ? 'C'
              : grade > 59.5
                ? 'D'
                : 'F';

    const breakdown: ScoreBreakdown = {
      ...raw,
      grade,
      letterGrade,
    };

    const eliteMin = settings.tierCutoffs.elite;
    const starterMin = settings.tierCutoffs.starter;

    // Tier rules matching Adam's preferences:
    // Elite >= 90, Starter >= 78 (or high physicals + A/B AWR just below starter cutoff)
    const hasHighPhysicals =
      breakdown.eliteCurveBonusPts >= 45 ||
      [prospect.spdTier, prospect.accTier, prospect.strTier].filter((t) => t === 'Elite' || t === 'Great').length >= 2;
    const hasHighAwr = prospect.skills?.[0] === 'A' || prospect.skills?.[0] === 'B';

    let tier: ProspectTier = 'Depth';
    if (grade >= eliteMin) {
      tier = 'Elite';
    } else if (grade >= starterMin || (grade >= starterMin - 3 && hasHighPhysicals && hasHighAwr)) {
      tier = 'Starter';
    }

    return { prospect, breakdown, tier };
  });

  // Sort by grade desc, then rawScore desc
  withGrades.sort((a, b) => b.breakdown.grade - a.breakdown.grade || b.breakdown.rawScore - a.breakdown.rawScore);

  const posCounters: Partial<Record<Position, number>> = {};

  return withGrades.map((item, idx) => {
    const overallRank = idx + 1;
    const posRank = (posCounters[item.prospect.pos] ?? 0) + 1;
    posCounters[item.prospect.pos] = posRank;

    const expectedPick = item.prospect.projRank ?? (ROUND_EXPECTED_PICK[item.prospect.round] ?? 160);
    const valueDelta = expectedPick - overallRank;

    // Sleeper Finder logic (Projected after Round 3: 3-4, DAY 3, UND)
    const isLateRound = settings.tierCutoffs.sleeperRounds.includes(item.prospect.round);
    const sleeperReasons: string[] = [];
    let sleeperScore = 0;

    if (isLateRound) {
      if (item.breakdown.grade >= settings.tierCutoffs.sleeperMinGrade) {
        sleeperReasons.push(`Grade ${item.breakdown.grade} in ${item.prospect.round}`);
        sleeperScore += (item.breakdown.grade - settings.tierCutoffs.sleeperMinGrade) * 2.2 + 25;
      }
      if (item.breakdown.eliteCurveBonusPts >= 40) {
        const trait =
          item.breakdown.estSpd > settings.eliteStart
            ? `${item.breakdown.estSpd} SPD (${item.prospect.forty?.toFixed(2)}s)`
            : `${item.breakdown.estStr} STR (${item.prospect.bench} reps)`;
        sleeperReasons.push(`Elite combine curve: ${trait}`);
        sleeperScore += Math.min(45, item.breakdown.eliteCurveBonusPts / 4);
      }
      if (item.prospect.pos === 'QB' && (item.prospect.thpTier === 'Elite' || item.prospect.thpTier === 'Great')) {
        sleeperReasons.push(`${item.prospect.thpTier} Arm (${item.breakdown.thpRange} THP)`);
        sleeperScore += 22;
      }
      const abSkillCount = item.prospect.skills.filter((s) => s === 'A' || s === 'B').length;
      if (item.breakdown.skillsWeightedPts >= 220 || abSkillCount >= 3) {
        sleeperReasons.push(`${abSkillCount} A/B key skills`);
        sleeperScore += 18;
      }
      if (valueDelta >= 45 && item.breakdown.grade >= settings.tierCutoffs.sleeperMinGrade - 4) {
        sleeperReasons.push(`+${valueDelta} spots above projected draft slot`);
        sleeperScore += 15;
      }
    }

    const isSleeper =
      isLateRound &&
      (item.breakdown.grade >= settings.tierCutoffs.sleeperMinGrade ||
        (sleeperReasons.length >= 2 && item.breakdown.grade >= settings.tierCutoffs.sleeperMinGrade - 6));

    return {
      ...item.prospect,
      overallRank,
      posRank,
      breakdown: item.breakdown,
      tier: item.tier,
      isSleeper,
      sleeperScore: Math.round(sleeperScore),
      sleeperReasons,
      valueDelta,
    };
  });
}

export function findSimilarHistoricalComps(
  prospect: ScoredProspect,
  limit = 4
): HistoricalComp[] {
  const allComps = benchmarksData.historicalComps as HistoricalComp[];
  const samePos = allComps.filter((c) => c.pos === prospect.pos);
  const pool = samePos.length > 0 ? samePos : allComps;

  const letterNum = (l: SkillLetter | string | undefined) =>
    l === 'A' ? 5 : l === 'B' ? 4 : l === 'C' ? 3 : l === 'D' ? 2 : l === 'F' ? 1 : 3;

  const scored = pool.map((comp) => {
    const spdDiff = prospect.breakdown.estSpd ? Math.abs(prospect.breakdown.estSpd - comp.spd) / 15 : 0.4;
    const strDiff = prospect.breakdown.estStr ? Math.abs(prospect.breakdown.estStr - comp.str) / 18 : 0.4;
    const accDiff = prospect.breakdown.estAcc ? Math.abs(prospect.breakdown.estAcc - comp.acc) / 15 : 0.4;
    const wtDiff = prospect.weight ? Math.abs(prospect.weight - comp.weight) / 35 : 0.3;
    const gradeDiff = Math.abs(prospect.breakdown.grade - comp.grade) / 20;

    let skillDiff = 0;
    for (let i = 0; i < 5; i++) {
      skillDiff += Math.abs(letterNum(prospect.skills[i]) - letterNum(comp.skills[i])) / 4;
    }
    skillDiff /= 5;

    const dist = spdDiff * 0.25 + strDiff * 0.15 + accDiff * 0.12 + wtDiff * 0.1 + gradeDiff * 0.2 + skillDiff * 0.18;
    const similarity = Math.max(58, Math.min(99, Math.round((1 - Math.min(dist, 0.9)) * 100)));
    return { ...comp, similarity };
  });

  scored.sort((a, b) => (b.similarity ?? 0) - (a.similarity ?? 0));
  return scored.slice(0, limit);
}

export function normalizePosition(raw: string): Position | null {
  const s = raw.trim().toUpperCase();
  const map: Record<string, Position> = {
    QB: 'QB',
    HB: 'HB',
    RB: 'HB',
    FB: 'FB',
    WR: 'WR',
    TE: 'TE',
    LT: 'LT',
    LG: 'LG',
    C: 'C',
    RG: 'RG',
    RT: 'RT',
    LEDGE: 'LEDGE',
    LE: 'LEDGE',
    REDGE: 'REDGE',
    RE: 'REDGE',
    EDGE: 'LEDGE',
    DT: 'DT',
    IDL: 'DT',
    MIKE: 'MIKE',
    MLB: 'MIKE',
    ILB: 'MIKE',
    SAM: 'SAM',
    LOLB: 'SAM',
    WILL: 'WILL',
    ROLB: 'WILL',
    OLB: 'SAM',
    CB: 'CB',
    FS: 'FS',
    SS: 'SS',
    S: 'FS',
    K: 'K',
    P: 'P',
  };
  return map[s] ?? null;
}

export function getBenchmarks() {
  return benchmarksData;
}
