import type { CorruptPayloadDemoResult, RepositoryDemoResult } from "../diagnostics/repository-demo.js";

export {};

declare global {
  interface Window {
    readonly CineVoraDemo?: {
      forceFailure(serviceName: "catalog" | "reviews" | "promotions"): object;
      clearFailures(serviceName?: "catalog" | "reviews" | "promotions"): object;
      reloadServices(): Promise<unknown>;
      filterGenre(genre: string): Promise<unknown>;
      cacheStats(): object;
      repositoryDemo(): RepositoryDemoResult;
      corruptPayloadDemo(): CorruptPayloadDemoResult;
      repositoryStats(): object;
      clearTranslationCache(locale?: string): object;
      status(): object;
      help(): readonly string[];
    };
  }
}
