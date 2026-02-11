import type { FormatOptions } from "./types";

/**
 * Format a cost number into a human-readable string.
 * @param usd - Cost in USD
 * @param options - Optional decimals and symbol
 * @returns Formatted string, e.g. "$0.003750"
 */
export function formatCost(usd: number, options?: FormatOptions): string {
  const decimals = options?.decimals ?? 6;
  const symbol = options?.symbol !== false;
  const fixed = usd.toFixed(decimals);
  return symbol ? `$${fixed}` : fixed;
}
