import { describe, it, expect } from "vitest";
import { formatCost } from "../src/index";

describe("formatCost", () => {
  it("formats with default (6 decimals, symbol)", () => {
    expect(formatCost(0.00375)).toBe("$0.003750");
  });

  it("custom decimal places", () => {
    expect(formatCost(0.00375, { decimals: 4 })).toBe("$0.0037");
  });

  it("no symbol when symbol: false", () => {
    expect(formatCost(1.5, { symbol: false })).toBe("1.500000");
  });

  it("zero cost", () => {
    expect(formatCost(0)).toBe("$0.000000");
  });

  it("large cost (> $1)", () => {
    expect(formatCost(100.5)).toBe("$100.500000");
  });

  it("very small cost", () => {
    expect(formatCost(0.0000001, { decimals: 7 })).toBe("$0.0000001");
  });
});
