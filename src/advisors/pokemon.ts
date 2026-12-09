import type { Queryable } from '../validation/team';
import { ALL_TYPES, typeEffectiveness } from '../analysis/type-chart';
import { eligibleForms } from './db';
import type { AdvisorContext, PokemonCandidate, PokemonRecommendation } from './types';

export interface PokemonAdvisorInput extends AdvisorContext {
  teamTypes?: string[][]; // per member types
  desiredType?: string;   // filter candidates by type
  limit?: number;
}

export async function recommendPokemon(
  input: PokemonAdvisorInput,
): Promise<PokemonRecommendation[]> {
  const client = input.client;
  if (!client) return [];
  const reg = input.regulationId ?? null;
  const cands = await eligibleForms(client, reg);
  const teamTypes = input.teamTypes ?? [];
  // Determine type coverage gaps: types no member hits super-effectively.
  const covered = new Set<string>();
  for (const mt of teamTypes) {
    // For each member, its attacking types = its types (STAB). Mark types it hits SE.
    for (const t of mt) {
      for (const def of ALL_TYPES) {
        if (typeEffectiveness(t, [def]) >= 2) covered.add(def);
      }
    }
  }
  const gaps = ALL_TYPES.filter((t) => !covered.has(t));

  let filtered = cands;
  if (input.desiredType) {
    const dt = input.desiredType.toLowerCase();
    filtered = filtered.filter((c) => c.types.map((t) => t.toLowerCase()).includes(dt));
  }

  // Score candidates: number of gaps they close + bulk/offense heuristic.
  const scored = filtered.map((c) => {
    const closes = gaps.filter((g) =>
      c.types.some((t) => typeEffectiveness(t, [g]) >= 2),
    ).length;
    const offense = Math.max(c.baseStats.atk, c.baseStats.spa) + c.baseStats.spe / 2;
    const score = closes * 10 + offense / 10;
    return { c, closes, score };
  });

  scored.sort((a, b) => b.score - a.score);

  const limit = input.limit ?? 8;
  const out: PokemonRecommendation[] = [];
  for (const { c, closes } of scored.slice(0, limit)) {
    const evidence: string[] = [];
    if (gaps.length) {
      const closedList = gaps.filter((g) => c.types.some((t) => typeEffectiveness(t, [g]) >= 2));
      if (closedList.length) evidence.push(`Closes gaps: ${closedList.join(', ')}`);
    }
    if (c.abilities.length) evidence.push(`Abilities: ${c.abilities.join(', ')}`);
    evidence.push(`Types: ${c.types.join('/')}`);
    out.push({
      formId: c.formId,
      name: c.name,
      types: c.types,
      reason: closes > 0
        ? `Adds type coverage (${closes} gap${closes > 1 ? 's' : ''} closed) and fits the team's needs.`
        : `Eligible form with solid stats; consider for role coverage.`,
      evidence,
      priority: closes >= 2 ? 'high' : closes === 1 ? 'medium' : 'low',
      confidence: 'proposed',
    });
  }
  return out;
}