import type { Queryable } from '../validation/team';
import { eligibleItems } from './db';
import type { AdvisorContext, ItemRecommendation } from './types';

export interface ItemAdvisorInput extends AdvisorContext {
  pokemonName?: string;
  teamItems?: (string | null)[];
  limit?: number;
}

// Known competitive items with base scores/tags. Regulation-aware: only items
// present in the eligible list are scored; others are ignored.
const ITEM_META: Record<string, { score: number; tag: string; doubles?: number }> = {
  'life orb': { score: 6, tag: 'offensive' },
  'choice band': { score: 6, tag: 'offensive' },
  'choice specs': { score: 6, tag: 'offensive' },
  'choice scarf': { score: 6, tag: 'speed' },
  'assault vest': { score: 6, tag: 'defensive' },
  'leftovers': { score: 5, tag: 'defensive' },
  'sitrus berry': { score: 5, tag: 'defensive', doubles: 2 },
  'focus sash': { score: 5, tag: 'defensive' },
  'rocky helmet': { score: 4, tag: 'defensive' },
  'safety goggles': { score: 4, tag: 'defensive', doubles: 3 },
  'covert cloak': { score: 4, tag: 'defensive', doubles: 3 },
  'clear amulet': { score: 4, tag: 'offensive', doubles: 3 },
  'weakness policy': { score: 4, tag: 'offensive', doubles: 2 },
  'mental herb': { score: 3, tag: 'support', doubles: 2 },
  'eject button': { score: 3, tag: 'support', doubles: 2 },
  'eject pack': { score: 3, tag: 'support', doubles: 2 },
  'red card': { score: 3, tag: 'support', doubles: 1 },
  'wide lens': { score: 3, tag: 'utility', doubles: 2 },
  'scope lens': { score: 3, tag: 'utility' },
  'muscle band': { score: 3, tag: 'offensive' },
  'wise glasses': { score: 3, tag: 'offensive' },
  'expert belt': { score: 3, tag: 'offensive' },
  'black belt': { score: 2, tag: 'offensive' },
  'hard stone': { score: 2, tag: 'offensive' },
  'binding band': { score: 2, tag: 'utility' },
  'adrenaline orb': { score: 2, tag: 'speed', doubles: 2 },
};

const OFFENSIVE_KEYS = ['orb', 'band', 'specs', 'plate', 'gem', 'booster', 'muscle', 'lens'];
const DEFENSIVE_KEYS = ['vest', 'leftovers', 'berry', 'shield', 'rock', 'helmet', 'cloak', 'bulb', 'goggles'];
const SPEED_KEYS = ['scarf', 'boots', 'weights', 'adrenaline'];

async function itemClauseEnabled(client: Queryable, regulationId: string | null, format: string): Promise<boolean> {
  if (!regulationId) return true;
  try {
    const rows = await client`
      select item_clause from battle_rule
       where regulation_id = ${regulationId}
         and format_id = ${format === 'double' ? 'DOUBLE' : 'SINGLE'}
       limit 1` as any[];
    if (rows.length) return Boolean(rows[0].item_clause);
  } catch {
    // ignore
  }
  return true;
}

export async function recommendItems(input: ItemAdvisorInput): Promise<ItemRecommendation[]> {
  const client = input.client;
  if (!client) return [];
  const reg = input.regulationId ?? null;
  const format = input.format ?? 'single';
  const items = await eligibleItems(client, reg);
  const teamItems = (input.teamItems ?? []).filter(Boolean) as string[];
  const dupSet = new Set(teamItems.map((x) => x.toLowerCase()));
  const clauseOn = await itemClauseEnabled(client, reg, format);

  const isDouble = format === 'double';

  const scored = items.map((it) => {
    const key = it.name.toLowerCase();
    const meta = ITEM_META[key];
    let score = meta ? meta.score : 0;
    let tag = meta ? meta.tag : 'general';
    if (!meta) {
      const hay = `${it.name} ${it.effect ?? ''} ${it.category ?? ''}`.toLowerCase();
      if (OFFENSIVE_KEYS.some((k) => hay.includes(k))) { score += 3; tag = 'offensive'; }
      if (DEFENSIVE_KEYS.some((k) => hay.includes(k))) { score += 3; tag = 'defensive'; }
      if (SPEED_KEYS.some((k) => hay.includes(k))) { score += 2; tag = 'speed'; }
    }
    if (isDouble && meta?.doubles) score += meta.doubles;
    // duplicate penalty depends on item clause
    const dup = dupSet.has(it.id.toLowerCase()) || dupSet.has(it.name.toLowerCase());
    if (dup && clauseOn) score -= 8;
    else if (dup) score -= 2;
    return { it, score, tag, dup };
  });

  scored.sort((a, b) => b.score - a.score);
  const limit = input.limit ?? 8;
  const out: ItemRecommendation[] = [];
  for (const { it, tag, dup } of scored.slice(0, limit)) {
    out.push({
      itemId: it.id,
      name: it.name,
      reason: dup && clauseOn
        ? `Eligible item but duplicates an item already on the team (item clause in this regulation).`
        : `Eligible held item in this regulation${isDouble ? ' (Doubles)' : ''}; fits a ${tag} role. ${it.effect ? it.effect : ''}`.trim(),
      evidence: [
        `Category: ${it.category ?? 'n/a'}`,
        it.effect ? `Effect: ${it.effect}` : 'No effect text in DB',
        `Regulation: ${reg ?? 'any'} · item clause: ${clauseOn}`,
      ],
      priority: dup && clauseOn ? 'low' : scoreTagPriority(tag),
      confidence: 'proposed',
    });
  }
  return out;
}

function scoreTagPriority(tag: string): 'high' | 'medium' | 'low' {
  // known items get medium+ ; general items low
  if (tag === 'general') return 'low';
  return 'medium';
}