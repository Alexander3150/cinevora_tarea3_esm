import type { Identifiable } from "./identifiable.model.js";
export type ContentType = "movie" | "series" | "documentary";
export interface CatalogContent extends Identifiable {
    readonly title: string;
    readonly description: string;
    readonly year: number | null;
    readonly contentType: ContentType;
}
