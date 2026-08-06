import { DataCatalogManager } from "../repositories/data-catalog-manager.js";
export class CatalogService {
    #movies = new DataCatalogManager();
    load(movies) {
        this.#movies.replaceAll(movies);
        return this.#movies.getAll();
    }
    create(input) {
        const id = input.id ?? `movie-${Date.now()}`;
        return this.#movies.add({ ...input, id });
    }
    update(id, changes) {
        return this.#movies.update(id, changes);
    }
    getAll() {
        return this.#movies.getAll();
    }
    stats() {
        return { total: this.#movies.count() };
    }
}
//# sourceMappingURL=catalog.service.js.map