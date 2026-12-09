import type { Queryable } from '../validation/team';
import { formByName, abilityInfo } from './db';
import type { AdvisorContext, AbilityRecommendation } from './types';

export interface AbilityAdvisorInput extends AdvisorContext {
  pokemonName: string;
}

export async function recommendAbilities(input: AbilityAdvisorInput): Promise<AbilityRecommendation[]> {
  const client = input.client;
  if (!client) return [];
  const form = await formByName(client, input.pokemonName);
  if (!form) return [];
  const out: AbilityRecommendation[] = [];
  for (const abId of form.abilities) {
    const info = await abilityInfo(client, abId);
    out.push({
      abilityId: abId,
      name: info?.name ?? abId,
      reason: info?.effect
        ? `Available ability for ${form.name}. Effect: ${info.effect}`
        : `Available ability for ${form.name} (no effect text in DB).`,
      evidence: [info?.effect ? info.effect : 'effect unverified'],
      confidence: info?.effect ? 'proposed' : 'opinion',
    });
  }
  return out;
}