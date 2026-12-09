import { knowledgeToDocuments, KNOWLEDGE_ARTICLES } from './knowledge-base';
import { InMemoryRetriever, DatabaseRetriever, CompositeRetriever } from './retriever';
import type { RagChunk, RagDocument, RetrievalContext, RetrievalResult, Retriever } from './types';

export * from './types';
export * from './knowledge-base';
export * from './retriever';

// Build a default in-memory retriever seeded with the competitive knowledge base.
export async function createKnowledgeRetriever(): Promise<InMemoryRetriever> {
  const r = new InMemoryRetriever();
  await r.index(knowledgeToDocuments());
  return r;
}

export function buildRetrievalContext(query: string, results: RetrievalResult[]): RetrievalContext {
  const text = results
    .map((r, i) => `[${i + 1}] ${r.chunk.content}`)
    .join('\n');
  const sources = [...new Set(results.map((r) => r.chunk.sourceUrl).filter(Boolean))] as string[];
  return { query, results, text, sources };
}

// Re-export for convenience.
export type { RagDocument as Document, RagChunk as Chunk };