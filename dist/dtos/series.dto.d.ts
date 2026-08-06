export interface SeriesDto {
    id?: string | number | null;
    name?: string | null;
    overview?: string | null;
    first_air_date?: string | null;
    genre_names?: string[] | null;
    number_of_seasons?: number | null;
    number_of_episodes?: number | null;
    status?: string | null;
    poster_path?: string | null;
    vote_average?: number | null;
}
export type PartialSeriesDto = Partial<SeriesDto>;
