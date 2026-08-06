import type { CatalogContent } from "./catalog-content.model.js";
export interface Series extends CatalogContent {
    readonly contentType: "series";
    readonly genres: readonly string[];
    readonly seasons: number;
    readonly episodes: number | null;
    readonly status: "returning" | "ended" | "cancelled" | "unknown";
    readonly posterUrl: string | null;
    readonly rating: number;
}
