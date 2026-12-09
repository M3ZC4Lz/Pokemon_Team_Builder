// Step 5 — AI orchestration (Hybrid). Combines DB facts, RAG, rule-based
// analysis, recommendation engine, and an optional LLM explanation layer.
// LLM is optional: without a provider the service still returns structured output.

import type { Queryable } from '../validation/team';
import { db } from '../db';
import { analyzeTeamById } from '../analysis/db-bridge';
import type { AnalysisResult } from '../analysis';
import type { Team, Member } from '../analysis/types';
import { createRecommendationEngine, type Recommendation } from '../recommendation';
import type { Retriever, RetrievalResult } from '../rag';
import { buildRetrievalContext } from '../rag';
import type { LlmProvider, ChatMessage } from '../llm';
import { getTeam } from '../teams/service';

export type AiLanguage = 'th' | 'en';

export interface AiRequest {
  query: string;
  lang?: AiLanguage;
  teamId?: string;
  format?: 'single' | 'double';
  regulationId?: string | null;
  topK?: number;
}

export interface AiResponse {
  language: AiLanguage;
  query: string;
  verifiedFacts: string[];
  recommendations: Recommendation[];
  strategicOpinions: string[];
  unverified: string[];
  analysisSummary?: string[];
  llmExplanation: string | null;
  sources: string[];
  metadata: {
    provider?: string;
    model?: string;
    retrieved: number;
    hasTeam: boolean;
  };
}

export interface AiServiceDeps {
  llm?: LlmProvider | null;
  retriever?: Retriever | null;
  client?: Queryable;
}

export class AiService {
  private llm: LlmProvider | null;
  private retriever: Retriever | null;
  private client: Queryable;

  constructor(deps: AiServiceDeps = {}) {
    this.llm = deps.llm ?? null;
    this.retriever = deps.retriever ?? null;
    this.client = deps.client ?? (db() as unknown as Queryable);
  }

  setLlm(llm: LlmProvider | null): void {
    this.llm = llm;
  }

  setRetriever(retriever: Retriever | null): void {
    this.retriever = retriever;
  }

