import type { Movie } from "../models/movie.model.js";

export interface GenreFilterResult {
  readonly movies: readonly Movie[];
  readonly fromCache: boolean;
  readonly durationMs: number;
  readonly genre: string;
}

export interface MovieFilterCache {
  filterByGenre(movies: readonly Movie[], genre: string): Promise<GenreFilterResult>;
  clear(): void;
  stats(): { readonly hits: number; readonly misses: number; readonly entries: number };
}

function normalizeGenre(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .trim()
    .toLowerCase();
}

function createCatalogFingerprint(movies: readonly Movie[]): string {
  if (movies.length === 0) {
    return "empty";
  }

  const first = movies[0]?.id ?? "first";
  const last = movies[movies.length - 1]?.id ?? "last";
  return `${movies.length}:${String(first)}:${String(last)}`;
}

function wait(milliseconds: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, milliseconds);
  });
}

export function createAsyncMovieFilter(delayMs = 520): MovieFilterCache {
  const cache = new Map<string, readonly Movie[]>();
  let hits = 0;
  let misses = 0;

  return Object.freeze({
    async filterByGenre(movies: readonly Movie[], genre: string): Promise<GenreFilterResult> {
      const normalizedGenre = normalizeGenre(genre || "all");
      const cacheKey = `${createCatalogFingerprint(movies)}::${normalizedGenre}`;
      const startedAt = performance.now();

      const cached = cache.get(cacheKey);
      if (cached) {
        hits += 1;
        return Object.freeze({
          movies: [...cached],
          fromCache: true,
          durationMs: Math.round(performance.now() - startedAt),
          genre
        });
      }

      misses += 1;
      await wait(delayMs);

      const filtered =
        normalizedGenre === "all"
          ? [...movies]
          : movies.filter((movie) =>
              movie.genres.some((movieGenre) => normalizeGenre(movieGenre) === normalizedGenre)
            );

      cache.set(cacheKey, Object.freeze([...filtered]));

      return Object.freeze({
        movies: filtered,
        fromCache: false,
        durationMs: Math.round(performance.now() - startedAt),
        genre
      });
    },
    clear(): void {
      cache.clear();
    },
    stats() {
      return Object.freeze({ hits, misses, entries: cache.size });
    }
  });
}
