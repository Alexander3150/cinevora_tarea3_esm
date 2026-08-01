import type { TmdbGenreDto, TmdbMovieDto } from "../dtos/tmdb-movie.dto.js";
import type { Movie } from "../models/movie.model.js";
import { TMDB_CONFIG } from "../config/legacy-config.js";

export function mapTmdbMovieDtoToMovie(
  movie: TmdbMovieDto,
  genreMap: ReadonlyMap<number, string>,
  fallbackText: (key: string) => string,
  index: number
): Movie {
  const title = movie.title || movie.original_title || "Sin titulo";
  const year = Number(movie.release_date?.slice(0, 4)) || 0;
  const genres = (movie.genre_ids || [])
    .map((genreId) => genreMap.get(genreId))
    .filter((genre): genre is string => Boolean(genre));

  return {
    id: movie.id,
    tmdbId: movie.id,
    source: "tmdb",
    title,
    year,
    genres,
    rating: Number(movie.vote_average?.toFixed(1)) || 0,
    duration: fallbackText("loadingDetails"),
    director: fallbackText("loadingDetails"),
    language: movie.original_language?.toUpperCase() || "N/D",
    poster: movie.poster_path ? `${TMDB_CONFIG.imageBaseUrl}${movie.poster_path}` : "",
    synopsis: movie.overview || fallbackText("noSynopsis"),
    popularity: Number(movie.popularity) || 100 - index,
    detailsLoaded: false,
    detailsLocale: null
  };
}

export function createGenreMap(genres: readonly TmdbGenreDto[]): ReadonlyMap<number, string> {
  return new Map(genres.map((genre) => [genre.id, genre.name]));
}

