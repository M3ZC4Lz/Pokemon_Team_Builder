import type { ChatMessage, CompletionOptions, LlmConfig, LlmProvider, LlmResponse, LlmUsage } from '../types';

export class AnthropicProvider implements LlmProvider {
  readonly name = 'anthropic';
  readonly defaultModel: string;
  private readonly apiKey: string;
  private readonly baseUrl: string;
  private readonly defaultTemperature?: number;
  private readonly defaultMaxTokens?: number;
  private readonly extraHeaders: Record<string, string>;

  constructor(config: LlmConfig) {
    this.defaultModel = config.model ?? 'claude-3-5-sonnet-latest';
    this.apiKey = config.apiKey ?? '';
    this.baseUrl = (config.baseUrl ?? 'https://api.anthropic.com/v1').replace(/\/$/, '');
    this.defaultTemperature = config.temperature;
    this.defaultMaxTokens = config.maxTokens;
    this.extraHeaders = config.headers ?? {};
    if (!this.apiKey) throw new Error('Anthropic provider requires an API key (ANTHROPIC_API_KEY)');
  }

  private splitSystem(messages: ChatMessage[]): { system?: string; rest: ChatMessage[] } {
    const systemParts: string[] = [];
    const rest: ChatMessage[] = [];
    for (const m of messages) {
      if (m.role === 'system') systemParts.push(m.content);
      else rest.push(m);
    }
    return { system: systemParts.length ? systemParts.join('\n\n') : undefined, rest };
  }

  async chat(messages: ChatMessage[], opts: CompletionOptions = {}): Promise<LlmResponse> {
    const model = opts.model ?? this.defaultModel;
    const { system, rest } = this.splitSystem(messages);
    const body: Record<string, unknown> = {
      model,
      max_tokens: opts.maxTokens ?? this.defaultMaxTokens ?? 1024,
      messages: rest.map((m) => ({ role: m.role, content: m.content })),
    };
    const temperature = opts.temperature ?? this.defaultTemperature;
    if (temperature !== undefined) body.temperature = temperature;
    if (opts.topP !== undefined) body.top_p = opts.topP;
    if (opts.stop) body.stop_sequences = opts.stop;
    if (system) body.system = system;

    const res = await fetch(`${this.baseUrl}/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': this.apiKey,
        'anthropic-version': '2023-06-01',
        ...this.extraHeaders,
      },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Anthropic chat failed (${res.status}): ${text}`);
    }
    const data = (await res.json()) as any;
    const textBlocks = (data?.content ?? []).filter((c: any) => c.type === 'text');
    const content = textBlocks.map((c: any) => c.text).join('');
    const usage: LlmUsage | undefined = data?.usage
      ? {
          promptTokens: data.usage.input_tokens,
          completionTokens: data.usage.output_tokens,
          totalTokens: (data.usage.input_tokens ?? 0) + (data.usage.output_tokens ?? 0),
        }
      : undefined;
    return {
      content,
      model: data?.model ?? model,
      provider: this.name,
      usage,
      finishReason: data?.stop_reason,
    };
  }

  async complete(prompt: string, opts: CompletionOptions = {}): Promise<LlmResponse> {
    return this.chat([{ role: 'user', content: prompt }], opts);
  }
}