import type { Movie } from "../models/movie.model.js";
import type { CatalogEntityPatch, EntityCreateInput } from "../repositories/repository.types.js";
export declare class CatalogService {
    #private;
    load(movies: readonly Movie[]): readonly Movie[];
    create(input: EntityCreateInput<Movie>): Movie;
    update(id: Movie["id"], changes: CatalogEntityPatch<Movie>): Movie | undefined;
    getAll(): readonly Movie[];
    stats(): {
        readonly total: number;
    };
}
