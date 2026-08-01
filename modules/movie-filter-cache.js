function normalizeGenre(value) {
  return String(value || "all")
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .trim()
    .toLowerCase();
}

function createCatalogFingerprint(movies) {
  if (!Array.isArray(movies) || movies.length === 0) {
    return "empty";
  }

  const firstId = movies[0]?.id ?? "first";
  const lastId =
    movies[movies.length - 1]?.id ?? "last";

  return `${movies.length}:${firstId}:${lastId}`;
}

function wait(milliseconds) {
  return new Promise((resolve) => {
    window.setTimeout(resolve, milliseconds);
  });
}

export function createAsyncMovieFilter({
  delayMs = 520
} = {}) {
  const cache = Object.create(null);
  let hits = 0;
  let misses = 0;

  async function filterByGenre(movies, genre) {
    if (!Array.isArray(movies)) {
      throw new TypeError(
        "El filtro requiere un arreglo de películas."
      );
    }

    const normalizedGenre =
      normalizeGenre(genre);

    const cacheKey =
      `${createCatalogFingerprint(movies)}::${normalizedGenre}`;

    const startedAt = performance.now();

    if (
      Object.prototype.hasOwnProperty.call(
        cache,
        cacheKey
      )
    ) {
      hits += 1;

      return Object.freeze({
        movies: [...cache[cacheKey]],
        fromCache: true,
        durationMs: Math.round(
          performance.now() - startedAt
        ),
        genre
      });
    }

    misses += 1;
    await wait(delayMs);

    const filteredMovies =
      normalizedGenre === "all"
        ? [...movies]
        : movies.filter((movie) =>
            (movie.genres || []).some(
              (movieGenre) =>
                normalizeGenre(movieGenre) ===
                normalizedGenre
            )
          );

    cache[cacheKey] = Object.freeze(
      [...filteredMovies]
    );

    return Object.freeze({
      movies: filteredMovies,
      fromCache: false,
      durationMs: Math.round(
        performance.now() - startedAt
      ),
      genre
    });
  }

  function clear() {
    for (const key of Object.keys(cache)) {
      delete cache[key];
    }
  }

  function stats() {
    return Object.freeze({
      hits,
      misses,
      entries: Object.keys(cache).length
    });
  }

  return Object.freeze({
    filterByGenre,
    clear,
    stats
  });
}
