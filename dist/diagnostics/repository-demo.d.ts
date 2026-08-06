import type { Movie } from "../models/movie.model.js";
import { toMovieCardViewModel } from "../mappers/movie.mapper.js";
export interface RepositoryDemoResult {
    readonly movieCount: number;
    readonly seriesCount: number;
    readonly documentaryCount: number;
    readonly updatedMovieTitle: string;
    readonly removedSeries: boolean;
    readonly duplicateRejected: boolean;
    readonly movieCardLabel: string;
}
export interface CorruptPayloadDemoResult {
    readonly sanitizedMovie: Movie;
    readonly cardViewModel: ReturnType<typeof toMovieCardViewModel>;
    readonly notes: readonly string[];
}
export declare function runRepositoryDemo(): RepositoryDemoResult;
export declare function runCorruptPayloadDemo(): CorruptPayloadDemoResult;
