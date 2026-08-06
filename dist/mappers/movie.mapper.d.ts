import type { Movie, MovieCardViewModel } from "../models/movie.model.js";
import type { PartialTmdbMovieDto, TmdbGenreResponseDto, TmdbPopularResponseDto } from "../dtos/tmdb-movie.dto.js";
export declare function parseTmdbPopularResponse(payload: unknown): TmdbPopularResponseDto;
export declare function parseTmdbGenreResponse(payload: unknown): TmdbGenreResponseDto;
export declare function createGenreMap(response: TmdbGenreResponseDto): ReadonlyMap<number, string>;
export declare function mapTmdbMovieToMovie(dto: PartialTmdbMovieDto, genreMap: ReadonlyMap<number, string>, fallbackPopularity: number): Movie;
export declare function toMovieCardViewModel(movie: Movie): MovieCardViewModel;
