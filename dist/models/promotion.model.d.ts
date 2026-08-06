import type { Identifiable } from "./identifiable.model.js";
export interface Promotion extends Identifiable {
    readonly eyebrow: string;
    readonly title: string;
    readonly copy: string;
    readonly targetGenre: string;
}
