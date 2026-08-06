import type { Movie } from "../models/movie.model.js";
export interface GenreFilterResult {
    readonly movies: readonly Movie[];
    readonly fromCache: boolean;
    readonly durationMs: number;
    readonly genre: string;
}
export interface MovieFilterCache {
    filterByGenre(movies: readonly Movie[], genre: string): Promise<GenreFilterResult>;
    clear(): void;
    stats(): {
        readonly hits: number;
        readonly misses: number;
        readonly entries: number;
    };
}
export declare function createAsyncMovieFilter(delayMs?: number): MovieFilterCache;
