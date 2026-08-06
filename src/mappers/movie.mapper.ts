import type { Movie, MovieCardViewModel } from "../models/movie.model.js";
import type { PartialTmdbMovieDto, TmdbGenreResponseDto, TmdbPopularResponseDto } from "../dtos/tmdb-movie.dto.js";
import { getSafeNullableString, getSafeNullableYear, getSafeNonNegativeNumber, getSafeNumberArray, getSafeString } from "../utils/data-sanitizers.js";
import { isRecord, isUnknownArray, isValidIdentifier } from "../utils/type-guards.js";

const TMDB_IMAGE_BASE_URL = "https://image.tmdb.org/t/p/w500";

export function parseTmdbPopularResponse(payload: unknown): TmdbPopularResponseDto {
  if (!isRecord(payload)) {
    return { results: [] };
  }

  const rawResults = isUnknownArray(payload.results) ? payload.results : [];
  const results = rawResults.filter(isRecord).filter((item) => isValidIdentifier(item.id));
  return { results: results.map((item) => ({ ...item, id: Number(item.id) })) };
}

export function parseTmdbGenreResponse(payload: unknown): TmdbGenreResponseDto {
  if (!isRecord(payload)) {
    return { genres: [] };
  }

  const rawGenres = isUnknownArray(payload.genres) ? payload.genres : [];
  return {
    genres: rawGenres
      .filter(isRecord)
      .map((genre) => ({
        id: typeof genre.id === "number" && Number.isFinite(genre.id) ? genre.id : null,
        name: getSafeNullableString(genre.name)
      }))
  };
}

export function createGenreMap(response: TmdbGenreResponseDto): ReadonlyMap<number, string> {
  const map = new Map<number, string>();

  for (const genre of response.genres ?? []) {
    if (typeof genre.id === "number" && genre.name) {
      map.set(genre.id, genre.name);
    }
  }

  return map;
}

export function mapTmdbMovieToMovie(
  dto: PartialTmdbMovieDto,
  genreMap: ReadonlyMap<number, string>,
  fallbackPopularity: number
): Movie {
  const genreIds = getSafeNumberArray(dto.genre_ids);
  const title = getSafeString(dto.title, getSafeString(dto.original_title, "Titulo no disponible"));

  return {
    id: dto.id ?? `tmdb-${fallbackPopularity}`,
    contentType: "movie",
    title,
    description: getSafeString(dto.overview, "Sin sinopsis disponible."),
    year: getSafeNullableYear(dto.release_date),
    genres: genreIds.map((genreId) => genreMap.get(genreId)).filter((genre): genre is string => Boolean(genre)),
    rating: Number(getSafeNonNegativeNumber(dto.vote_average, 0).toFixed(1)),
    posterUrl: dto.poster_path ? `${TMDB_IMAGE_BASE_URL}${dto.poster_path}` : null,
    originalLanguage: getSafeString(dto.original_language, "N/D").toUpperCase(),
    popularity: getSafeNonNegativeNumber(dto.popularity, fallbackPopularity),
    durationMinutes: null,
    director: null
  };
}

export function toMovieCardViewModel(movie: Movie): MovieCardViewModel {
  return {
    id: movie.id,
    title: movie.title,
    year: movie.year,
    genres: movie.genres,
    rating: movie.rating,
    posterUrl: movie.posterUrl
  };
}
