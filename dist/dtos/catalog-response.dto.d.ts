import type { PartialTmdbMovieDto } from "./tmdb-movie.dto.js";
export interface CatalogResponseDto {
    source?: "tmdb" | "static" | "simulated" | null;
    results?: PartialTmdbMovieDto[] | null;
    received_at?: string | null;
}
