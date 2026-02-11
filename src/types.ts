/**
 * Pricing information for a single LLM model.
 */
export interface ModelPricing {
  /** Provider name, e.g. "openai", "anthropic", "google", "mistral" */
  provider: string;

  /** Model ID as used in the API, e.g. "gpt-4o", "claude-sonnet-4-20250514" */
  modelId: string;

  /** Optional human-friendly display name, e.g. "GPT-4o" */
  displayName?: string;

  /** Cost per 1M input tokens in USD */
  inputCostPer1MTokens: number;

  /** Cost per 1M output tokens in USD */
  outputCostPer1MTokens: number;

  /** Cost per 1M cached/prompt-cached input tokens in USD (if provider supports it) */
  cachedInputCostPer1MTokens?: number;

  /** Cost per image generated (for image models like DALL-E), varies by resolution */
  imageCosts?: Record<string, number>;

  /** Cost per 1M input characters (for models billed by character like some Google models) */
  inputCostPer1MCharacters?: number;

  /** Cost per 1M output characters */
  outputCostPer1MCharacters?: number;

  /** Cost per second of audio input (e.g. Whisper) */
  audioInputCostPerSecond?: number;

  /** Cost per second of audio output (e.g. TTS) */
  audioOutputCostPerSecond?: number;

  /** Context window size in tokens (informational) */
  contextWindow?: number;

  /** Maximum output tokens (informational) */
  maxOutputTokens?: number;

  /** Date this pricing was last verified (ISO 8601 date string) */
  lastVerified: string;

  /** Whether this model is deprecated */
  deprecated?: boolean;

  /** Optional aliases this model is known by, e.g. ["gpt-4o-latest"] */
  aliases?: string[];
}

/**
 * Usage input for cost calculation.
 */
export interface LLMUsage {
  /** Model ID string, e.g. "gpt-4o" or "claude-sonnet-4-20250514" */
  model: string;

  /** Number of input/prompt tokens */
  inputTokens?: number;

  /** Number of output/completion tokens */
  outputTokens?: number;

  /** Number of cached input tokens (subset of inputTokens, not additional) */
  cachedInputTokens?: number;

  /** Number of input characters (for character-billed models) */
  inputCharacters?: number;

  /** Number of output characters */
  outputCharacters?: number;

  /** Duration of audio input in seconds */
  audioInputSeconds?: number;

  /** Duration of audio output in seconds */
  audioOutputSeconds?: number;
}

/**
 * Result of a cost calculation.
 */
export interface CostResult {
  /** Total cost in USD */
  totalCost: number;

  /** Breakdown of cost components */
  breakdown: {
    inputCost: number;
    outputCost: number;
    cachedInputCost: number;
    audioCost: number;
  };

  /** The resolved model pricing used for calculation */
  model: {
    provider: string;
    modelId: string;
    displayName?: string;
  };

  /** Currency is always USD */
  currency: "USD";
}

/**
 * Options for formatting cost output.
 */
export interface FormatOptions {
  /** Number of decimal places (default: 6) */
  decimals?: number;
  /** Whether to include the "$" symbol (default: true) */
  symbol?: boolean;
}
