import OpenAI from "openai";
import type { AIMessage, AIProvider, AIProviderConfig, ConnectionTestResult, StreamChunk } from "./provider";
import { OPENAI_FALLBACK_MODEL, isLatestSentinel, resolveLatestOpenAIModel } from "./openai-models";
import { ProviderCreditsExhaustedError, isOpenAICreditsError } from "./credit-status";

function humanizeOpenAIError(error: unknown): Error {
  // Checked before the rate-limit branch: an empty account also arrives as a 429, and
  // telling someone with no credits to "wait a moment" sends them waiting for nothing.
  if (error instanceof OpenAI.APIError && isOpenAICreditsError(error)) {
    return new ProviderCreditsExhaustedError("openai", error.message);
  }
  if (error instanceof OpenAI.AuthenticationError) {
    return new Error("OpenAI API key is invalid or expired. Go to Settings → AI Provider to update it.");
  }
  if (error instanceof OpenAI.RateLimitError) {
    const msg = "OpenAI rate limit reached. Wait a moment then retry, or upgrade your usage tier at platform.openai.com.";
    const err = new Error(msg) as Error & { retryAfterMs?: number };
    const retryAfterSec = error.headers?.get("retry-after");
    if (retryAfterSec) {
      const ms = parseFloat(retryAfterSec) * 1000;
      if (Number.isFinite(ms) && ms > 0) err.retryAfterMs = ms;
    }
    return err;
  }
  if (error instanceof OpenAI.APIConnectionTimeoutError) {
    return new Error("OpenAI request timed out. The model may be overloaded — retry in a few seconds.");
  }
  if (error instanceof OpenAI.APIUserAbortError) {
    return new Error("Request was cancelled before it completed. Try again.");
  }
  if (error instanceof OpenAI.InternalServerError) {
    return new Error(`OpenAI service error (${error.status}). This is on OpenAI's side — retry in a moment.`);
  }
  if (error instanceof OpenAI.APIError) {
    const status = error.status;
    if (status === 429) return new Error("OpenAI quota exceeded. Check your usage at platform.openai.com/usage.");
    if (status === 503) return new Error("OpenAI is temporarily unavailable. Retry in a few seconds.");
    return new Error(`OpenAI error (HTTP ${status}): ${error.message}`);
  }
  if (error instanceof Error && error.name === "AbortError") {
    return new Error("Request aborted — likely a network timeout. Check your connection and retry.");
  }
  return new Error(error instanceof Error ? error.message : String(error));
}

/**
 * GPT-5 and every later generation, and the o-series, reason before answering and take
 * no sampling parameters.
 *
 * This used to match only `gpt-5…`. The "latest" setting then resolved to a newer
 * generation, the check said "not a reasoning model", and every section rewrite and
 * resume part went out with a temperature the model refused — a 400 on work that would
 * otherwise have run.
 */
export function isOpenAIReasoningModel(model: string): boolean {
  const id = model.trim().toLowerCase();
  if (/^o\d/.test(id)) return true;
  const generation = /^gpt-(\d+)/.exec(id);
  return generation !== null && Number(generation[1]) >= 5;
}

/**
 * A 400 that says the model refuses a tuning parameter we sent — `temperature` on a
 * reasoning model, `reasoning_effort` on a chat model.
 *
 * The name check above is a guess about models that do not exist yet, so it will be
 * wrong again one day. When it is, the request is retried once without those
 * parameters: they only nudge the output, and losing the nudge beats losing the answer.
 */
export function isUnsupportedTuningError(error: unknown): boolean {
  if (!(error instanceof OpenAI.BadRequestError)) return false;
  const text = `${error.message} ${error.param ?? ""}`.toLowerCase();
  return /temperature|reasoning_effort|top_p/.test(text) && /unsupported|not support/.test(text);
}

/** Run a request with tuning; if the model refuses the tuning, run it once more without. */
async function withTuningFallback<T>(
  tuning: Record<string, unknown>,
  run: (tuning: Record<string, unknown>) => Promise<T>
): Promise<T> {
  try {
    return await run(tuning);
  } catch (error) {
    if (Object.keys(tuning).length === 0 || !isUnsupportedTuningError(error)) throw error;
    return run({});
  }
}

/**
 * A reasoning model rejects `temperature` and accepts `reasoning_effort`; an older chat
 * model is the other way round. Sending the wrong one is a 400 on a request that would
 * otherwise have worked.
 */
