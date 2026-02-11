# Updating LLM pricing

This guide is for contributors who want to update or add model pricing in `llm-costprice`.

## Where to edit

All built-in pricing lives in **`src/data/models.ts`**. It exports a single array of `ModelPricing` objects. Edit that file only; do not add separate JSON or other data files.

## Before you start

1. **Verify prices at the source.** Open the provider’s official pricing page and confirm current USD rates. Prices change often; the spec asks that every price be verified before publishing.
2. **Use today’s date for `lastVerified`.** Set `lastVerified` to the date you verified the price (ISO 8601 date, e.g. `"2026-02-10"`).

## Provider pricing links (as of 2026)

- **OpenAI:** https://openai.com/api/pricing/
- **Anthropic:** https://www.anthropic.com/pricing
- **Google (Gemini):** https://ai.google.dev/pricing
- **Mistral:** https://mistral.ai/legal/pricing/
- **Cohere:** https://cohere.com/pricing
- **Together (Llama etc.):** https://www.together.ai/pricing

(If a URL has changed, update this list in your PR.)

## Adding a new model

1. In `src/data/models.ts`, add a new object to the `models` array.
2. Use the `ModelPricing` shape (see `src/types.ts`). At minimum you need:
   - `provider`, `modelId`, `inputCostPer1MTokens`, `outputCostPer1MTokens`, `lastVerified`
3. Optionally add:
   - `displayName`, `cachedInputCostPer1MTokens`, `contextWindow`, `maxOutputTokens`, `aliases`, `deprecated`
   - Character/audio fields if the provider bills that way (see existing entries).
4. For common shorthand or dated IDs, add `aliases` (e.g. `["gpt-4o-latest"]`) so lookup still works.

## Updating an existing model

1. Find the model in `src/data/models.ts` by `modelId` (or search by display name).
2. Update the cost fields to match the provider’s current pricing.
3. Set `lastVerified` to the verification date.
4. If the provider deprecated the model, set `deprecated: true` but keep the entry so historical usage can still be costed.

## Versioning

- **New models / new providers:** minor version bump.
- **Price-only changes:** patch version bump.
- **Breaking API or behavior changes:** major version bump.

## Tests

After editing `models.ts`, run:

```bash
npm test
```

Add or adjust tests in `tests/` if you change behavior (e.g. new billing type or edge case). Existing tests should continue to pass; update expected values if you intentionally change a price.

## Checklist for your PR

- [ ] All changed or added prices verified on the provider’s pricing page.
- [ ] `lastVerified` set to the verification date for touched models.
- [ ] `npm test` passes.
- [ ] No new runtime dependencies.
- [ ] CHANGELOG.md updated (patch for price updates, minor for new models).

Thank you for helping keep `llm-costprice` accurate.
