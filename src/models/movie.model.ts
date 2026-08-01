export interface Movie {
  readonly id: number;
  readonly tmdbId?: number;
  readonly source?: "tmdb" | "static";
  title: string;
  year: number;
  genres: string[];
  rating: number;
  duration: string;
  director: string;
  language: string;
  poster: string;
  synopsis: string;
  popularity: number;
  detailsLoaded?: boolean;
  detailsLocale?: string | null;
}

