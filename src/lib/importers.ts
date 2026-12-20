import * as XLSX from 'xlsx';
import type {
  DraftStatus,
  PhysicalTier,
  Position,
  ProjectedRound,
  Prospect,
  ScoredProspect,
  SkillLetter,
} from '../types/scouting';
import {
  DEFAULT_SKILL_WEIGHTS,
  getBenchmarks,
  normalizePosition,
} from './scoring';

function makeId(prefix = 'p'): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`;
}

function cleanTier(val: unknown): PhysicalTier {
  const s = String(val ?? '').trim().toLowerCase();
  const map: Record<string, PhysicalTier> = {
    elite: 'Elite',
    great: 'Great',
    good: 'Good',
    solid: 'Solid',
    decent: 'Decent',
    marginal: 'Marginal',
    poor: 'Poor',
  };
  return map[s] ?? '';
}

function cleanLetter(val: unknown): SkillLetter {
  const s = String(val ?? '').trim().toUpperCase();
  if (s === 'A' || s === 'B' || s === 'C' || s === 'D' || s === 'F') return s;
  return '';
}

function cleanRound(val: unknown): ProjectedRound {
  const s = String(val ?? '').trim().toUpperCase();
  if (s === 'TOP 5' || s === 'TOP5') return 'TOP 5';
  if (s === '1' || s === 'RD 1' || s === 'ROUND 1') return '1';
  if (s === '1-2' || s === '1ST-2ND' || s === '2') return '1-2';
  if (s === '2-3' || s === '3') return '2-3';
  if (s === '3-4' || s === '4') return '3-4';
  if (s === 'DAY 3' || s === 'DAY3' || s === '5' || s === '6' || s === '7' || s === '5-7') return 'DAY 3';
  if (s === 'UND' || s === 'UDFA' || s === 'UNDRAFTED') return 'UND';
  return '';
}

function cleanDrafted(val: unknown): DraftStatus {
  const s = String(val ?? '').trim().toLowerCase();
  if (s === 'me' || s === 'mine') return 'Me';
  if (s === 'yes' || s === 'taken' || s === 'drafted') return 'Yes';
  return 'N/A';
}

function numOrNull(val: unknown): number | null {
  if (val === null || val === undefined || val === '') return null;
  const n = Number(val);
  return Number.isFinite(n) && n > 0 ? n : null;
}

/**
 * Parses Adam's M27 Scouting Sheet Final.xlsx (GM Tool sheet) or compatible spreadsheet.
 */
export async function importExcelFile(file: File): Promise<{ name: string; prospects: Prospect[] }> {
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: 'array' });
  const sheetName =
    wb.SheetNames.find((n) => n.toLowerCase().includes('gm tool')) ??
    wb.SheetNames.find((n) => n.toLowerCase().includes('draft') || n.toLowerCase().includes('board')) ??
    wb.SheetNames[0];

  const ws = wb.Sheets[sheetName];
  if (!ws) throw new Error('Could not find a readable worksheet in this Excel file.');

  const prospects: Prospect[] = [];

  // Helper to read cell by Excel column letter + 1-based row
  const cell = (col: string, row: number): unknown => {
    const c = ws[`${col}${row}`];
    return c ? c.v : undefined;
  };

  // Detect whether this is the exact GM Tool layout (Row 4 header G4 contains PROSPECT)
  const g4 = String(cell('G', 4) ?? '').toUpperCase();
  const e4 = String(cell('E', 4) ?? '').toUpperCase();
  const isGmToolLayout = g4.includes('PROSPECT') || e4 === 'POS';

  if (isGmToolLayout) {
    const range = XLSX.utils.decode_range(ws['!ref'] ?? 'A1:BQ250');
    const maxRow = Math.min(range.e.r + 1, 500);
    for (let r = 5; r <= maxRow; r++) {
      const nameRaw = String(cell('G', r) ?? '').trim();
      if (!nameRaw) continue;
      const pos = normalizePosition(String(cell('E', r) ?? ''));
      if (!pos) continue;

      const skills: SkillLetter[] = [
        cleanLetter(cell('AP', r)),
        cleanLetter(cell('AS', r)),
        cleanLetter(cell('AV', r)),
        cleanLetter(cell('AY', r)),
        cleanLetter(cell('BB', r)),
        cleanLetter(cell('BE', r)),
        cleanLetter(cell('BH', r)),
      ];

      prospects.push({
        id: makeId('xl'),
        name: nameRaw,
        pos,
        age: Number(cell('H', r)) || 22,
        height: String(cell('J', r) ?? '').trim() || "6'1\"",
        weight: Number(cell('K', r)) || 215,
        round: cleanRound(cell('N', r)),
        accTier: cleanTier(cell('P', r)),
        agiTier: cleanTier(cell('R', r)),
        codTier: cleanTier(cell('T', r)),
        jmpTier: cleanTier(cell('V', r)),
        spdTier: cleanTier(cell('X', r)),
        strTier: cleanTier(cell('Z', r)),
        thpTier: cleanTier(cell('AB', r)),
        forty: numOrNull(cell('AE', r)),
        bench: numOrNull(cell('AH', r)),
        threeCone: numOrNull(cell('AJ', r)),
        shuttle: numOrNull(cell('AL', r)),
        vert: numOrNull(cell('AN', r)),
        skills,
        extraSkill: cleanLetter(cell('BK', r)),
        drafted: cleanDrafted(cell('B', r)),
        notes: '',
      });
    }
  } else {
    // Generic CSV/XLSX table fallback
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws, { defval: '' });
    for (const row of rows) {
      const name = String(row.Name ?? row.name ?? row["PROSPECT'S NAME"] ?? row.Player ?? '').trim();
      const pos = normalizePosition(String(row.Pos ?? row.POS ?? row.Position ?? row.position ?? ''));
      if (!name || !pos) continue;
      prospects.push({
        id: makeId('xl'),
        name,
        pos,
        age: Number(row.Age ?? row.AGE) || 22,
        height: String(row.Height ?? row.HEIGHT ?? "6'1\""),
        weight: Number(row.Weight ?? row.WT ?? 215),
        round: cleanRound(row.Round ?? row.ROUND ?? row.Proj_Round),
        accTier: cleanTier(row.ACC),
        agiTier: cleanTier(row.AGI),
        codTier: cleanTier(row.COD),
        jmpTier: cleanTier(row.JMP),
        spdTier: cleanTier(row.SPD),
        strTier: cleanTier(row.STR),
        thpTier: cleanTier(row.THP),
        forty: numOrNull(row['40'] ?? row.Forty),
        bench: numOrNull(row.Bench ?? row.BENCH),
        threeCone: numOrNull(row['3 Cone'] ?? row.ThreeCone),
        shuttle: numOrNull(row.Shuttle),
        vert: numOrNull(row['Vert. Jump'] ?? row.Vert),
        skills: [
          cleanLetter(row.Skill1 ?? row['1']),
          cleanLetter(row.Skill2 ?? row['2']),
          cleanLetter(row.Skill3 ?? row['3']),
          cleanLetter(row.Skill4 ?? row['4']),
          cleanLetter(row.Skill5 ?? row['5']),
          cleanLetter(row.Skill6 ?? row['6']),
          cleanLetter(row.Skill7 ?? row['7']),
        ],
        drafted: cleanDrafted(row.Drafted ?? row.DRAFTED),
        notes: String(row.Notes ?? ''),
      });
    }
  }

  return {
    name: file.name.replace(/\.(xlsx|xls|csv)$/i, ''),
    prospects,
  };
}

/**
 * Exports scored prospects cleanly to an Excel (.xlsx) workbook.
 */
export function exportToExcel(className: string, prospects: ScoredProspect[]): void {
  const rows = prospects.map((p) => {
    const weights = DEFAULT_SKILL_WEIGHTS[p.pos] ?? [];
    return {
      DRAFTED: p.drafted,
      RANK: p.overallRank,
      'POS RANK': p.posRank,
      POS: p.pos,
      NAME: p.name,
      TIER: p.tier,
      SLEEPER: p.isSleeper ? 'YES' : '',
      GRADE: p.breakdown.grade,
      LETTER: p.breakdown.letterGrade,
      AGE: p.age,
      HEIGHT: p.height,
      WT: p.weight,
      ROUND: p.round,
      ACC: p.accTier,
      AGI: p.agiTier,
      COD: p.codTier,
      JMP: p.jmpTier,
      SPD: p.spdTier,
      STR: p.strTier,
      THP: p.thpTier,
      '40': p.forty ?? '',
      Bench: p.bench ?? '',
      '3 Cone': p.threeCone ?? '',
      Shuttle: p.shuttle ?? '',
      'Vert. Jump': p.vert ?? '',
      'Skill 1': p.skills[0] ? `${p.skills[0]} (${weights[0]?.attr ?? 'AWR'})` : '',
      'Skill 2': p.skills[1] ? `${p.skills[1]} (${weights[1]?.attr ?? ''})` : '',
      'Skill 3': p.skills[2] ? `${p.skills[2]} (${weights[2]?.attr ?? ''})` : '',
      'Skill 4': p.skills[3] ? `${p.skills[3]} (${weights[3]?.attr ?? ''})` : '',
      'Skill 5': p.skills[4] ? `${p.skills[4]} (${weights[4]?.attr ?? ''})` : '',
      'Skill 6': p.skills[5] ? `${p.skills[5]} (${weights[5]?.attr ?? ''})` : '',
      'Skill 7': p.skills[6] ? `${p.skills[6]} (${weights[6]?.attr ?? ''})` : '',
      NOTES: p.notes,
      'POST-DRAFT OVR': p.postDraftOvr ?? '',
    };
  });

  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Big Board');
  const safeName = className.replace(/[^a-zA-Z0-9_-]+/g, '_').slice(0, 50) || 'M27_Scouting_Board';
  XLSX.writeFile(wb, `${safeName}.xlsx`);
}

// Verified binary CAREERDRAFT-* offsets from Madden 27 (0x46 header, 5,876-byte records)
const BINARY_POS_CODE: Record<number, Position | null> = {
  0: 'QB', 1: 'HB', 2: 'FB', 3: 'WR', 4: 'TE',
  5: 'LT', 6: 'LG', 7: 'C', 8: 'RG', 9: 'RT',
  10: 'LEDGE', 11: 'REDGE', 12: 'DT',
  13: 'SAM', 14: 'MIKE', 15: 'WILL',
  16: 'CB', 17: 'FS', 18: 'SS', 19: 'K', 20: 'P',
  21: null, // Pos21 (long snapper)
};

const RATING_OFFSETS: Record<string, number> = {
  ACC: 0x1656, SPD: 0x1657, AWR: 0x1658, BCV: 0x1659, BSH: 0x165a,
  SPM: 0x165c, CAR: 0x165d, CAT: 0x165e, CIT: 0x165f, JMP: 0x1660,
  FMV: 0x1661, TAK: 0x1662, JKE: 0x1665, COD: 0x1666, KAC: 0x1667,
  KPW: 0x1668, LBK: 0x166a, PRS: 0x166c, PBP: 0x166d, PBF: 0x166e,
  PBK: 0x166f, TOR: 0x1671, POW: 0x1672, PMV: 0x1673, MCV: 0x1674,
  PUR: 0x1675, RLS: 0x1676, DRR: 0x1677, MRR: 0x1678, SRR: 0x1679,
  RBP: 0x167a, RBF: 0x167b, RBK: 0x167c, AGI: 0x167f, TRK: 0x1682,
  STR: 0x1683, PRC: 0x1684, DAC: 0x1685, TUP: 0x1686, SAC: 0x1688,
  MAC: 0x1689, THP: 0x168a, PAC: 0x168b, SFA: 0x168d, ZCV: 0x168e,
};

function readCString(bytes: Uint8Array, start: number, maxLen: number): string {
  let end = start;
  while (end < start + maxLen && bytes[end] !== 0) end++;
  return new TextDecoder('latin1').decode(bytes.subarray(start, end)).trim();
}

function ratingToLetter(v: number): SkillLetter {
  if (v >= 78) return 'A';
  if (v >= 71) return 'B';
  if (v >= 64) return 'C';
  if (v >= 57) return 'D';
  return 'F';
}

function ratingToTier(pos: Position, attr: 'ACC' | 'AGI' | 'COD' | 'JMP' | 'SPD' | 'STR' | 'THP', v: number): PhysicalTier {
  if (attr === 'THP') {
    if (v >= 94) return 'Elite';
    if (v >= 92) return 'Great';
    if (v >= 90) return 'Good';
    if (v >= 87) return 'Solid';
    if (v >= 84) return 'Decent';
    if (v >= 81) return 'Marginal';
    return 'Poor';
  }
  const bm = getBenchmarks();
  const posMeta = (bm.positions as Record<string, { physThresholds: Record<string, number[]> }>)[pos];
  const t = posMeta?.physThresholds?.[attr] ?? [92, 87, 82, 76, 70, 64];
  if (v >= t[0]) return 'Elite';
  if (v >= t[1]) return 'Great';
  if (v >= t[2]) return 'Good';
  if (v >= t[3]) return 'Solid';
  if (v >= t[4]) return 'Decent';
  if (v >= t[5]) return 'Marginal';
  return 'Poor';
}

function invVert(jmp: number): number {
  if (jmp >= 99) return 43.0;
  if (jmp >= 94) return Number((40.6 + (jmp - 94) * 0.5).toFixed(1));
  if (jmp >= 92) return Number((39.1 + (jmp - 92) * 0.75).toFixed(1));
  if (jmp >= 64) return Number((25.1 + (jmp - 64) * 0.5).toFixed(1));
  return 24.5;
}

/**
 * Parses a raw Madden 27 CAREERDRAFT-* binary export directly in the browser,
 * converting ratings into spoiler-free scouting tiers, combines, and A-F skill grades.
 */
export async function importCareerDraftBinary(
  file: File,
  maxProspects = 220
): Promise<{ name: string; prospects: Prospect[] }> {
  const buf = await file.arrayBuffer();
  if (buf.byteLength < 0x46 + 5876) {
    throw new Error('File is too small to be a valid Madden 27 CAREERDRAFT export.');
  }
  const view = new DataView(buf);
  const bytes = new Uint8Array(buf);
  const count = view.getUint32(0x42, true);
  const recSize = 5876;

  if (count === 0 || count > 500 || 0x46 + count * recSize > buf.byteLength) {
    throw new Error('Unrecognized CAREERDRAFT file header or record length.');
  }

  const parsed: Prospect[] = [];

  for (let i = 0; i < count; i++) {
    const base = 0x46 + i * recSize;
    const pos = BINARY_POS_CODE[bytes[base + 0x164e]];
    if (!pos) continue;

    const first = readCString(bytes, base + 0x1600, 21);
    const last = readCString(bytes, base + 0x1615, 21);
    if (!first && !last) continue;

    const age = bytes[base + 0x164a];
    const heightIn = bytes[base + 0x164b];
    const weight = bytes[base + 0x164c] + 160;
    const pickInRound = view.getUint16(base + 0x1652, true);
    const projRoundNum = bytes[base + 0x1654];
    const overallProjPick =
      projRoundNum >= 1 && projRoundNum <= 7
        ? (projRoundNum - 1) * 32 + pickInRound
        : 224 + pickInRound;

    const round: ProjectedRound =
      projRoundNum === 1 && pickInRound <= 5
        ? 'TOP 5'
        : projRoundNum === 1
          ? '1'
          : projRoundNum === 2
            ? '1-2'
            : projRoundNum === 3
              ? '2-3'
              : projRoundNum === 4
                ? '3-4'
                : projRoundNum >= 5 && projRoundNum <= 7
                  ? 'DAY 3'
                  : 'UND';

    const r = (key: string): number => bytes[base + (RATING_OFFSETS[key] ?? 0x1658)];

    const spd = r('SPD');
    const acc = r('ACC');
    const agi = r('AGI');
    const cod = r('COD');
    const jmp = r('JMP');
    const str = r('STR');
    const thp = r('THP');

    const posWeights = DEFAULT_SKILL_WEIGHTS[pos] ?? [];
    const skills: SkillLetter[] = posWeights.map(({ attr }) => {
      if (attr === 'RBP/F') return ratingToLetter(Math.round((r('RBP') + r('RBF')) / 2));
      if (attr === 'PBP/F') return ratingToLetter(Math.round((r('PBP') + r('PBF')) / 2));
      if (attr === 'IMP') return ratingToLetter(r('LBK'));
      if (attr === 'SPN') return ratingToLetter(r('SPM'));
      return ratingToLetter(r(attr));
    });
    while (skills.length < 7) skills.push('');

    parsed.push({
      id: makeId('cd'),
      name: `${first} ${last}`.trim(),
      pos,
      age,
      height: `${Math.floor(heightIn / 12)}'${heightIn % 12}"`,
      heightIn,
      weight,
      round,
      projRank: overallProjPick,
      accTier: ratingToTier(pos, 'ACC', acc),
      agiTier: ratingToTier(pos, 'AGI', agi),
      codTier: ratingToTier(pos, 'COD', cod),
      jmpTier: ratingToTier(pos, 'JMP', jmp),
      spdTier: ratingToTier(pos, 'SPD', spd),
      strTier: ratingToTier(pos, 'STR', str),
      thpTier: pos === 'QB' ? ratingToTier(pos, 'THP', thp) : '',
      forty: Number((4.2 + (100 - spd) * 0.03).toFixed(2)),
      bench: Math.max(8, Math.min(45, str - 54)),
      threeCone: Number((6.47 + (100 - acc) * 0.042).toFixed(2)),
      shuttle: Number((3.8 + (100 - agi) * 0.032).toFixed(2)),
      vert: invVert(jmp),
      skills,
      extraSkill: '',
      drafted: 'N/A',
      notes: '',
    });
  }

  parsed.sort((a, b) => (a.projRank ?? 999) - (b.projRank ?? 999));

  return {
    name: file.name.replace(/^CAREERDRAFT-/i, 'M27 Class — '),
    prospects: parsed.slice(0, maxProspects),
  };
}
