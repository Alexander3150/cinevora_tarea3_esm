import type { TmdbGenreDto, TmdbMovieDto } from "./tmdb-movie.dto.js";

export interface TmdbPopularResponseDto {
  readonly page: number;
  readonly results: readonly TmdbMovieDto[];
  readonly total_pages: number;
  readonly total_results: number;
}

export interface TmdbGenreResponseDto {
  readonly genres: readonly TmdbGenreDto[];
}

export interface CatalogResponseDto {
  readonly movies: readonly TmdbMovieDto[];
  readonly genres: readonly TmdbGenreDto[];
}

