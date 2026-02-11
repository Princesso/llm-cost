import { describe, it, expect } from "vitest";
import {
  calculateCost,
  getCost,
  estimateCost,
  addModel,
  removeModel,
} from "../src/index";

describe("calculateCost", () => {
  it("calculates cost for gpt-4o", () => {
    const result = calculateCost({
      model: "gpt-4o",
      inputTokens: 1_500_000,
      outputTokens: 500_000,
    });
    expect(result.currency).toBe("USD");
    expect(result.model.provider).toBe("openai");
    expect(result.model.modelId).toBe("gpt-4o");
    // 1.5M * 2.5/1M = 3.75, 0.5M * 10/1M = 5
    expect(result.breakdown.inputCost).toBe(3.75);
    expect(result.breakdown.outputCost).toBe(5);
    expect(result.totalCost).toBe(8.75);
  });

  it("calculates cost for claude-sonnet-4-20250514", () => {
    const result = calculateCost({
      model: "claude-sonnet-4-20250514",
      inputTokens: 1000,
      outputTokens: 500,
    });
    // 1000 * 3/1e6 = 0.003, 500 * 15/1e6 = 0.0075
    expect(result.totalCost).toBe(0.0105);
    expect(result.breakdown.inputCost).toBe(0.003);
    expect(result.breakdown.outputCost).toBe(0.0075);
  });

  it("calculates cost for gemini-2.5-flash", () => {
    const result = calculateCost({
      model: "gemini-2.5-flash",
      inputTokens: 1_000_000,
      outputTokens: 1_000_000,
    });
    expect(result.breakdown.inputCost).toBe(0.15);
    expect(result.breakdown.outputCost).toBe(0.6);
    expect(result.totalCost).toBe(0.75);
  });

  it("calculates cost for mistral-small-latest", () => {
    const result = calculateCost({
      model: "mistral-small-latest",
      inputTokens: 100_000,
      outputTokens: 50_000,
    });
    expect(result.breakdown.inputCost).toBe(0.02);
    expect(result.breakdown.outputCost).toBe(0.03);
    expect(result.totalCost).toBe(0.05);
  });

  it("calculates cost for command-r (Cohere)", () => {
    const result = calculateCost({
      model: "command-r",
      inputTokens: 1_000_000,
      outputTokens: 500_000,
    });
    expect(result.breakdown.inputCost).toBe(0.15);
    expect(result.breakdown.outputCost).toBe(0.3);
    expect(result.totalCost).toBe(0.45);
  });

  it("calculates cost for llama-3.1-70b (Together)", () => {
    const result = calculateCost({
      model: "llama-3.1-70b",
      inputTokens: 1000,
      outputTokens: 1000,
    });
    expect(result.breakdown.inputCost).toBe(0.0009);
    expect(result.breakdown.outputCost).toBe(0.0009);
    expect(result.totalCost).toBe(0.0018);
  });

  it("zero tokens returns zero cost", () => {
    const result = calculateCost({
      model: "gpt-4o",
      inputTokens: 0,
      outputTokens: 0,
    });
    expect(result.totalCost).toBe(0);
    expect(result.breakdown.inputCost).toBe(0);
    expect(result.breakdown.outputCost).toBe(0);
  });

  it("cached input: partial cache billed correctly", () => {
    const result = calculateCost({
      model: "gpt-4o",
      inputTokens: 1000,
      cachedInputTokens: 600,
      outputTokens: 0,
    });
    // 400 at 2.5/1M = 0.001, 600 at 1.25/1M = 0.00075
    expect(result.breakdown.inputCost).toBe(0.001);
    expect(result.breakdown.cachedInputCost).toBe(0.00075);
    expect(result.totalCost).toBe(0.00175);
  });

  it("cached input: full cache", () => {
    const result = calculateCost({
      model: "gpt-4o",
      inputTokens: 1000,
      cachedInputTokens: 1000,
      outputTokens: 0,
    });
    expect(result.breakdown.inputCost).toBe(0);
    expect(result.breakdown.cachedInputCost).toBe(0.00125);
    expect(result.totalCost).toBe(0.00125);
  });

  it("cached input: no cache support uses standard input rate", () => {
    const result = calculateCost({
      model: "gpt-3.5-turbo",
      inputTokens: 1000,
      cachedInputTokens: 600,
      outputTokens: 0,
    });
    // No cachedInputCostPer1MTokens, so all 1000 at 0.5/1M
    expect(result.breakdown.cachedInputCost).toBe(0);
    expect(result.breakdown.inputCost).toBe(0.0005);
    expect(result.totalCost).toBe(0.0005);
  });

  it("large token counts (10M) have no overflow", () => {
    const result = calculateCost({
      model: "gpt-4o-mini",
      inputTokens: 10_000_000,
      outputTokens: 10_000_000,
    });
    expect(result.breakdown.inputCost).toBe(1.5);
    expect(result.breakdown.outputCost).toBe(6);
    expect(result.totalCost).toBe(7.5);
    expect(Number.isFinite(result.totalCost)).toBe(true);
  });

  it("estimateCost is alias for calculateCost", () => {
    const usage = { model: "gpt-4o", inputTokens: 100, outputTokens: 50 };
    expect(estimateCost(usage)).toEqual(calculateCost(usage));
  });

  it("character-based billing when model has character pricing", () => {
    removeModel("char-model");
    addModel({
      provider: "google",
      modelId: "char-model",
      inputCostPer1MTokens: 1,
      outputCostPer1MTokens: 2,
      inputCostPer1MCharacters: 0.5,
      outputCostPer1MCharacters: 1,
      lastVerified: "2026-02-01",
    });
    const result = calculateCost({
      model: "char-model",
      inputCharacters: 1_000_000,
      outputCharacters: 500_000,
    });
    expect(result.breakdown.inputCost).toBe(0.5);
    expect(result.breakdown.outputCost).toBe(0.5);
    expect(result.totalCost).toBe(1);
    removeModel("char-model");
  });

  it("audio billing when model has audio pricing", () => {
    removeModel("audio-model");
    addModel({
      provider: "openai",
      modelId: "audio-model",
      inputCostPer1MTokens: 0,
      outputCostPer1MTokens: 0,
      audioInputCostPerSecond: 0.006,
      audioOutputCostPerSecond: 0.024,
      lastVerified: "2026-02-01",
    });
    const result = calculateCost({
      model: "audio-model",
      inputTokens: 0,
      outputTokens: 0,
      audioInputSeconds: 100,
      audioOutputSeconds: 50,
    });
    expect(result.breakdown.audioCost).toBe(1.8); // 100*0.006 + 50*0.024
    expect(result.totalCost).toBe(1.8);
    removeModel("audio-model");
  });
});

describe("getCost", () => {
  it("returns total cost only", () => {
    const cost = getCost("claude-sonnet-4-20250514", 1000, 500);
    expect(cost).toBe(0.0105);
    expect(typeof cost).toBe("number");
  });
});
