// Step 5 — RAG (Retrieval-Augmented Generation) types.

export interface RagDocument {
  id: string;
  source: string; // e.g. 'db:pokemon_form', 'kb:competitive', 'analysis'
  title: string;
  content: string;
  metadata?: Record<string, unknown>;
  verified?: boolean; // provenance: true only when all facts are VERIFIED
  sourceUrl?: string;
}

export interface RagChunk {
  id: string;
  documentId: string;
  content: string;
  metadata?: Record<string, unknown>;
  verified?: boolean;
  sourceUrl?: string;
}

export interface RetrievalResult {
  chunk: RagChunk;
  score: number;
  document?: RagDocument;
}

export interface Retriever {
  retrieve(query: string, topK?: number): Promise<RetrievalResult[]>;
  index?(documents: RagDocument[]): Promise<void>;
}

export interface RetrievalContext {
  query: string;
  results: RetrievalResult[];
  // Flattened text ready to inject into a prompt.
  text: string;
  sources: string[];
}