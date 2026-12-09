import type { Queryable } from '../validation/team';
import { formByName, learnsetMoves } from './db';
import { ALL_TYPES, typeEffectiveness } from '../analysis/type-chart';
import type { AdvisorContext, MovesetRecommendation, MovesetMove } from './types';

export interface MovesetAdvisorInput extends AdvisorContext {
  pokemonName: string;
  teamTypes?: string[][];
}

export async function recommendMoveset(input: MovesetAdvisorInput): Promise<MovesetRecommendation | null> {
  const client = input.client;
  const isDouble = (input.format ?? 'single') === 'double';
  if (!client) return null;
  const form = await formByName(client, input.pokemonName);
  if (!form) return null;
  const moves = await learnsetMoves(client, form.formId);
  if (!moves.length) {
    return { formId: form.formId, name: form.name, moves: [], reason: 'No learnset in DB.', evidence: [] };
  }

  // Determine team coverage gaps.
  const covered = new Set<string>();
  for (const mt of input.teamTypes ?? []) {
    for (const t of mt) {
      for (const def of ALL_TYPES) if (typeEffectiveness(t, [def]) >= 2) covered.add(def);
    }
  }
  const gaps = ALL_TYPES.filter((t) => !covered.has(t));

  const chosen: MovesetMove[] = [];
  const chosenIds = new Set<string>();

  // 1. STAB moves: pick the highest-power move per STAB type (up to 2).
  const stabByType = new Map<string, typeof moves>();
  for (const m of moves) {
    if (!form.types.map((t) => t.toLowerCase()).includes(m.type.toLowerCase())) continue;
    if (!stabByType.has(m.type)) stabByType.set(m.type, []);
    stabByType.get(m.type)!.push(m);
  }
  for (const [t, ms] of stabByType) {
    if (chosen.length >= 2) break;
    // prefer highest power; fall back to first
    const sorted = [...ms].sort((a, b) => (b.power ?? 0) - (a.power ?? 0));
    const pick = sorted[0];
    chosen.push({ moveId: pick.moveId, name: pick.name, type: pick.type, category: pick.category, reason: `STAB (${t})` });
    chosenIds.add(pick.moveId);
  }

  // 2. Coverage moves for gaps.
  for (const gap of gaps) {
    if (chosen.length >= 3) break;
    const cands = moves
      .filter((m) => !chosenIds.has(m.moveId) && typeEffectiveness(m.type, [gap]) >= 2)
      .sort((a, b) => (b.power ?? 0) - (a.power ?? 0));
    const cand = cands[0];
    if (cand) {
      chosen.push({ moveId: cand.moveId, name: cand.name, type: cand.type, category: cand.category, reason: `Covers ${gap}` });
      chosenIds.add(cand.moveId);
    }
  }

  // 3. Utility: Protect if available (always useful; critical in Doubles).
  if (chosen.length < 4) {
    const prot = moves.find((m) => !chosenIds.has(m.moveId) && /protect|detect/i.test(m.name));
    if (prot) {
      chosen.push({ moveId: prot.moveId, name: prot.name, type: prot.type, category: prot.category, reason: isDouble ? 'Protection (Doubles safety)' : 'Protection' });
      chosenIds.add(prot.moveId);
    }
  }

  // 3b. Doubles: add a spread move if available.
  if (isDouble && chosen.length < 4) {
    const spreadNames = ['earthquake', 'rock slide', 'heat wave', 'dazzling gleam', 'surf', 'discharge', 'hyper voice', 'muddy water'];
    const spread = moves.find((m) => !chosenIds.has(m.moveId) && spreadNames.includes(m.name.toLowerCase()));
    if (spread) {
      chosen.push({ moveId: spread.moveId, name: spread.name, type: spread.type, category: spread.category, reason: 'Spread move (Doubles)' });
      chosenIds.add(spread.moveId);
    }
  }

  // 3c. Doubles: add speed control if available.
  if (isDouble && chosen.length < 4) {
    const speedNames = ['tailwind', 'trick room', 'icy wind', 'electroweb', 'thunder wave'];
    const sc = moves.find((m) => !chosenIds.has(m.moveId) && speedNames.includes(m.name.toLowerCase()));
    if (sc) {
      chosen.push({ moveId: sc.moveId, name: sc.name, type: sc.type, category: sc.category, reason: 'Speed control (Doubles)' });
      chosenIds.add(sc.moveId);
    }
  }

  // 4. Fill remaining with high-coverage distinct types.
  const usedTypes = new Set(chosen.map((c) => c.type));
  for (const m of moves) {
    if (chosen.length >= 4) break;
    if (chosenIds.has(m.moveId)) continue;
    if (usedTypes.has(m.type)) continue;
    chosen.push({ moveId: m.moveId, name: m.name, type: m.type, category: m.category, reason: 'Additional coverage' });
    chosenIds.add(m.moveId);
    usedTypes.add(m.type);
  }

  // If still short, fill any.
  for (const m of moves) {
    if (chosen.length >= 4) break;
    if (chosenIds.has(m.moveId)) continue;
    chosen.push({ moveId: m.moveId, name: m.name, type: m.type, category: m.category, reason: 'Filler' });
    chosenIds.add(m.moveId);
  }

  return {
    formId: form.formId,
    name: form.name,
    moves: chosen.slice(0, 4),
    reason: `Recommended moveset for ${form.name} based on STAB, coverage, and utility.`,
    evidence: [`Learnset size: ${moves.length} moves`, `Team gaps considered: ${gaps.slice(0, 5).join(', ') || 'none'}`],
  };
}