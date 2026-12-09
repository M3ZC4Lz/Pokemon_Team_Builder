# Step 5 — AI System (Hybrid) service layer

## Modules
- `src/llm/`: provider-agnostic LLM interface + adapters (OpenAI, Anthropic, Gemini). Config from env (`LLM_PROVIDER`, `LLM_API_KEY` / provider-specific keys). `createLlmProviderFromEnv()` returns `null` when no key is set (structured-only mode).
- `src/rag/`: RAG types, retrievers (`InMemoryRetriever`, `DatabaseRetriever`, `CompositeRetriever`), competitive knowledge base (`KNOWLEDGE_ARTICLES`).
- `src/recommendation/`: rule-based `RecommendationEngine` (type gaps, shared weaknesses, speed control, protect/spread for doubles, item clause). DB candidates only.
- `src/ai/`: `AiService.ask()` orchestrates: team analysis (db-bridge) → RAG retrieval → recommendations → optional LLM explanation. Returns categorized output: `verifiedFacts`, `recommendations`, `strategicOpinions`, `unverified`, `llmExplanation`.

## Provenance
- DB-derived facts are PROPOSED → marked unverified in RAG chunks.
- Knowledge-base articles carry a `verified` flag.
- Rule-based analysis/recommendations are deterministic; LLM output is treated as strategic opinion.

## Extensibility
- New LLM providers: `registerLlmProvider(name, factory)`.
- New retrievers: implement `Retriever`.
- HTTP API can wrap `AiService` later without changes.