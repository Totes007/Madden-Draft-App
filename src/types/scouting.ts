export type Position =
  | 'QB'
  | 'HB'
  | 'FB'
  | 'WR'
  | 'TE'
  | 'LT'
  | 'LG'
  | 'C'
  | 'RG'
  | 'RT'
  | 'LEDGE'
  | 'REDGE'
  | 'DT'
  | 'MIKE'
  | 'SAM'
  | 'WILL'
  | 'CB'
  | 'FS'
  | 'SS'
  | 'K'
  | 'P';

export type PhysicalTier =
  | 'Elite'
  | 'Great'
  | 'Good'
  | 'Solid'
  | 'Decent'
  | 'Marginal'
  | 'Poor'
  | '';

export type SkillLetter = 'A' | 'B' | 'C' | 'D' | 'F' | '';

export type ProjectedRound =
  | 'TOP 5'
  | '1'
  | '1-2'
  | '2-3'
  | '3-4'
  | 'DAY 3'
  | 'UND'
  | '';

export type DraftStatus = 'N/A' | 'Yes' | 'Me';

export type ProspectTier = 'Elite' | 'Starter' | 'Depth';

export type NeedPriority = 'High' | 'Medium' | 'Low';

export interface Prospect {
  id: string;
  name: string;
  pos: Position;
  age: number;
  height: string;
  heightIn?: number;
  weight: number;
  round: ProjectedRound;
  projRank?: number;
  accTier: PhysicalTier;
  agiTier: PhysicalTier;
  codTier: PhysicalTier;
  jmpTier: PhysicalTier;
  spdTier: PhysicalTier;
  strTier: PhysicalTier;
  thpTier: PhysicalTier;
  forty: number | null;
  bench: number | null;
  threeCone: number | null;
  shuttle: number | null;
  vert: number | null;
  skills: SkillLetter[]; // 7 position-specific skill letter grades
  extraSkill?: SkillLetter; // Column BK optional 8th/extra grade
  drafted: DraftStatus;
  draftedPickLabel?: string;
  notes: string;
  // Optional post-draft history fields (never filled during pre-draft scouting)
  postDraftOvr?: number | null;
  postDraftNote?: string;
}

export interface ScoreBreakdown {
  agePts: number;
  weightPts: number;
  roundPts: number;
  physTiersPts: number;
  combineBasePts: number;
  eliteCurveBonusPts: number;
  skillsWeightedPts: number;
  qbThpPts: number;
  posBonus: number;
  divisor: number;
  rawScore: number;
  grade: number; // Normalized 0-100
  letterGrade: 'A' | 'B' | 'C' | 'D' | 'F' | '';
  estSpd: number;
  estStr: number;
  estAcc: number;
  estAgi: number;
  estJmp: number;
  thpRange: string;
  skillDetails: {
    label: string;
    letter: SkillLetter;
    weight: number;
    points: number;
  }[];
  summaryLine: string;
}

export interface PhysicalWeightProfile {
  SPD: number;
  ACC: number;
  AGI: number;
  COD: number;
  JMP: number;
  STR: number;
  THP: number;
}

export interface HistoricalComp {
  name: string;
  classTag: string;
  pos: Position;
  age: number;
  height: string;
  heightIn: number;
  weight: number;
  round: ProjectedRound;
  spd: number;
  acc: number;
  agi: number;
  cod: number;
  jmp: number;
  str: number;
  thp: number;
  forty: number;
  bench: number;
  skills: SkillLetter[];
  grade: number;
  trueOvr: number;
  source?: 'M27 Research' | 'Your Franchise';
  similarity?: number;
}

export interface ScoredProspect extends Prospect {
  overallRank: number;
  posRank: number;
  breakdown: ScoreBreakdown;
  tier: ProspectTier;
  isSleeper: boolean;
  sleeperScore: number;
  sleeperReasons: string[];
  valueDelta: number; // Projected slot minus Board Rank (positive = steal)
}

export interface SkillWeightEntry {
  attr: string;
  weight: number;
}

export interface FormulaSettings {
  awrBoost: number;
  eliteStart: number;
  eliteLinear: number;
  eliteAccel: number;
  usePositionPhysicalWeights?: boolean;
  tierCutoffs: {
    elite: number;
    starter: number;
    sleeperMinGrade: number;
    sleeperRounds: ProjectedRound[];
  };
  posBonuses: Record<Position, number>;
  skillWeights: Record<Position, SkillWeightEntry[]>;
  physicalWeights?: Record<Position, PhysicalWeightProfile>;
}

export interface TeamNeed {
  pos: Position;
  priority: NeedPriority;
  note: string;
}

export interface DraftPick {
  id: string;
  round: number;
  pickNumber: number;
  label: string;
  prospectId?: string | null;
}

export interface DraftAlert {
  id: string;
  label: string;
  type: 'top_sleeper' | 'top_need' | 'last_elite' | 'position_run' | 'custom_threshold';
  position?: Position | 'ALL';
  minGrade?: number;
  enabled: boolean;
}

export interface DraftClassDoc {
  id: string;
  ownerId: string;
  name: string;
  season: string;
  status: 'scouting' | 'draft_day' | 'completed';
  prospects: Prospect[];
  teamNeeds: TeamNeed[];
  myPicks: DraftPick[];
  alerts: DraftAlert[];
  settings: FormulaSettings;
  createdAt: string;
  updatedAt: string;
}

export interface SharedBoardDoc {
  id: string;
  ownerId: string;
  sourceClassId: string;
  ownerDisplayName: string;
  isPublic: boolean;
  name: string;
  season: string;
  prospects: Prospect[];
  teamNeeds: TeamNeed[];
  settings: FormulaSettings;
  createdAt: string;
  updatedAt: string;
}

export type ActiveTab =
  | 'big-board'
  | 'position-boards'
  | 'team-needs'
  | 'draft-day'
  | 'sleepers'
  | 'insights'
  | 'history';
