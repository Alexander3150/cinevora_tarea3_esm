import { TMDB_CONFIG } from "../config/legacy-config.js";
import type { TmdbGenreResponseDto, TmdbPopularResponseDto } from "../dtos/catalog-response.dto.js";
import { createGenreMap, mapTmdbMovieDtoToMovie } from "../mappers/movie.mapper.js";
import type { Movie } from "../models/movie.model.js";
import { isNumber, isRecord } from "../utils/type-guards.js";

export type CatalogLoader = () => Promise<Movie[]>;

async function getJson(url: URL, init: RequestInit = {}): Promise<unknown> {
  const response = await fetch(url, init);

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  return response.json() as Promise<unknown>;
}

function isTmdbPopularResponseDto(value: unknown): value is TmdbPopularResponseDto {
  return isRecord(value) && Array.isArray(value.results);
}

function isTmdbGenreResponseDto(value: unknown): value is TmdbGenreResponseDto {
  return isRecord(value) && Array.isArray(value.genres);
}

function createAuthorizedHeaders(readAccessToken: string): HeadersInit {
  return {
    Authorization: `Bearer ${readAccessToken.replace(/^Bearer\s+/i, "").trim()}`,
    Accept: "application/json"
  };
}

async function getTmdbPopularDto(url: URL, init: RequestInit): Promise<TmdbPopularResponseDto> {
  const data = await getJson(url, init);

  if (!isTmdbPopularResponseDto(data)) {
    throw new Error("Respuesta invalida de TMDB popular.");
  }

  const hasValidIds = data.results.every((movie) => isNumber(movie.id));
  if (!hasValidIds) {
    throw new Error("TMDB popular contiene peliculas sin identificador valido.");
  }

  return data;
}

async function getTmdbGenreDto(url: URL, init: RequestInit): Promise<TmdbGenreResponseDto> {
  const data = await getJson(url, init);

  if (!isTmdbGenreResponseDto(data)) {
    throw new Error("Respuesta invalida de generos TMDB.");
  }

  return data;
}

export interface FetchPopularMoviesOptions {
  readonly locale: string;
  readonly readAccessToken?: string;
  readonly signal?: AbortSignal;
  readonly fallbackText?: (key: string) => string;
}

export async function fetchPopularMoviesFromTmdb({
  locale,
  readAccessToken = TMDB_CONFIG.defaultReadAccessToken,
  signal,
  fallbackText = (key: string) => key
}: FetchPopularMoviesOptions): Promise<Movie[]> {
  if (!TMDB_CONFIG.enabled) {
    throw new Error("La integracion de TMDB esta desactivada.");
  }

  const popularUrl = new URL(TMDB_CONFIG.popularBaseUrl);
  popularUrl.searchParams.set("language", locale);
  popularUrl.searchParams.set("page", "1");

  const genreUrl = new URL(TMDB_CONFIG.genreBaseUrl);
  genreUrl.searchParams.set("language", locale);

  const requestInit: RequestInit = {
    headers: createAuthorizedHeaders(readAccessToken),
    signal
  };

  const [popularData, genreData] = await Promise.all([
    getTmdbPopularDto(popularUrl, requestInit),
    getTmdbGenreDto(genreUrl, requestInit)
  ]);

  const genreMap = createGenreMap(genreData.genres);

  return popularData.results.map((movie, index) =>
    mapTmdbMovieDtoToMovie(movie, genreMap, fallbackText, index)
  );
}
