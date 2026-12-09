import { OpenAIProvider } from './providers/openai';
import { AnthropicProvider } from './providers/anthropic';
import { GeminiProvider } from './providers/gemini';
import type { LlmConfig, LlmProvider, LlmProviderName } from './types';

export type LlmProviderFactory = (config: LlmConfig) => LlmProvider;

const FACTORIES: Record<string, LlmProviderFactory> = {
  openai: (c) => new OpenAIProvider(c),
  anthropic: (c) => new AnthropicProvider(c),
  gemini: (c) => new GeminiProvider(c),
  google: (c) => new GeminiProvider(c),
};

export function registerLlmProvider(name: string, factory: LlmProviderFactory): void {
  FACTORIES[name.toLowerCase()] = factory;
}

export function listLlmProviders(): string[] {
  return Object.keys(FACTORIES);
}

// Read config from a plain env-like object (defaults to process.env).
export function loadLlmConfig(env: Record<string, string | undefined> = process.env as any): LlmConfig {
  const provider = (env.LLM_PROVIDER ?? 'openai').toLowerCase();
  const apiKey =
    env.LLM_API_KEY ??
    (provider === 'openai' ? env.OPENAI_API_KEY : undefined) ??
    (provider === 'anthropic' ? env.ANTHROPIC_API_KEY : undefined) ??
    (provider === 'gemini' || provider === 'google'
      ? env.GEMINI_API_KEY ?? env.GOOGLE_API_KEY
      : undefined);
  const baseUrl = env.LLM_BASE_URL;
  const model = env.LLM_MODEL;
  const temperature = env.LLM_TEMPERATURE ? Number(env.LLM_TEMPERATURE) : undefined;
  const maxTokens = env.LLM_MAX_TOKENS ? Number(env.LLM_MAX_TOKENS) : undefined;
  return { provider, apiKey, baseUrl, model, temperature, maxTokens };
}

export function createLlmProvider(config: LlmConfig): LlmProvider {
  const factory = FACTORIES[String(config.provider).toLowerCase()];
  if (!factory) {
    throw new Error(`Unknown LLM provider: ${config.provider}. Known: ${listLlmProviders().join(', ')}`);
  }
  return factory(config);
}

// Convenience: build from env in one call. Returns null if no API key is present
// (so the system can run in "structured-only" mode without an LLM).
export function createLlmProviderFromEnv(env?: Record<string, string | undefined>): LlmProvider | null {
  const cfg = loadLlmConfig(env);
  if (!cfg.apiKey) return null;
  try {
    return createLlmProvider(cfg);
  } catch {
    return null;
  }
}