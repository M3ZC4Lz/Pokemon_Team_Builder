import type { Queryable } from '../validation/team';
import type { RagChunk, RagDocument, RetrievalResult, Retriever } from './types';

// Simple tokenizer for keyword scoring.
function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length > 1);
}

function scoreChunk(queryTokens: string[], chunkTokens: string[]): number {
  if (queryTokens.length === 0 || chunkTokens.length === 0) return 0;
  const chunkSet = new Set(chunkTokens);
  let hits = 0;
  for (const t of queryTokens) {
    if (chunkSet.has(t)) hits++;
  }
  // Slight boost for repeated terms.
  const freq = chunkTokens.filter((t) => queryTokens.includes(t)).length;
  return hits + freq * 0.1;
}

// ---- In-memory retriever (no DB, no network) ----

export class InMemoryRetriever implements Retriever {
  private chunks: RagChunk[] = [];
  private docs = new Map<string, RagDocument>();

  async index(documents: RagDocument[]): Promise<void> {
    this.chunks = [];
    this.docs.clear();
    for (const d of documents) {
      this.docs.set(d.id, d);
      // Chunk by paragraph for finer retrieval.
      const parts = d.content.split(/\n\n+/).map((p) => p.trim()).filter(Boolean);
      const list = parts.length ? parts : [d.content];
      list.forEach((part, i) => {
        this.chunks.push({
          id: `${d.id}#c${i}`,
          documentId: d.id,
          content: `${d.title}\n${part}`,
          metadata: d.metadata,
          verified: d.verified,
          sourceUrl: d.sourceUrl,
        });
      });
    }
  }

  async retrieve(query: string, topK = 5): Promise<RetrievalResult[]> {
    const qTokens = tokenize(query);
    const scored = this.chunks.map((c) => ({
      chunk: c,
      score: scoreChunk(qTokens, tokenize(c.content)),
      document: this.docs.get(c.documentId),
    }));
    scored.sort((a, b) => b.score - a.score);
    return scored.filter((r) => r.score > 0).slice(0, topK);
  }
}

// ---- Database retriever (Champions facts with provenance) ----

export interface DbRetrieverOptions {
  client?: Queryable;
  topK?: number;
}

export class DatabaseRetriever implements Retriever {
  private client: Queryable;

  constructor(opts: DbRetrieverOptions = {}) {
    this.client = opts.client ?? (null as unknown as Queryable);
  }

  // Allow injecting client lazily.
  setClient(client: Queryable): void {
    this.client = client;
  }

  async retrieve(query: string, topK = 5): Promise<RetrievalResult[]> {
    const c = this.client;
    if (!c) return [];
    const like = `%${query.trim()}%`;
    const results: RetrievalResult[] = [];

    // Pokémon forms
    try {
      const rows = await c`
        select id, name_en, type1, type2, base_hp, base_atk, base_def, base_spa, base_spd, base_spe, is_mega
          from pokemon_form
         where name_en ilike ${like}
         limit ${topK}` as any[];
      for (const r of rows) {
        results.push({
          chunk: {
            id: `db:form:${r.id}`,
            documentId: `db:form:${r.id}`,
            content: `Pokemon form ${r.name_en} (${r.id}): types ${[r.type1, r.type2].filter(Boolean).join('/')}, stats HP${r.base_hp}/Atk${r.base_atk}/Def${r.base_def}/SpA${r.base_spa}/SpD${r.base_spd}/Spe${r.base_spe}${r.is_mega ? ' (Mega)' : ''}`,
            metadata: { kind: 'pokemon_form', id: r.id },
            verified: false,
          },
          score: 1,
        });
      }
    } catch {
      // ignore; DB may be unavailable
    }

    // Moves
    try {
      const rows = await c`
        select id, name_en, type_id, category
          from move
         where name_en ilike ${like}
         limit ${topK}` as any[];
      for (const r of rows) {
        results.push({
          chunk: {
            id: `db:move:${r.id}`,
            documentId: `db:move:${r.id}`,
            content: `Move ${r.name_en} (${r.id}): type ${r.type_id ?? 'unknown'}, category ${r.category}`,
            metadata: { kind: 'move', id: r.id },
            verified: false,
          },
          score: 1,
        });
      }
    } catch {}

    // Abilities
    try {
      const rows = await c`
        select id, name_en, description_en
          from ability
         where name_en ilike ${like}
         limit ${topK}` as any[];
      for (const r of rows) {
        results.push({
          chunk: {
            id: `db:ability:${r.id}`,
            documentId: `db:ability:${r.id}`,
            content: `Ability ${r.name_en} (${r.id}): ${r.description_en ?? ''}`.trim(),
            metadata: { kind: 'ability', id: r.id },
            verified: false,
          },
          score: 1,
        });
      }
    } catch {}

    // Items
    try {
      const rows = await c`
        select id, name_en, category, effect, is_held
          from item
         where name_en ilike ${like}
         limit ${topK}` as any[];
      for (const r of rows) {
        results.push({
          chunk: {
            id: `db:item:${r.id}`,
            documentId: `db:item:${r.id}`,
            content: `Item ${r.name_en} (${r.id}): category ${r.category ?? 'unknown'}, held=${r.is_held}, effect ${r.effect ?? ''}`.trim(),
            metadata: { kind: 'item', id: r.id },
            verified: false,
          },
          score: 1,
        });
      }
    } catch {}

    return results.slice(0, topK * 4);
  }
}

// ---- Composite retriever ----

export class CompositeRetriever implements Retriever {
  constructor(private retrievers: Retriever[]) {}

  async index(documents: RagDocument[]): Promise<void> {
    await Promise.all(this.retrievers.map((r) => r.index?.(documents)));
  }

  async retrieve(query: string, topK = 5): Promise<RetrievalResult[]> {
    const all = await Promise.all(this.retrievers.map((r) => r.retrieve(query, topK)));
    const merged = all.flat();
    // Dedup by chunk id, keep highest score.
    const byId = new Map<string, RetrievalResult>();
    for (const r of merged) {
      const prev = byId.get(r.chunk.id);
      if (!prev || r.score > prev.score) byId.set(r.chunk.id, r);
    }
    return [...byId.values()].sort((a, b) => b.score - a.score).slice(0, topK);
  }
}