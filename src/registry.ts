import type { ModelPricing } from "./types";
import { UnknownModelError } from "./errors";
import { models as initialModels } from "./data/models";

const modelMap = new Map<string, ModelPricing>();
const aliasMap = new Map<string, string>();

function levenshtein(a: string, b: string): number {
  const an = a.length;
  const bn = b.length;
  const dp: number[][] = Array(an + 1)
    .fill(null)
    .map(() => Array(bn + 1).fill(0));
  for (let i = 0; i <= an; i++) dp[i][0] = i;
  for (let j = 0; j <= bn; j++) dp[0][j] = j;
  for (let i = 1; i <= an; i++) {
    for (let j = 1; j <= bn; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
    }
  }
  return dp[an][bn];
}

function normalizeKey(id: string): string {
  return id.trim().toLowerCase();
}

const DATE_SUFFIX = /-\d{4}-\d{2}-\d{2}$/;

function registerModel(pricing: ModelPricing): void {
  const key = normalizeKey(pricing.modelId);
  const previous = modelMap.get(key);
  if (previous?.aliases) {
    for (const a of previous.aliases) {
      aliasMap.delete(normalizeKey(a));
    }
  }
  modelMap.set(key, pricing);
  if (pricing.aliases) {
    for (const alias of pricing.aliases) {
      aliasMap.set(normalizeKey(alias), key);
    }
  }
}

function buildRegistry(): void {
  modelMap.clear();
  aliasMap.clear();
  for (const m of initialModels) {
    registerModel(m);
  }
}

buildRegistry();

/**
 * Resolve a model string to a ModelPricing.
 * 1. Exact match (case-insensitive)
 * 2. Alias match
 * 3. Date-suffix fallback (strip YYYY-MM-DD)
 * @throws UnknownModelError if not found
 */
export function resolveModel(modelId: string): ModelPricing {
  if (modelId == null || (typeof modelId === "string" && modelId.trim() === "")) {
    throw new UnknownModelError(String(modelId ?? ""));
  }
  const input = String(modelId).trim();
  const key = normalizeKey(input);

  let pricing = modelMap.get(key);
  if (pricing) return pricing;

  pricing = aliasMap.get(key) ? modelMap.get(aliasMap.get(key)!) : undefined;
  if (pricing) return pricing;

  const withoutDate = input.replace(DATE_SUFFIX, "").trim();
  if (withoutDate !== input) {
    const baseKey = normalizeKey(withoutDate);
    pricing = modelMap.get(baseKey);
    if (pricing) return pricing;
    const aliasResolved = aliasMap.get(baseKey);
    if (aliasResolved) return modelMap.get(aliasResolved)!;
  }

  const allIds = Array.from(modelMap.keys());
  const suggestions = allIds
    .filter((id) => levenshtein(key, id) <= 3)
    .slice(0, 5)
    .map((id) => modelMap.get(id)!.modelId);
  const err = new UnknownModelError(input);
  if (suggestions.length > 0) {
    (err as Error).message =
      err.message + ` Did you mean: ${suggestions.map((s) => `"${s}"`).join(", ")}?`;
  }
  throw err;
}

/**
 * Look up a model's pricing info. Returns undefined if not found (does not throw).
 */
export function getModel(modelId: string): ModelPricing | undefined {
  if (modelId == null || (typeof modelId === "string" && modelId.trim() === "")) {
    return undefined;
  }
  const input = String(modelId).trim();
  const key = normalizeKey(input);
  let pricing = modelMap.get(key);
  if (pricing) return pricing;
  const aliasKey = aliasMap.get(key);
  if (aliasKey) return modelMap.get(aliasKey);
  const withoutDate = input.replace(DATE_SUFFIX, "").trim();
  if (withoutDate !== input) {
    const baseKey = normalizeKey(withoutDate);
    pricing = modelMap.get(baseKey);
    if (pricing) return pricing;
    const resolved = aliasMap.get(baseKey);
    if (resolved) return modelMap.get(resolved);
  }
  return undefined;
}

/**
 * Register a custom model at runtime. Overwrites if modelId already exists.
 * Not thread-safe in worker environments.
 */
export function addModel(pricing: ModelPricing): void {
  registerModel(pricing);
}

/**
 * Remove a model from the registry. Returns true if it existed.
 * Not thread-safe in worker environments.
 */
export function removeModel(modelId: string): boolean {
  const key = normalizeKey(String(modelId).trim());
  const existing = modelMap.get(key);
  if (!existing) return false;
  if (existing.aliases) {
    for (const a of existing.aliases) {
      aliasMap.delete(normalizeKey(a));
    }
  }
  return modelMap.delete(key);
}

/**
 * List all models, optionally filtered by provider.
 */
export function listModels(provider?: string): ModelPricing[] {
  const list = Array.from(modelMap.values());
  if (provider == null || provider === "") return list;
  const normProvider = provider.trim().toLowerCase();
  return list.filter((m) => m.provider.toLowerCase() === normProvider);
}

/**
 * Returns a sorted array of all provider names.
 */
export function listProviders(): string[] {
  const set = new Set<string>();
  for (const m of modelMap.values()) {
    set.add(m.provider);
  }
  return Array.from(set).sort();
}
