import type { CatalogContent } from "./catalog-content.model.js";
export interface Documentary extends CatalogContent {
    readonly contentType: "documentary";
    readonly topic: string;
    readonly creator: string;
    readonly durationMinutes: number | null;
    readonly posterUrl: string | null;
    readonly rating: number;
}
