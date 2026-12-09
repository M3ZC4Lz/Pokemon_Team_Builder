export interface Stats {
  hp: number;
  atk: number;
  def: number;
  spa: number;
  spd: number;
  spe: number;
}

export interface Move {
  name: string;
  type: string;
  category: 'PHYSICAL' | 'SPECIAL' | 'STATUS';
}

export interface Member {
  name: string;
  types: string[];
  stats: Stats;
  ability: string;
  item: string | null;
  nature: string;
  moves: Move[];
}

export interface Team {
  members: Member[];
  format: 'single' | 'double';
  regulation: string;
}

// ---- Analysis result types ----

export interface TypeCoverage {
  // For each type, count of members that can hit it super-effectively
  offensive: Record<string, number>;
  // Types that no member can hit super-effectively
  gaps: string[];
  // Types hit super-effectively by 2+ members (redundancy)
  redundant: string[];
}

export interface WeaknessAnalysis {
  // For each type, count of members weak to it
  counts: Record<string, number>;
  // Types where 3+ members are weak (critical)
  critical: string[];
  // Types where exactly 2 members are weak (warning)
  warning: string[];
}

export interface DefensiveCoverage {
  // For each type, count of members that resist it
  resists: Record<string, number>;
  // For each type, count of members immune to it
  immunities: Record<string, number>;
}

export interface SpeedControl {
  controllers: { name: string; moves: string[] }[];
  tiers: { fast: string[]; mid: string[]; slow: string[] };
  trickRoom: boolean;
  tailwind: boolean;
  thunderWave: boolean;
}

export interface RoleDistribution {
  roles: Record<string, string[]>;
  counts: Record<string, number>;
}

export interface AnalysisResult {
  memberCount: number;
  typeCoverage: TypeCoverage;
  weakness: WeaknessAnalysis;
  defensive: DefensiveCoverage;
  speedControl: SpeedControl;
  roles: RoleDistribution;
  summary: string[];
}
