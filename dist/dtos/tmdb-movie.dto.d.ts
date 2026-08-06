export interface TmdbMovieDto {
    id: number;
    title?: string | null;
    original_title?: string | null;
    overview?: string | null;
    poster_path?: string | null;
    release_date?: string | null;
    vote_average?: number | null;
    popularity?: number | null;
    genre_ids?: number[] | null;
    original_language?: string | null;
}
export type PartialTmdbMovieDto = Partial<TmdbMovieDto>;
export interface TmdbPopularResponseDto {
    page?: number;
    results?: PartialTmdbMovieDto[];
    total_pages?: number;
    total_results?: number;
}
export interface TmdbGenreDto {
    id?: number | null;
    name?: string | null;
}
export interface TmdbGenreResponseDto {
    genres?: Partial<TmdbGenreDto>[];
}
