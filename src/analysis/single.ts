import { typeEffectiveness, ALL_TYPES } from './type-chart';
import type { Team, Member, AnalysisResult, TypeCoverage, WeaknessAnalysis, DefensiveCoverage, SpeedControl, RoleDistribution } from './types';

// ---- Speed control move detection ----
const SPEED_CONTROL_NAMES = new Set([
  'trick room', 'tailwind', 'thunder wave', 'icy wind', 'electroweb',
  'bulldoze', 'rock tomb', 'string shot',
]);

function hasSpeedControlMove(moves: string[]): string[] {
  return moves.filter((m) => SPEED_CONTROL_NAMES.has(m.toLowerCase()));
}

// ---- Role classification ----
function classifyRole(m: Member): string {
  const { stats, moves } = m;
  const hasStatusMoves = moves.some((mv) => mv.category === 'STATUS');
  const hasSetup = moves.some((mv) => /swords dance|nasty plot|dragon dance|calm mind|bulk up|coil|quiver dance|shell smash/i.test(mv.name));
  const hasPivot = moves.some((mv) => /u-turn|volt switch|parting shot|flip turn/i.test(mv.name));
  const isFast = stats.spe >= 100;
  const isBulky = stats.hp >= 90 && (stats.def >= 90 || stats.spd >= 90);
  const isOffensive = stats.atk >= 100 || stats.spa >= 100;

  if (hasPivot) return 'pivot';
  if (hasSetup && isOffensive) return 'setup-sweeper';
  if (isFast && isOffensive && !isBulky) return 'sweeper';
  if (isBulky && !isOffensive) return 'wall';
  if (isBulky && isOffensive) return 'tank';
  if (hasStatusMoves && !isOffensive) return 'support';
  return 'balanced';
}

// ---- Main analysis ----

export function analyzeSingle(team: Team): AnalysisResult {
  const members = team.members;
  const summary: string[] = [];

  // 1. Type Coverage (offensive)
  const offensive: Record<string, number> = {};
  for (const t of ALL_TYPES) offensive[t] = 0;

  for (const m of members) {
    const hitTypes = new Set<string>();
    for (const mv of m.moves) {
      if (mv.category === 'STATUS') continue;
      for (const dt of ALL_TYPES) {
        if (typeEffectiveness(mv.type, [dt]) >= 2) {
          hitTypes.add(dt);
        }
      }
    }
    for (const t of hitTypes) {
      offensive[t]++;
    }
  }

  const gaps = ALL_TYPES.filter((t) => offensive[t] === 0);
  const redundant = ALL_TYPES.filter((t) => offensive[t] >= 2);

  const typeCoverage: TypeCoverage = { offensive, gaps, redundant };

  // 2. Weakness Analysis
  const counts: Record<string, number> = {};
  for (const t of ALL_TYPES) counts[t] = 0;

  for (const m of members) {
    for (const at of ALL_TYPES) {
      const mult = typeEffectiveness(at, m.types);
      if (mult >= 2) {
        counts[at]++;
      }
    }
  }

  const critical = ALL_TYPES.filter((t) => counts[t] >= 3);
  const warning = ALL_TYPES.filter((t) => counts[t] === 2);

  const weakness: WeaknessAnalysis = { counts, critical, warning };

  if (critical.length > 0) {
    summary.push(`Critical shared weakness: ${critical.join(', ')} (${critical.map((t) => counts[t]).join(', ')} members)`);
  }
  if (gaps.length > 0) {
    summary.push(`Type coverage gaps: ${gaps.join(', ')}`);
  }

  // 3. Defensive Coverage
  const resists: Record<string, number> = {};
  const immunities: Record<string, number> = {};
  for (const t of ALL_TYPES) {
    resists[t] = 0;
    immunities[t] = 0;
  }

  for (const m of members) {
    for (const at of ALL_TYPES) {
      const mult = typeEffectiveness(at, m.types);
      if (mult === 0) immunities[at]++;
      else if (mult <= 0.5) resists[at]++;
    }
  }

  const defensive: DefensiveCoverage = { resists, immunities };

  // 4. Speed Control
  const controllers: { name: string; moves: string[] }[] = [];
  let trickRoom = false;
  let tailwind = false;
  let thunderWave = false;

  for (const m of members) {
    const scMoves = hasSpeedControlMove(m.moves.map((mv) => mv.name));
    if (scMoves.length > 0) {
      controllers.push({ name: m.name, moves: scMoves });
    }
    for (const mv of m.moves) {
      const lower = mv.name.toLowerCase();
      if (lower === 'trick room') trickRoom = true;
      if (lower === 'tailwind') tailwind = true;
      if (lower === 'thunder wave') thunderWave = true;
    }
  }

  // Speed tiers
  const fast: string[] = [];
  const mid: string[] = [];
  const slow: string[] = [];
  for (const m of members) {
    if (m.stats.spe >= 100) fast.push(m.name);
    else if (m.stats.spe >= 70) mid.push(m.name);
    else slow.push(m.name);
  }

  const speedControl: SpeedControl = {
    controllers,
    tiers: { fast, mid, slow },
    trickRoom,
    tailwind,
    thunderWave,
  };

  if (controllers.length === 0) {
    summary.push('No speed control moves detected');
  }

  // 5. Role Distribution
  const roles: Record<string, string[]> = {};
  const roleCounts: Record<string, number> = {};

  for (const m of members) {
    const role = classifyRole(m);
    if (!roles[role]) roles[role] = [];
    roles[role].push(m.name);
    roleCounts[role] = (roleCounts[role] || 0) + 1;
  }

  const roleDistribution: RoleDistribution = { roles, counts: roleCounts };

  return {
    memberCount: members.length,
    typeCoverage,
    weakness,
    defensive,
    speedControl,
    roles: roleDistribution,
    summary,
  };
}