  async ask(input: AiRequest): Promise<AiResponse> {
    const lang: AiLanguage = input.lang ?? 'th';
    const topK = input.topK ?? 6;

    const verifiedFacts: string[] = [];
    const strategicOpinions: string[] = [];
    const unverified: string[] = [];
    const sources: string[] = [];

    // 1. Team analysis (if teamId given)
    let analysis: AnalysisResult | undefined;
    let team: Team | undefined;
    let hasTeam = false;
    if (input.teamId) {
      try {
        analysis = await analyzeTeamById(input.teamId, this.client);
        hasTeam = true;
        if (analysis.summary.length) {
          verifiedFacts.push(...analysis.summary.map((s) => `[analysis] ${s}`));
        }
        verifiedFacts.push(`[analysis] member count: ${analysis.memberCount}`);
      } catch (err) {
        unverified.push(`Could not load team ${input.teamId}: ${err instanceof Error ? err.message : String(err)}`);
      }
      // Try to load team record for item-clause / member items.
      try {
        const rec = await getTeam(input.teamId, this.client);
        const members: Member[] = rec.slots.map((s) => ({
          name: s.formId,
          types: [],
          stats: { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 },
          ability: s.abilityId ?? 'none',
          item: s.itemId ?? null,
          nature: 'neutral',
          moves: [],
        }));
        team = {
          members,
          format: (input.format ?? (rec.formatId?.toLowerCase().includes('double') ? 'double' : 'single')) as 'single' | 'double',
          regulation: rec.regulationId ?? input.regulationId ?? 'M-D',
        };
      } catch {
        // ignore
      }
    }

    const format: 'single' | 'double' =
      input.format ?? team?.format ?? (analysis ? 'single' : 'single');

    // 2. RAG retrieval
    let retrieved: RetrievalResult[] = [];
    if (this.retriever) {
      try {
        retrieved = await this.retriever.retrieve(input.query, topK);
      } catch (err) {
        unverified.push(`Retrieval failed: ${err instanceof Error ? err.message : String(err)}`);
      }
    }
    const ctx = buildRetrievalContext(input.query, retrieved);
    for (const r of retrieved) {
      const text = r.chunk.content;
      const idStr = String(r.chunk.documentId ?? r.chunk.id);
      const isKb = idStr.startsWith('kb');
      if (r.chunk.verified) {
        verifiedFacts.push(text);
      } else if (isKb) {
        // Strategic knowledge (not a verified fact) -> opinion, not unverified fact.
        strategicOpinions.push(text);
      } else {
        // DB-derived facts are PROPOSED -> unverified.
        unverified.push(text);
      }
      if (r.chunk.sourceUrl) sources.push(r.chunk.sourceUrl);
    }

    // 3. Recommendation engine
    const engine = createRecommendationEngine({ client: this.client });
    const recommendations = await engine.recommend({
      team,
      analysis,
      format,
      regulationId: input.regulationId ?? team?.regulation ?? null,
      client: this.client,
      lang,
    });

    // Dedup and remove any overlap between the three lists.
    const dedup = (arr: string[]) => [...new Set(arr)];
    const unverifiedSet = new Set(unverified);
    // Ensure strategic opinions do not duplicate unverified entries.
    const filteredOpinions = strategicOpinions.filter((s) => !unverifiedSet.has(s));
    strategicOpinions.length = 0;
    strategicOpinions.push(...filteredOpinions);
    // Remove opinions that are duplicates of unverified list? keep simple.

    // 5. LLM explanation (optional)
    let llmExplanation: string | null = null;
    let providerName: string | undefined;
    let modelName: string | undefined;
    if (this.llm) {
      try {
        const messages = this.buildMessages(lang, input.query, verifiedFacts, unverified, recommendations, analysis);
        const res = await this.llm.chat(messages, { temperature: 0.3, maxTokens: 600 });
        llmExplanation = res.content;
        providerName = res.provider;
        modelName = res.model;
      } catch (err) {
        unverified.push(`LLM call failed: ${err instanceof Error ? err.message : String(err)}`);
      }
    }

    return {
      language: lang,
      query: input.query,
      verifiedFacts: dedup(verifiedFacts),
      recommendations,
      strategicOpinions: dedup(strategicOpinions),
      unverified: dedup(unverified),
      analysisSummary: analysis?.summary,
      llmExplanation,
      sources: dedup(sources),
      metadata: {
        provider: providerName,
        model: modelName,
        retrieved: retrieved.length,
        hasTeam,
      },
    };
  }

  private buildMessages(
    lang: AiLanguage,
    query: string,
    verifiedFacts: string[],
    unverified: string[],
    recommendations: Recommendation[],
    analysis?: AnalysisResult,
  ): ChatMessage[] {
    const langInstruction =
      lang === 'th'
        ? 'Answer in Thai. Keep technical terms (Pokémon names, moves) in English.'
        : 'Answer in English.';

    const system = [
      'You are a Pokémon Champions competitive team-building assistant.',
      langInstruction,
      'Rules:',
      '- Use ONLY the verified facts and recommendations provided. Do not invent Pokémon, moves, abilities, or items.',
      '- If you are unsure, say so. Never present speculation as fact.',
      '- Be concise and actionable.',
    ].join('\n');

    const user = [
      `User query: ${query}`,
      '',
      'Verified facts:',
      verifiedFacts.length ? verifiedFacts.map((f) => `- ${f}`).join('\n') : '(none)',
      '',
      'Unverified/proposed data (label as unverified if used):',
      unverified.length ? unverified.slice(0, 20).map((f) => `- ${f}`).join('\n') : '(none)',
      '',
      'Recommendations (rule-based):',
      recommendations.length
        ? recommendations.map((r) => `- [${r.priority}] ${r.subject}: ${r.reason}`).join('\n')
        : '(none)',
      '',
      analysis ? `Analysis summary: ${analysis.summary.join('; ') || '(none)'}` : '',
      '',
      'Provide a helpful explanation and advice. Do not add facts not listed above.',
    ].join('\n');

    return [
      { role: 'system', content: system },
      { role: 'user', content: user },
    ];
  }
}

export function createAiService(deps?: AiServiceDeps): AiService {
  return new AiService(deps);
}