// Step 6 — AI Features (service layer). Shared types for advisors.

import type { Queryable } from '../validation/team';

export type AdvisorLanguage = 'th' | 'en';
export type AdvisorFormat = 'single' | 'double';

export interface AdvisorContext {
  client?: Queryable;
  regulationId?: string | null;
  format?: AdvisorFormat;
  lang?: AdvisorLanguage;
}

export interface PokemonCandidate {
  formId: string;
  name: string;
  types: string[];
  baseStats: { hp: number; atk: number; def: number; spa: number; spd: number; spe: number };
  abilities: string[];
  megaAllowed: boolean;
}

export interface PokemonRecommendation {
  formId: string;
  name: string;
  types: string[];
  reason: string;
  evidence: string[];
  priority: 'high' | 'medium' | 'low';
  confidence: 'verified' | 'proposed' | 'opinion';
}

export interface ItemRecommendation {
  itemId: string;
  name: string;
  reason: string;
  evidence: string[];
  priority: 'high' | 'medium' | 'low';
  confidence: 'verified' | 'proposed' | 'opinion';
}

export interface AbilityRecommendation {
  abilityId: string;
  name: string;
  reason: string;
  evidence: string[];
  confidence: 'verified' | 'proposed' | 'opinion';
}

export interface MovesetMove {
  moveId: string;
  name: string;
  type: string;
  category: string;
  reason: string;
}

export interface MovesetRecommendation {
  formId: string;
  name: string;
  moves: MovesetMove[];
  reason: string;
  evidence: string[];
}

export interface TeamArchitectSlot {
  slot: number;
  formId: string;
  name: string;
  types: string[];
  role: string;
  ability: string | null;
  item: string | null;
  moves: string[];
  reason: string;
}

export interface TeamArchitectResult {
  format: AdvisorFormat;
  regulationId: string | null;
  team: TeamArchitectSlot[];
  rationale: string[];
  confidence: 'verified' | 'proposed' | 'opinion';
}