function openAITuningFor(model: string, config?: Partial<AIProviderConfig>) {
  if (isOpenAIReasoningModel(model)) {
    return config?.reasoning === "low" ? { reasoning_effort: "low" as const } : {};
  }
  return config?.temperature !== undefined ? { temperature: config.temperature } : {};
}

export class OpenAIProvider implements AIProvider {
  readonly name = "openai";
  readonly defaultModel = OPENAI_FALLBACK_MODEL;

  private readonly client: OpenAI;
  private readonly config: AIProviderConfig;

  constructor(config: AIProviderConfig) {
    this.config = config;
    this.client = new OpenAI({ apiKey: config.apiKey, timeout: 120_000 });
  }

  private get model() {
    return this.config.model ?? this.defaultModel;
  }

  /** Once a sentinel has been resolved, the concrete id is what ran — and what
   *  provenance, error reports and the saved evaluation must name. */
  private resolved = "";

  get effectiveModel() {
    return this.resolved || this.model;
  }

  /** The stored model may be the "latest" sentinel; turn it into a concrete id.
   *  Cached inside resolveLatestOpenAIModel, so this is a no-op on the hot path. */
  private async resolveModel(override?: string): Promise<string> {
    const requested = override ?? this.model;
    if (!isLatestSentinel(requested)) return requested;
    this.resolved = await resolveLatestOpenAIModel(this.client, this.config.apiKey ?? "");
    return this.resolved;
  }

  private toOpenAIMessages(messages: AIMessage[]): OpenAI.Chat.ChatCompletionMessageParam[] {
    return messages.map((m) => ({
      role: m.role,
      content: m.content
    }));
  }

  async prepare(): Promise<void> {
    await this.resolveModel();
  }

  async generateText(messages: AIMessage[], config?: Partial<AIProviderConfig>): Promise<string> {
    try {
      const model = await this.resolveModel(config?.model);
      const response = await withTuningFallback(openAITuningFor(model, config), (tuning) =>
        this.client.chat.completions.create({
          model,
          max_completion_tokens: config?.maxTokens ?? 4096,
          ...tuning,
          messages: this.toOpenAIMessages(messages)
        })
      );
      return response.choices[0]?.message?.content ?? "";
    } catch (error) {
      throw humanizeOpenAIError(error);
    }
  }

  async generateJSON<T>(messages: AIMessage[], _hint: string, config?: Partial<AIProviderConfig>): Promise<T> {
    try {
      const model = await this.resolveModel(config?.model);
      const response = await withTuningFallback(openAITuningFor(model, config), (tuning) =>
        this.client.chat.completions.create({
          model,
          max_completion_tokens: config?.maxTokens ?? 4096,
          ...tuning,
          response_format: { type: "json_object" },
          messages: this.toOpenAIMessages(messages)
        })
      );
      return JSON.parse(response.choices[0]?.message?.content ?? "{}") as T;
    } catch (error) {
      throw humanizeOpenAIError(error);
    }
  }

  async *stream(messages: AIMessage[], config?: Partial<AIProviderConfig>): AsyncIterable<StreamChunk> {
    try {
      // Same tuning rule as the other calls: this used to send `temperature` to every
      // model, reasoning ones included.
      const model = await this.resolveModel(config?.model);
      const stream = this.client.chat.completions.stream({
        model,
        max_completion_tokens: config?.maxTokens ?? 4096,
        ...openAITuningFor(model, config),
        messages: this.toOpenAIMessages(messages)
      });

      for await (const chunk of stream) {
        const text = chunk.choices[0]?.delta?.content ?? "";
        if (text) yield { text, done: false };
      }

      yield { text: "", done: true };
    } catch (error) {
      throw humanizeOpenAIError(error);
    }
  }

  async testConnection(): Promise<ConnectionTestResult> {
    const start = Date.now();
    try {
      const response = await this.client.chat.completions.create({
        model: await this.resolveModel(),
        max_completion_tokens: 10,
        messages: [{ role: "user", content: "hi" }]
      });
      return {
        ok: true,
        latencyMs: Date.now() - start,
        model: response.model
      };
    } catch (error) {
      return {
        ok: false,
        latencyMs: Date.now() - start,
        model: this.model,
        error: humanizeOpenAIError(error).message
      };
    }
  }
}
