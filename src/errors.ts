/**
 * Thrown when the requested model is not in the registry.
 */
export class UnknownModelError extends Error {
  constructor(public readonly modelId: string) {
    super(
      `Unknown model: "${modelId}". Use addModel() to register custom models, or listModels() to see available models.`
    );
    this.name = "UnknownModelError";
  }
}

/**
 * Thrown when usage data is invalid (negative counts, cached > input, etc.).
 */
export class InvalidUsageError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InvalidUsageError";
  }
}
