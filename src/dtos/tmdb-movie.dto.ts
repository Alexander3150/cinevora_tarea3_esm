export interface TmdbMovieDto {
  readonly id: number;
  readonly title?: string;
  readonly original_title?: string;
  readonly overview?: string;
  readonly poster_path?: string | null;
  readonly release_date?: string;
  readonly vote_average?: number;
  readonly popularity?: number;
  readonly genre_ids?: readonly number[];
  readonly original_language?: string;
}

export interface TmdbGenreDto {
  readonly id: number;
  readonly name: string;
}

export interface TmdbMovieDetailsDto {
  readonly id: number;
  readonly title?: string;
  readonly overview?: string;
  readonly runtime?: number | null;
  readonly genres?: readonly TmdbGenreDto[];
  readonly spoken_languages?: readonly {
    readonly name?: string;
    readonly english_name?: string;
  }[];
  readonly credits?: {
    readonly crew?: readonly {
      readonly name?: string;
      readonly job?: string;
    }[];
  };
}

