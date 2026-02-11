# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2026-02-10

### Added

- Initial release.
- `calculateCost(usage)` and `estimateCost(usage)` for full cost results.
- `getCost(model, inputTokens, outputTokens)` for a single number.
- `getModel(modelId)`, `listModels(provider?)`, `listProviders()` for registry queries.
- `addModel(pricing)` and `removeModel(modelId)` for custom models.
- `formatCost(usd, options?)` for human-readable output.
- Pricing registry for OpenAI, Anthropic, Google, Mistral, Cohere, and Meta (via Together).
- Support for token-based and character-based billing, prompt caching, and audio costs.
- Model resolution by exact ID, alias, and date-suffix fallback.
- `UnknownModelError` and `InvalidUsageError` with clear messages and optional suggestions.
