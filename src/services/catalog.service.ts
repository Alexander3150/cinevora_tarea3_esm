import type { Movie } from "../models/movie.model.js";
import type { CatalogEntityPatch, EntityCreateInput } from "../repositories/repository.types.js";
import { DataCatalogManager } from "../repositories/data-catalog-manager.js";

export class CatalogService {
  readonly #movies = new DataCatalogManager<Movie>();

  load(movies: readonly Movie[]): readonly Movie[] {
    this.#movies.replaceAll(movies);
    return this.#movies.getAll();
  }

  create(input: EntityCreateInput<Movie>): Movie {
    const id = input.id ?? `movie-${Date.now()}`;
    return this.#movies.add({ ...input, id });
  }

  update(id: Movie["id"], changes: CatalogEntityPatch<Movie>): Movie | undefined {
    return this.#movies.update(id, changes);
  }

  getAll(): readonly Movie[] {
    return this.#movies.getAll();
  }

  stats(): { readonly total: number } {
    return { total: this.#movies.count() };
  }
}
