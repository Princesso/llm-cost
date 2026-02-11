import { describe, it, expect, beforeEach } from "vitest";
import {
  getModel,
  addModel,
  removeModel,
  listModels,
  listProviders,
  calculateCost,
  UnknownModelError,
} from "../src/index";

describe("getModel", () => {
  it("finds model by exact modelId", () => {
    const model = getModel("gpt-4o");
    expect(model).toBeDefined();
    expect(model!.modelId).toBe("gpt-4o");
    expect(model!.inputCostPer1MTokens).toBe(2.5);
  });

  it("lookup is case-insensitive", () => {
    const model = getModel("GPT-4o");
    expect(model?.modelId).toBe("gpt-4o");
  });

  it("finds model by alias", () => {
    const model = getModel("gpt-4o-2024-08-06");
    expect(model?.modelId).toBe("gpt-4o");
  });

  it("returns undefined for unknown model", () => {
    expect(getModel("nonexistent-model")).toBeUndefined();
  });
});

describe("model resolution (via calculateCost)", () => {
  it("resolves exact modelId", () => {
    const result = calculateCost({
      model: "gpt-4o",
      inputTokens: 1000,
      outputTokens: 0,
    });
    expect(result.model.modelId).toBe("gpt-4o");
  });

  it("resolves via date-suffix fallback", () => {
    const result = calculateCost({
      model: "gpt-4o-2025-01-15",
      inputTokens: 1000,
      outputTokens: 0,
    });
    expect(result.model.modelId).toBe("gpt-4o");
  });

  it("throws UnknownModelError for unknown model", () => {
    expect(() =>
      calculateCost({
        model: "nonexistent-model",
        inputTokens: 0,
        outputTokens: 0,
      })
    ).toThrow(UnknownModelError);
    expect(() =>
      calculateCost({
        model: "nonexistent-model",
        inputTokens: 0,
        outputTokens: 0,
      })
    ).toThrow(/Unknown model/);
  });

  it("suggests similar model for typo", () => {
    try {
      calculateCost({
        model: "gpt4o",
        inputTokens: 100,
        outputTokens: 50,
      });
    } catch (e) {
      expect(e).toBeInstanceOf(UnknownModelError);
      expect((e as Error).message).toMatch(/Did you mean/);
      expect((e as Error).message).toMatch(/gpt-4o/);
    }
  });
});

describe("addModel and removeModel", () => {
  beforeEach(() => {
    removeModel("my-fine-tune");
  });

  it("addModel registers custom model", () => {
    addModel({
      provider: "custom",
      modelId: "my-fine-tune",
      inputCostPer1MTokens: 10,
      outputCostPer1MTokens: 30,
      lastVerified: "2026-01-15",
    });
    const model = getModel("my-fine-tune");
    expect(model?.modelId).toBe("my-fine-tune");
    expect(model?.inputCostPer1MTokens).toBe(10);
  });

  it("addModel overwrites existing", () => {
    addModel({
      provider: "custom",
      modelId: "my-fine-tune",
      inputCostPer1MTokens: 10,
      outputCostPer1MTokens: 30,
      lastVerified: "2026-01-15",
    });
    addModel({
      provider: "custom",
      modelId: "my-fine-tune",
      inputCostPer1MTokens: 5,
      outputCostPer1MTokens: 15,
      lastVerified: "2026-01-20",
    });
    const model = getModel("my-fine-tune");
    expect(model?.inputCostPer1MTokens).toBe(5);
  });

  it("removeModel returns true when model existed", () => {
    addModel({
      provider: "custom",
      modelId: "my-fine-tune",
      inputCostPer1MTokens: 10,
      outputCostPer1MTokens: 30,
      lastVerified: "2026-01-15",
    });
    expect(removeModel("my-fine-tune")).toBe(true);
    expect(getModel("my-fine-tune")).toBeUndefined();
  });

  it("removeModel returns false when model did not exist", () => {
    expect(removeModel("nonexistent")).toBe(false);
  });
});

describe("listModels", () => {
  it("returns all models without filter", () => {
    const all = listModels();
    expect(all.length).toBeGreaterThan(20);
    expect(all.some((m) => m.modelId === "gpt-4o")).toBe(true);
  });

  it("filters by provider", () => {
    const anthropic = listModels("anthropic");
    expect(anthropic.every((m) => m.provider === "anthropic")).toBe(true);
    expect(anthropic.some((m) => m.modelId.includes("claude"))).toBe(true);
  });
});

describe("listProviders", () => {
  it("returns sorted unique providers", () => {
    const providers = listProviders();
    expect(providers).toEqual([...providers].sort());
    expect(new Set(providers).size).toBe(providers.length);
    expect(providers).toContain("openai");
    expect(providers).toContain("anthropic");
  });
});
