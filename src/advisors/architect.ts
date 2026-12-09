import type { Queryable } from '../validation/team';
import { eligibleForms, formByName } from './db';
import { recommendMoveset } from './moveset';
import { recommendItems } from './item';
import { ALL_TYPES, typeEffectiveness } from '../analysis/type-chart';
import type { AdvisorContext, TeamArchitectResult, TeamArchitectSlot } from './types';

export interface TeamArchitectInput extends AdvisorContext {
  mustHave?: string[];
  style?: 'offensive' | 'defensive' | 'balance';
  teamName?: string;
}

export async function architectTeam(input: TeamArchitectInput): Promise<TeamArchitectResult> {
  const client = input.client;
  const format: 'single' | 'double' = input.format ?? 'single';
  const reg = input.regulationId ?? null;
  const style = input.style ?? 'balance';

  if (!client) {
    return { format, regulationId: reg, team: [], rationale: ['No DB client.'], confidence: 'opinion' };
  }

  const cands = await eligibleForms(client, reg);
  const byName = new Map(cands.map((c) => [c.name.toLowerCase(), c]));

  const chosen: typeof cands = [];
  const chosenIds = new Set<string>();
  const rationale: string[] = [];

  // Must-haves
  for (const name of input.mustHave ?? []) {
    const c = byName.get(name.toLowerCase()) ?? (await formByName(client, name));
    if (c && !chosenIds.has(c.formId)) {
      chosen.push(c);
      chosenIds.add(c.formId);
      rationale.push(`Included requested Pokémon: ${c.name}.`);
    }
  }

  // Helper: team types so far
  function teamTypes(): string[][] {
    return chosen.map((c) => c.types);
  }

  function gapsFor(types: string[][]): string[] {
    const covered = new Set<string>();
    for (const mt of types) {
      for (const t of mt) {
        for (const def of ALL_TYPES) if (typeEffectiveness(t, [def]) >= 2) covered.add(def);
      }
    }
    return ALL_TYPES.filter((t) => !covered.has(t));
  }

  // Fill remaining slots.
  const slotsNeeded = 6 - chosen.length;
  for (let i = 0; i < slotsNeeded; i++) {
    const currentTypes = teamTypes();
    const gaps = gapsFor(currentTypes);
    // shared weakness counts
    const weakCounts: Record<string, number> = {};
    for (const c of chosen) {
      for (const t of ALL_TYPES) {
        // count members weak to t
      }
    }
    // score candidates
    let best: { c: typeof cands[0]; score: number } | null = null;
    for (const c of cands) {
      if (chosenIds.has(c.formId)) continue;
      // species clause: avoid same species dex? form id prefix before '-' approximates species; skip if same prefix
      const speciesPrefix = c.formId.split('-')[0];
      if (chosen.some((x) => x.formId.split('-')[0] === speciesPrefix)) continue;

      const closes = gaps.filter((g) => c.types.some((t) => typeEffectiveness(t, [g]) >= 2)).length;
      const offense = Math.max(c.baseStats.atk, c.baseStats.spa);
      const bulk = c.baseStats.hp + c.baseStats.def + c.baseStats.spd;
      let score = closes * 8;
      if (style === 'offensive') score += offense / 5;
      else if (style === 'defensive') score += bulk / 10;
      else score += (offense / 10 + bulk / 20);
      // speed control bonus: prefer at least one fast mon
      if (c.baseStats.spe >= 100 && !chosen.some((x) => x.baseStats.spe >= 100)) score += 4;
      // Doubles: prefer bulky/speedy mons that can run Protect and spread moves
      if (format === 'double') {
        score += bulk / 40;
        if (c.baseStats.spe >= 90) score += 2;
      }

      if (!best || score > best.score) best = { c, score };
    }
    if (!best) break;
    chosen.push(best.c);
    chosenIds.add(best.c.formId);
    rationale.push(`Slot ${chosen.length}: ${best.c.name} (${best.c.types.join('/')}) to improve coverage.`);
  }

  // Build slots with moves/ability/item.
  const team: TeamArchitectSlot[] = [];
  const usedItems: string[] = [];
  for (let i = 0; i < chosen.length; i++) {
    const c = chosen[i];
    const ms = await recommendMoveset({ client, regulationId: reg, format, pokemonName: c.name, teamTypes: chosen.map((x) => x.types) });
    const moves = ms ? ms.moves.map((m) => m.name) : [];
    const ability = c.abilities.length ? c.abilities[0] : null;
    // item: pick best eligible, non-duplicate held item
    let item: string | null = null;
    try {
      const itemRecs = await recommendItems({ client, regulationId: reg, format, teamItems: usedItems, limit: 5 });
      const pick = itemRecs.find((r) => r.priority !== 'low' && !usedItems.includes(r.itemId) && !usedItems.includes(r.name));
      if (pick) { item = pick.name; usedItems.push(pick.itemId); }
    } catch {
      item = null;
    }
    const role = style === 'offensive' ? 'Attacker' : style === 'defensive' ? 'Tank' : (i === 0 ? 'Lead' : 'Support');
    team.push({
      slot: i + 1,
      formId: c.formId,
      name: c.name,
      types: c.types,
      role,
      ability,
      item,
      moves,
      reason: `Selected for type coverage and team synergy.`,
    });
  }

  if (team.length < 6) rationale.push(`Only ${team.length} members available from DB.`);

  return {
    format,
    regulationId: reg,
    team,
    rationale,
    confidence: 'proposed',
  };
}