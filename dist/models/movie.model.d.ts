import type { CatalogContent } from "./catalog-content.model.js";
export interface Movie extends CatalogContent {
    readonly contentType: "movie";
    readonly genres: readonly string[];
    readonly rating: number;
    readonly posterUrl: string | null;
    readonly originalLanguage: string;
    readonly popularity: number;
    readonly durationMinutes: number | null;
    readonly director: string | null;
}
export type MovieCardViewModel = Pick<Movie, "id" | "title" | "year" | "genres" | "rating" | "posterUrl">;
export type MovieUpdate = Partial<Omit<Movie, "id" | "contentType">>;
