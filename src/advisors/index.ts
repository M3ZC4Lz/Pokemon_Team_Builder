export * from './types';
export * from './db';
export { recommendPokemon } from './pokemon';
export type { PokemonAdvisorInput } from './pokemon';
export { recommendItems } from './item';
export type { ItemAdvisorInput } from './item';
export { recommendAbilities } from './ability';
export type { AbilityAdvisorInput } from './ability';
export { recommendMoveset } from './moveset';
export type { MovesetAdvisorInput } from './moveset';
export { architectTeam } from './architect';
export type { TeamArchitectInput } from './architect';

import type { Queryable } from '../validation/team';
import type { LlmProvider } from '../llm';
import type { AdvisorContext } from './types';
import type { PokemonAdvisorInput } from './pokemon';
import type { PokemonRecommendation } from './types';
import type { ItemAdvisorInput } from './item';
import type { ItemRecommendation } from './types';
import type { AbilityAdvisorInput } from './ability';
import type { AbilityRecommendation } from './types';
import type { MovesetAdvisorInput } from './moveset';
import type { MovesetRecommendation } from './types';
import type { TeamArchitectInput } from './architect';
import type { TeamArchitectResult } from './types';

import { recommendPokemon } from './pokemon';
import { recommendItems } from './item';
import { recommendAbilities } from './ability';
import { recommendMoveset } from './moveset';
import { architectTeam } from './architect';

export interface AdvisorServiceDeps {
  client?: Queryable;
  llm?: LlmProvider | null;
}

export class AdvisorService {
  private client?: Queryable;
  private llm: LlmProvider | null;

  constructor(deps: AdvisorServiceDeps = {}) {
    this.client = deps.client;
    this.llm = deps.llm ?? null;
  }

  setClient(client: Queryable): void { this.client = client; }
  setLlm(llm: LlmProvider | null): void { this.llm = llm; }

  private ctx(input: AdvisorContext): AdvisorContext {
    return { client: input.client ?? this.client, regulationId: input.regulationId, format: input.format, lang: input.lang };
  }

  async pokemon(input: PokemonAdvisorInput): Promise<PokemonRecommendation[]> {
    return recommendPokemon({ ...input, ...this.ctx(input) });
  }
  async items(input: ItemAdvisorInput): Promise<ItemRecommendation[]> {
    return recommendItems({ ...input, ...this.ctx(input) });
  }
  async abilities(input: AbilityAdvisorInput): Promise<AbilityRecommendation[]> {
    return recommendAbilities({ ...input, ...this.ctx(input) });
  }
  async moveset(input: MovesetAdvisorInput): Promise<MovesetRecommendation | null> {
    return recommendMoveset({ ...input, ...this.ctx(input) });
  }
  async architect(input: TeamArchitectInput): Promise<TeamArchitectResult> {
    return architectTeam({ ...input, ...this.ctx(input) });
  }
}

export function createAdvisorService(deps?: AdvisorServiceDeps): AdvisorService {
  return new AdvisorService(deps);
}