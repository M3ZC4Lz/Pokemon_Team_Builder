import { analyzeSingle } from './single';
import { typeEffectiveness } from './type-chart';
import type { Team, Member, AnalysisResult } from './types';

// ---- Double-specific move detection ----
const PROTECT_MOVES = new Set(['protect', 'detect', 'max guard', 'king\'s shield', 'spiky shield', 'baneful bunker', 'obstruct']);
const SPREAD_MOVES = new Set(['earthquake', 'surf', 'muddy water', 'dazzling gleam', 'heat wave', 'rock slide', 'discharge', 'hyper voice', 'blizzard', 'explosion', 'self-destruct', 'lava plume', 'water spout', 'eruption']);
const FIELD_MOVES = new Set(['trick room', 'tailwind', 'gravity', 'magic room', 'wonder room']);
const WEATHER_MOVES = new Set(['sunny day', 'rain dance', 'sandstorm', 'snowscape', 'hail']);
const TERRAIN_MOVES = new Set(['electric terrain', 'grassy terrain', 'misty terrain', 'psychic terrain']);
const REDIRECT_MOVES = new Set(['follow me', 'rage powder', 'spotlight']);
const FAKE_OUT = 'fake out';

function hasAnyMove(moves: string[], set: Set<string>): boolean {
  return moves.some((m) => set.has(m.toLowerCase()));
}

export function analyzeDouble(team: Team): AnalysisResult {
  const base = analyzeSingle(team);
  const members = team.members;
  const summary = [...base.summary];

  // ---- Protect usage ----
  const protectUsers = members.filter((m) => hasAnyMove(m.moves.map((mv) => mv.name), PROTECT_MOVES));
  if (protectUsers.length < 2) {
    summary.push(`Low protect coverage: only ${protectUsers.length} member(s) have Protect/Detect`);
  }

  // ---- Spread move coverage ----
  const spreadUsers = members.filter((m) => hasAnyMove(m.moves.map((mv) => mv.name), SPREAD_MOVES));
  if (spreadUsers.length === 0) {
    summary.push('No spread moves detected (Earthquake, Rock Slide, etc.)');
  }

  // ---- Redirect / Fake Out (lead tools) ----
  const redirectUsers = members.filter((m) => hasAnyMove(m.moves.map((mv) => mv.name), REDIRECT_MOVES));
  const fakeOutUsers = members.filter((m) =>
    m.moves.some((mv) => mv.name.toLowerCase() === FAKE_OUT),
  );

  if (redirectUsers.length === 0 && fakeOutUsers.length === 0) {
    summary.push('No redirection (Follow Me/Rage Powder) or Fake Out support detected');
  }

  // ---- Field effects ----
  const fieldUsers = members.filter((m) => hasAnyMove(m.moves.map((mv) => mv.name), FIELD_MOVES));
  const weatherUsers = members.filter((m) => hasAnyMove(m.moves.map((mv) => mv.name), WEATHER_MOVES));
  const terrainUsers = members.filter((m) => hasAnyMove(m.moves.map((mv) => mv.name), TERRAIN_MOVES));

  // ---- Spread damage risk: members weak to own spread moves ----
  const spreadRisk: string[] = [];
  for (const m of members) {
    for (const mv of m.moves) {
      if (SPREAD_MOVES.has(mv.name.toLowerCase())) {
        // Check if any teammate is weak to this move's type
        for (const teammate of members) {
          if (teammate.name === m.name) continue;
          const eff = typeEffectiveness(mv.type, teammate.types);
          if (eff >= 2) {
            spreadRisk.push(`${m.name}'s ${mv.name} hits teammate ${teammate.name} super-effectively`);
          }
        }
      }
    }
  }
  if (spreadRisk.length > 0) {
    summary.push(...spreadRisk);
  }

  // ---- Partner synergy: check if any member has an ability that benefits partner ----
  const PARTNER_ABILITIES = new Set(['intimidate', 'friend guard', 'battery', 'power spot']);
  const partnerSupport = members.filter((m) => PARTNER_ABILITIES.has(m.ability.toLowerCase()));

  // Add double-specific info to summary
  summary.push(`Protect users: ${protectUsers.length}, Spread users: ${spreadUsers.length}, Redirect: ${redirectUsers.length}, Fake Out: ${fakeOutUsers.length}`);
  if (fieldUsers.length > 0) summary.push(`Field effect users: ${fieldUsers.map((m) => m.name).join(', ')}`);
  if (weatherUsers.length > 0) summary.push(`Weather setters: ${weatherUsers.map((m) => m.name).join(', ')}`);
  if (terrainUsers.length > 0) summary.push(`Terrain setters: ${terrainUsers.map((m) => m.name).join(', ')}`);
  if (partnerSupport.length > 0) summary.push(`Partner support abilities: ${partnerSupport.map((m) => `${m.name} (${m.ability})`).join(', ')}`);

  return {
    ...base,
    summary,
  };
}
