import type { Movie } from "./movie.model.js";

export interface MovieFilterResult {
  readonly movies: Movie[];
  readonly fromCache: boolean;
  readonly durationMs: number;
  readonly genre: string;
}

export interface MovieFilterCacheStats {
  readonly hits: number;
  readonly misses: number;
  readonly entries: number;
}

export interface MovieFilterCache {
  filterByGenre(movies: readonly Movie[], genre: string): Promise<MovieFilterResult>;
  clear(): void;
  stats(): MovieFilterCacheStats;
}

export interface MovieFilterOptions {
  readonly delayMs?: number;
}
