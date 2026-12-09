// Step 5 — Recommendation engine (rule-based, deterministic).
// Produces recommendations with reasons + citations. Never invents entities:
// candidates are always fetched from the DB (or empty list if unavailable).

import type { Queryable } from '../validation/team';
import { analyze, type AnalysisResult } from '../analysis';
import type { Team } from '../analysis/types';
import type { RagDocument } from '../rag';

export type RecommendationKind = 'pokemon' | 'item' | 'ability' | 'move' | 'team' | 'general';
export type RecommendationPriority = 'high' | 'medium' | 'low';
export type RecommendationConfidence = 'verified' | 'proposed' | 'opinion';

export interface Recommendation {
  id: string;
  kind: RecommendationKind;
  subject: string;
  reason: string;
  evidence: string[];
  priority: RecommendationPriority;
  confidence: RecommendationConfidence;
}

export interface RecommendationContext {
  team?: Team;
  analysis?: AnalysisResult;
  format?: 'single' | 'double';
  regulationId?: string | null;
  client?: Queryable;
  lang?: 'th' | 'en';
}

export interface RecommendationEngineDeps {
  client?: Queryable;
}

export class RecommendationEngine {
  private client?: Queryable;

  constructor(deps: RecommendationEngineDeps = {}) {
    this.client = deps.client;
  }

  setClient(client: Queryable): void {
    this.client = client;
  }

  async recommend(ctx: RecommendationContext): Promise<Recommendation[]> {
    const client = ctx.client ?? this.client;
    const format = ctx.format ?? (ctx.team?.format === 'double' ? 'double' : 'single');
    const analysis = ctx.analysis ?? (ctx.team ? analyze(ctx.team) : undefined);
    const recs: Recommendation[] = [];

    if (analysis) {
      // Type coverage gaps
      for (const gap of analysis.typeCoverage.gaps) {
        const candidates = await this.pokemonForType(gap, ctx.regulationId ?? null, client);
        recs.push({
          id: `rec-gap-${gap}`,
          kind: 'team',
          subject: `Cover ${gap} (type coverage gap)`,
          reason: `No team member can hit ${gap} super-effectively. Add a Pokémon or move that covers ${gap}.`,
          evidence: candidates.length
            ? [`Candidate Pokémon (from DB): ${candidates.join(', ')}`]
            : ['No eligible Pokémon found in DB for this type'],
          priority: 'high',
          confidence: 'proposed',
        });
      }

      // Critical shared weaknesses
      for (const w of analysis.weakness.critical) {
        const n = analysis.weakness.counts[w];
        recs.push({
          id: `rec-weak-${w}`,
          kind: 'team',
          subject: `Mitigate shared weakness to ${w}`,
          reason: `${n} members are weak to ${w}. Add a resistor/immunity or reduce overlap.`,
          evidence: [],
          priority: 'high',
          confidence: 'proposed',
        });
      }

      // Speed control
      if (analysis.speedControl.controllers.length === 0) {
        recs.push({
          id: 'rec-speed-control',
          kind: 'move',
          subject: 'Add speed control',
          reason: 'No speed control moves detected. Consider Trick Room, Tailwind, Thunder Wave, or Icy Wind.',
          evidence: [],
          priority: 'medium',
          confidence: 'opinion',
        });
      }

      // Double-specific
      if (format === 'double' && ctx.team) {
        const protectCount = ctx.team.members.filter((m) =>
          m.moves.some((mv) => /protect|detect/i.test(mv.name)),
        ).length;
        if (protectCount < 2) {
          recs.push({
            id: 'rec-protect',
            kind: 'move',
            subject: 'Add Protect/Detect',
            reason: `Only ${protectCount} member(s) have Protect/Detect. Most double teams want 3-4.`,
            evidence: [],
            priority: 'high',
            confidence: 'opinion',
          });
        }
        const spreadCount = ctx.team.members.filter((m) =>
          m.moves.some((mv) =>
            ['earthquake', 'rock slide', 'heat wave', 'dazzling gleam', 'surf', 'discharge'].includes(mv.name.toLowerCase()),
          ),
        ).length;
        if (spreadCount === 0) {
          recs.push({
            id: 'rec-spread',
            kind: 'move',
            subject: 'Add a spread move',
            reason: 'No spread moves detected. Spread moves are strong in Doubles.',
            evidence: [],
            priority: 'medium',
            confidence: 'opinion',
          });
        }
      }
    }

    // Item clause check (if team provided)
    if (ctx.team) {
      const items = ctx.team.members.map((m) => m.item).filter(Boolean) as string[];
      const dup = items.filter((it, i) => items.indexOf(it) !== i);
      if (dup.length) {
        recs.push({
          id: 'rec-item-clause',
          kind: 'item',
          subject: 'Item clause violation',
          reason: `Duplicate held item detected: ${[...new Set(dup)].join(', ')}. Most regulations forbid duplicate items.`,
          evidence: [],
          priority: 'high',
          confidence: 'verified',
        });
      }
    }

    return recs;
  }

  // Fetch candidate Pokémon (form ids) that have a given type and are eligible
  // in the given regulation. Returns names, not invented data.
  async pokemonForType(type: string, regulationId: string | null, client?: Queryable): Promise<string[]> {
    const c = client ?? this.client;
    if (!c) return [];
    try {
      if (regulationId) {
        const rows = await c`
          select pf.name_en
            from pokemon_form pf
            join regulation_form rf on rf.form_id = pf.id
           where rf.regulation_id = ${regulationId}
             and (pf.type1 = ${type} or pf.type2 = ${type})
           limit 8` as any[];
        return rows.map((r) => r.name_en);
      }
      const rows = await c`
        select name_en from pokemon_form
         where type1 = ${type} or type2 = ${type}
         limit 8` as any[];
      return rows.map((r) => r.name_en);
    } catch {
      return [];
    }
  }

  // Suggest items available in regulation (for item advisor).
  async availableItems(regulationId: string | null, client?: Queryable): Promise<{ id: string; name: string }[]> {
    const c = client ?? this.client;
    if (!c) return [];
    try {
      if (regulationId) {
        const rows = await c`
          select i.id, i.name_en as name
            from item i
            join regulation_item ri on ri.item_id = i.id
           where ri.regulation_id = ${regulationId}
           order by i.name_en
           limit 50` as any[];
        return rows.map((r) => ({ id: r.id, name: r.name }));
      }
      const rows = await c`select id, name_en as name from item order by name_en limit 50` as any[];
      return rows.map((r) => ({ id: r.id, name: r.name }));
    } catch {
      return [];
    }
  }
}

export function createRecommendationEngine(deps?: RecommendationEngineDeps): RecommendationEngine {
  return new RecommendationEngine(deps);
}