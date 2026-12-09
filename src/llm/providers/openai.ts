import type { ChatMessage, CompletionOptions, LlmConfig, LlmProvider, LlmResponse, LlmUsage } from '../types';

export class OpenAIProvider implements LlmProvider {
  readonly name = 'openai';
  readonly defaultModel: string;
  private readonly apiKey: string;
  private readonly baseUrl: string;
  private readonly defaultTemperature?: number;
  private readonly defaultMaxTokens?: number;
  private readonly extraHeaders: Record<string, string>;

  constructor(config: LlmConfig) {
    this.defaultModel = config.model ?? 'gpt-4o-mini';
    this.apiKey = config.apiKey ?? '';
    this.baseUrl = (config.baseUrl ?? 'https://api.openai.com/v1').replace(/\/$/, '');
    this.defaultTemperature = config.temperature;
    this.defaultMaxTokens = config.maxTokens;
    this.extraHeaders = config.headers ?? {};
    if (!this.apiKey) throw new Error('OpenAI provider requires an API key (OPENAI_API_KEY)');
  }

  async chat(messages: ChatMessage[], opts: CompletionOptions = {}): Promise<LlmResponse> {
    const model = opts.model ?? this.defaultModel;
    const body: Record<string, unknown> = {
      model,
      messages: messages.map((m) => ({ role: m.role, content: m.content })),
    };
    const temperature = opts.temperature ?? this.defaultTemperature;
    if (temperature !== undefined) body.temperature = temperature;
    const maxTokens = opts.maxTokens ?? this.defaultMaxTokens;
    if (maxTokens !== undefined) body.max_tokens = maxTokens;
    if (opts.topP !== undefined) body.top_p = opts.topP;
    if (opts.stop) body.stop = opts.stop;

    const res = await fetch(`${this.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.apiKey}`,
        ...this.extraHeaders,
      },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`OpenAI chat failed (${res.status}): ${text}`);
    }
    const data = (await res.json()) as any;
    const choice = data?.choices?.[0];
    const usage: LlmUsage | undefined = data?.usage
      ? {
          promptTokens: data.usage.prompt_tokens,
          completionTokens: data.usage.completion_tokens,
          totalTokens: data.usage.total_tokens,
        }
      : undefined;
    return {
      content: choice?.message?.content ?? '',
      model: data?.model ?? model,
      provider: this.name,
      usage,
      finishReason: choice?.finish_reason,
    };
  }

  async complete(prompt: string, opts: CompletionOptions = {}): Promise<LlmResponse> {
    return this.chat([{ role: 'user', content: prompt }], opts);
  }

  async embed(texts: string[], opts: { model?: string } = {}): Promise<{ vectors: number[][]; model: string; provider: string }> {
    const model = opts.model ?? 'text-embedding-3-small';
    const res = await fetch(`${this.baseUrl}/embeddings`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.apiKey}`,
        ...this.extraHeaders,
      },
      body: JSON.stringify({ model, input: texts }),
    });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`OpenAI embed failed (${res.status}): ${text}`);
    }
    const data = (await res.json()) as any;
    const vectors = (data?.data ?? []).map((d: any) => d.embedding as number[]);
    return { vectors, model: data?.model ?? model, provider: this.name };
  }
}