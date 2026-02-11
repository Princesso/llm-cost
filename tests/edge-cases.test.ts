import { describe, it, expect } from "vitest";
import {
  calculateCost,
  getModel,
  UnknownModelError,
  InvalidUsageError,
} from "../src/index";

describe("input validation", () => {
  it("inputTokens: -1 throws InvalidUsageError", () => {
    expect(() =>
      calculateCost({ model: "gpt-4o", inputTokens: -1, outputTokens: 0 })
    ).toThrow(InvalidUsageError);
    expect(() =>
      calculateCost({ model: "gpt-4o", inputTokens: -1, outputTokens: 0 })
    ).toThrow(/inputTokens must be >= 0/);
  });

  it("inputTokens: NaN throws InvalidUsageError", () => {
    expect(() =>
      calculateCost({
        model: "gpt-4o",
        inputTokens: NaN,
        outputTokens: 0,
      })
    ).toThrow(InvalidUsageError);
    expect(() =>
      calculateCost({
        model: "gpt-4o",
        inputTokens: NaN,
        outputTokens: 0,
      })
    ).toThrow(/finite number/);
  });

  it("inputTokens: Infinity throws InvalidUsageError", () => {
    expect(() =>
      calculateCost({
        model: "gpt-4o",
        inputTokens: Infinity,
        outputTokens: 0,
      })
    ).toThrow(InvalidUsageError);
    expect(() =>
      calculateCost({
        model: "gpt-4o",
        inputTokens: Infinity,
        outputTokens: 0,
      })
    ).toThrow(/finite number/);
  });

  it("inputTokens: 0, outputTokens: 0 returns zero cost", () => {
    const result = calculateCost({
      model: "gpt-4o",
      inputTokens: 0,
      outputTokens: 0,
    });
    expect(result.totalCost).toBe(0);
  });

  it("no usage dimensions throws InvalidUsageError", () => {
    expect(() =>
      calculateCost({ model: "gpt-4o" } as Parameters<typeof calculateCost>[0])
    ).toThrow(InvalidUsageError);
    expect(() =>
      calculateCost({ model: "gpt-4o" } as Parameters<typeof calculateCost>[0])
    ).toThrow(/At least one usage dimension must be provided/);
  });

  it("cachedInputTokens > inputTokens throws InvalidUsageError", () => {
    expect(() =>
      calculateCost({
        model: "gpt-4o",
        inputTokens: 100,
        cachedInputTokens: 200,
        outputTokens: 0,
      })
    ).toThrow(InvalidUsageError);
    expect(() =>
      calculateCost({
        model: "gpt-4o",
        inputTokens: 100,
        cachedInputTokens: 200,
        outputTokens: 0,
      })
    ).toThrow(/cachedInputTokens \(200\) cannot exceed inputTokens \(100\)/);
  });

  it("model: empty string throws UnknownModelError", () => {
    expect(() =>
      calculateCost({ model: "", inputTokens: 0, outputTokens: 0 })
    ).toThrow(UnknownModelError);
    expect(() =>
      calculateCost({ model: "", inputTokens: 0, outputTokens: 0 })
    ).toThrow(/Unknown model/);
  });

  it("model: undefined throws InvalidUsageError", () => {
    expect(() =>
      calculateCost({
        model: undefined as unknown as string,
        inputTokens: 0,
        outputTokens: 0,
      })
    ).toThrow(InvalidUsageError);
    expect(() =>
      calculateCost({
        model: undefined as unknown as string,
        inputTokens: 0,
        outputTokens: 0,
      })
    ).toThrow(/model is required/);
  });
});

describe("floating point precision", () => {
  it("single token costs are clean (no IEEE drift)", () => {
    const result = calculateCost({
      model: "gpt-4o",
      inputTokens: 1,
      outputTokens: 1,
    });
    expect(result.totalCost).toBe(0.0000125);
    expect(String(result.totalCost)).not.toMatch(/e-/);
    expect(Number.isFinite(result.totalCost)).toBe(true);
  });
});

describe("model resolution", () => {
  it("GPT-4o (case) resolves to gpt-4o", () => {
    const result = calculateCost({
      model: "GPT-4o",
      inputTokens: 1000,
      outputTokens: 0,
    });
    expect(result.model.modelId).toBe("gpt-4o");
  });

  it("gpt-4o-2024-08-06 resolves via alias", () => {
    const result = calculateCost({
      model: "gpt-4o-2024-08-06",
      inputTokens: 1000,
      outputTokens: 0,
    });
    expect(result.model.modelId).toBe("gpt-4o");
  });
});

describe("unknown model with typo", () => {
  it("includes helpful suggestion", () => {
    try {
      calculateCost({
        model: "gpt4o",
        inputTokens: 100,
        outputTokens: 50,
      });
    } catch (e) {
      expect(e).toBeInstanceOf(UnknownModelError);
      expect((e as Error).message).toMatch(/gpt-4o/);
    }
  });
});
