// Step 5 — provider-agnostic LLM interface.
// No provider is hard-coded; adapters read credentials from config/env.

export type LlmRole = 'system' | 'user' | 'assistant';

export interface ChatMessage {
  role: LlmRole;
  content: string;
}

export interface CompletionOptions {
  model?: string;
  temperature?: number;
  maxTokens?: number;
  topP?: number;
  stop?: string[];
}

export interface LlmUsage {
  promptTokens?: number;
  completionTokens?: number;
  totalTokens?: number;
}

export interface LlmResponse {
  content: string;
  model: string;
  provider: string;
  usage?: LlmUsage;
  finishReason?: string;
}

export interface EmbeddingResult {
  vectors: number[][];
  model: string;
  provider: string;
}

// A provider must implement chat + complete. embed is optional (used by RAG
// when a vector backend is available; keyword retrieval works without it).
export interface LlmProvider {
  readonly name: string;
  readonly defaultModel: string;
  chat(messages: ChatMessage[], opts?: CompletionOptions): Promise<LlmResponse>;
  complete(prompt: string, opts?: CompletionOptions): Promise<LlmResponse>;
  embed?(texts: string[], opts?: { model?: string }): Promise<EmbeddingResult>;
}

export type LlmProviderName = 'openai' | 'anthropic' | 'gemini' | string;

export interface LlmConfig {
  provider: LlmProviderName;
  model?: string;
  apiKey?: string;
  baseUrl?: string;
  temperature?: number;
  maxTokens?: number;
  // Extra headers for proxies/gateways.
  headers?: Record<string, string>;
}