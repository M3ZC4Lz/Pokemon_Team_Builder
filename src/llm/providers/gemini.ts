import type { ChatMessage, CompletionOptions, LlmConfig, LlmProvider, LlmResponse, LlmUsage } from '../types';

export class GeminiProvider implements LlmProvider {
  readonly name = 'gemini';
  readonly defaultModel: string;
  private readonly apiKey: string;
  private readonly baseUrl: string;
  private readonly defaultTemperature?: number;
  private readonly defaultMaxTokens?: number;
  private readonly extraHeaders: Record<string, string>;

  constructor(config: LlmConfig) {
    this.defaultModel = config.model ?? 'gemini-1.5-flash';
    this.apiKey = config.apiKey ?? '';
    this.baseUrl = (config.baseUrl ?? 'https://generativelanguage.googleapis.com/v1beta').replace(/\/$/, '');
    this.defaultTemperature = config.temperature;
    this.defaultMaxTokens = config.maxTokens;
    this.extraHeaders = config.headers ?? {};
    if (!this.apiKey) throw new Error('Gemini provider requires an API key (GEMINI_API_KEY or GOOGLE_API_KEY)');
  }

  private toContents(messages: ChatMessage[]): { systemInstruction?: { parts: { text: string }[] }; contents: any[] } {
    const systemParts: string[] = [];
    const contents: any[] = [];
    for (const m of messages) {
      if (m.role === 'system') {
        systemParts.push(m.content);
        continue;
      }
      contents.push({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.content }],
      });
    }
    const out: { systemInstruction?: { parts: { text: string }[] }; contents: any[] } = { contents };
    if (systemParts.length) out.systemInstruction = { parts: [{ text: systemParts.join('\n\n') }] };
    return out;
  }

  async chat(messages: ChatMessage[], opts: CompletionOptions = {}): Promise<LlmResponse> {
    const model = opts.model ?? this.defaultModel;
    const { systemInstruction, contents } = this.toContents(messages);
    const body: Record<string, unknown> = { contents };
    if (systemInstruction) body.systemInstruction = systemInstruction;
    const genConfig: Record<string, unknown> = {};
    const temperature = opts.temperature ?? this.defaultTemperature;
    if (temperature !== undefined) genConfig.temperature = temperature;
    const maxTokens = opts.maxTokens ?? this.defaultMaxTokens;
    if (maxTokens !== undefined) genConfig.maxOutputTokens = maxTokens;
    if (opts.topP !== undefined) genConfig.topP = opts.topP;
    if (opts.stop) genConfig.stopSequences = opts.stop;
    if (Object.keys(genConfig).length) body.generationConfig = genConfig;

    const url = `${this.baseUrl}/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(this.apiKey)}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...this.extraHeaders },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Gemini chat failed (${res.status}): ${text}`);
    }
    const data = (await res.json()) as any;
    const candidate = data?.candidates?.[0];
    const parts = candidate?.content?.parts ?? [];
    const content = parts.map((p: any) => p.text ?? '').join('');
    const usage: LlmUsage | undefined = data?.usageMetadata
      ? {
          promptTokens: data.usageMetadata.promptTokenCount,
          completionTokens: data.usageMetadata.candidatesTokenCount,
          totalTokens: data.usageMetadata.totalTokenCount,
        }
      : undefined;
    return {
      content,
      model,
      provider: this.name,
      usage,
      finishReason: candidate?.finishReason,
    };
  }

  async complete(prompt: string, opts: CompletionOptions = {}): Promise<LlmResponse> {
    return this.chat([{ role: 'user', content: prompt }], opts);
  }

  async embed(texts: string[], opts: { model?: string } = {}): Promise<{ vectors: number[][]; model: string; provider: string }> {
    const model = opts.model ?? 'text-embedding-004';
    const url = `${this.baseUrl}/models/${encodeURIComponent(model)}:batchEmbedContents?key=${encodeURIComponent(this.apiKey)}`;
    const requests = texts.map((t) => ({ model: `models/${model}`, content: { parts: [{ text: t }] } }));
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...this.extraHeaders },
      body: JSON.stringify({ requests }),
    });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Gemini embed failed (${res.status}): ${text}`);
    }
    const data = (await res.json()) as any;
    const vectors = (data?.embeddings ?? []).map((e: any) => e.values as number[]);
    return { vectors, model, provider: this.name };
  }
}