import type { Identifiable } from "./identifiable.model.js";
export interface Review extends Identifiable {
    readonly author: string;
    readonly score: number;
    readonly comment: string;
}
