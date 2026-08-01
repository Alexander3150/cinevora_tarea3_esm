import type {
  MovieFilterCache,
  MovieFilterCacheStats,
  MovieFilterOptions,
  MovieFilterResult
} from "../models/movie-filter-cache.model.js";
import type { Movie } from "../models/movie.model.js";

function normalizeGenre(value: string): string {
  return String(value || "all")
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .trim()
    .toLowerCase();
}

function createCatalogFingerprint(movies: readonly Movie[]): string {
  if (movies.length === 0) {
    return "empty";
  }

  const firstId = movies[0]?.id ?? "first";
  const lastId = movies[movies.length - 1]?.id ?? "last";

  return `${movies.length}:${firstId}:${lastId}`;
}

function wait(milliseconds: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, milliseconds);
  });
}

export function createAsyncMovieFilter({
  delayMs = 520
}: MovieFilterOptions = {}): MovieFilterCache {
  const cache = new Map<string, readonly Movie[]>();
  let hits = 0;
  let misses = 0;

  async function filterByGenre(
    movies: readonly Movie[],
    genre: string
  ): Promise<MovieFilterResult> {
    const normalizedGenre = normalizeGenre(genre);
    const cacheKey = `${createCatalogFingerprint(movies)}::${normalizedGenre}`;
    const startedAt = performance.now();

    if (cache.has(cacheKey)) {
      hits += 1;

      return Object.freeze({
        movies: [...(cache.get(cacheKey) ?? [])],
        fromCache: true,
        durationMs: Math.round(performance.now() - startedAt),
        genre
      });
    }

    misses += 1;
    await wait(delayMs);

    const filteredMovies =
      normalizedGenre === "all"
        ? [...movies]
        : movies.filter((movie) =>
            movie.genres.some(
              (movieGenre) => normalizeGenre(movieGenre) === normalizedGenre
            )
          );

    cache.set(cacheKey, Object.freeze([...filteredMovies]));

    return Object.freeze({
      movies: filteredMovies,
      fromCache: false,
      durationMs: Math.round(performance.now() - startedAt),
      genre
    });
  }

  function clear(): void {
    cache.clear();
  }

  function stats(): MovieFilterCacheStats {
    return Object.freeze({
      hits,
      misses,
      entries: cache.size
    });
  }

  return Object.freeze({
    filterByGenre,
    clear,
    stats
  });
}
