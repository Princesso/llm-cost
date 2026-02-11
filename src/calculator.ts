import type { LLMUsage, CostResult, ModelPricing } from "./types";
import { InvalidUsageError } from "./errors";
import { resolveModel } from "./registry";

const DECIMALS = 10;
const SCALE = 10 ** DECIMALS;

function roundCost(value: number): number {
  return Math.round(value * SCALE) / SCALE;
}

function safeCost(units: number, costPer1M: number): number {
  return roundCost((units / 1_000_000) * costPer1M);
}

function validateFinite(value: number | undefined, name: string): void {
  if (value === undefined) return;
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new InvalidUsageError(`${name} must be a finite number`);
  }
  if (value < 0) {
    throw new InvalidUsageError(`${name} must be >= 0`);
  }
}

function validateUsage(usage: LLMUsage): void {
  if (usage.model == null) {
    throw new InvalidUsageError("model is required");
  }
  validateFinite(usage.inputTokens, "inputTokens");
  validateFinite(usage.outputTokens, "outputTokens");
  validateFinite(usage.cachedInputTokens, "cachedInputTokens");
  validateFinite(usage.inputCharacters, "inputCharacters");
  validateFinite(usage.outputCharacters, "outputCharacters");
  validateFinite(usage.audioInputSeconds, "audioInputSeconds");
  validateFinite(usage.audioOutputSeconds, "audioOutputSeconds");

  const inputTokens = usage.inputTokens ?? 0;
  const cachedInputTokens = usage.cachedInputTokens ?? 0;
  if (cachedInputTokens > inputTokens) {
    throw new InvalidUsageError(
      `cachedInputTokens (${cachedInputTokens}) cannot exceed inputTokens (${inputTokens})`
    );
  }

  const hasAnyDimension =
    usage.inputTokens !== undefined ||
    usage.outputTokens !== undefined ||
    usage.inputCharacters !== undefined ||
    usage.outputCharacters !== undefined ||
    usage.audioInputSeconds !== undefined ||
    usage.audioOutputSeconds !== undefined;

  if (!hasAnyDimension) {
    throw new InvalidUsageError("At least one usage dimension must be provided");
  }
}

function computeCost(usage: LLMUsage, model: ModelPricing): CostResult {
  let inputCost = 0;
  let outputCost = 0;
  let cachedInputCost = 0;
  let audioCost = 0;

  const inputTokens = usage.inputTokens ?? 0;
  const outputTokens = usage.outputTokens ?? 0;
  const cachedInputTokens = usage.cachedInputTokens ?? 0;
  const inputChars = usage.inputCharacters ?? 0;
  const outputChars = usage.outputCharacters ?? 0;
  const audioIn = usage.audioInputSeconds ?? 0;
  const audioOut = usage.audioOutputSeconds ?? 0;

  const useCharacterInput =
    model.inputCostPer1MCharacters != null &&
    usage.inputCharacters !== undefined &&
    usage.inputCharacters > 0;
  const useCharacterOutput =
    model.outputCostPer1MCharacters != null &&
    usage.outputCharacters !== undefined &&
    usage.outputCharacters > 0;

  if (useCharacterInput && model.inputCostPer1MCharacters != null) {
    inputCost = safeCost(inputChars, model.inputCostPer1MCharacters);
  } else if (inputTokens > 0) {
    const cachedRate = model.cachedInputCostPer1MTokens;
    const billCached = cachedRate != null && cachedInputTokens > 0;
    const nonCached = billCached ? inputTokens - cachedInputTokens : inputTokens;
    if (billCached) {
      cachedInputCost = safeCost(cachedInputTokens, cachedRate!);
    }
    if (nonCached > 0) {
      inputCost = safeCost(nonCached, model.inputCostPer1MTokens);
    }
  }

  if (useCharacterOutput && model.outputCostPer1MCharacters != null) {
    outputCost = safeCost(outputChars, model.outputCostPer1MCharacters);
  } else if (outputTokens > 0 && model.outputCostPer1MTokens != null) {
    outputCost = safeCost(outputTokens, model.outputCostPer1MTokens);
  }

  if (model.audioInputCostPerSecond != null && audioIn > 0) {
    audioCost = roundCost(audioCost + audioIn * model.audioInputCostPerSecond);
  }
  if (model.audioOutputCostPerSecond != null && audioOut > 0) {
    audioCost = roundCost(audioCost + audioOut * model.audioOutputCostPerSecond);
  }

  const totalCost = roundCost(
    inputCost + outputCost + cachedInputCost + audioCost
  );

  return {
    totalCost,
    breakdown: {
      inputCost,
      outputCost,
      cachedInputCost,
      audioCost,
    },
    model: {
      provider: model.provider,
      modelId: model.modelId,
      displayName: model.displayName,
    },
    currency: "USD",
  };
}

/**
 * Calculate the cost of an LLM API call from usage and model.
 * @param usage - Model id and token/character/audio usage
 * @returns Cost result with total and breakdown in USD
 * @throws UnknownModelError if model is not in the registry
 * @throws InvalidUsageError if usage is invalid
 */
export function calculateCost(usage: LLMUsage): CostResult {
  validateUsage(usage);
  const model = resolveModel(usage.model);
  return computeCost(usage, model);
}

/**
 * Alias for calculateCost. Use whichever name fits your codebase.
 */
export function estimateCost(usage: LLMUsage): CostResult {
  return calculateCost(usage);
}

/**
 * Convenience function that returns only the total cost as a number.
 */
export function getCost(
  model: string,
  inputTokens: number,
  outputTokens: number
): number {
  return calculateCost({
    model,
    inputTokens,
    outputTokens,
  }).totalCost;
}
