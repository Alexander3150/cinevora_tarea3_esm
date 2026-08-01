import type { MovieFilterCacheStats, MovieFilterResult } from "../models/movie-filter-cache.model.js";
import type { PlatformData } from "../models/platform-data.model.js";
import type { ServiceName } from "../models/service-status.model.js";

export interface CineVoraDemoApi {
  forceFailure(serviceName: ServiceName): { readonly forcedFailures: readonly ServiceName[] };
  clearFailures(serviceName?: ServiceName): { readonly forcedFailures: readonly ServiceName[] };
  reloadServices(): Promise<PlatformData>;
  filterGenre(genre: string): Promise<MovieFilterResult>;
  cacheStats(): MovieFilterCacheStats;
  clearTranslationCache(locale?: string): { readonly cleared: string };
  status(): { readonly forcedFailures: readonly ServiceName[] };
  help(): readonly string[];
}

declare global {
  interface Window {
    CineVoraDemo: CineVoraDemoApi;
  }
}

export {};
