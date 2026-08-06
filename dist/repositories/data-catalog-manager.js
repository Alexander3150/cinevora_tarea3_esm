import { cloneEntity } from "../utils/clone.utils.js";
export class DataCatalogManager {
    #items = new Map();
    constructor(initialItems) {
        if (initialItems) {
            this.replaceAll(initialItems);
        }
    }
    add(entity) {
        this.assertUniqueIdentity(entity);
        const cloned = cloneEntity(entity);
        this.#items.set(cloned.id, cloned);
        return cloneEntity(cloned);
    }
    addMany(entities) {
        this.assertUniqueIdentities(entities);
        const clonedEntities = entities.map((entity) => cloneEntity(entity));
        for (const entity of clonedEntities) {
            this.#items.set(entity.id, entity);
        }
        return clonedEntities.map((entity) => cloneEntity(entity));
    }
    replaceAll(entities) {
        this.assertUniqueIdentities(entities, { ignoreExisting: true });
        const replacement = new Map();
        for (const entity of entities) {
            const cloned = cloneEntity(entity);
            replacement.set(cloned.id, cloned);
        }
        this.#items.clear();
        for (const [id, entity] of replacement) {
            this.#items.set(id, entity);
        }
    }
    getById(id) {
        const entity = this.#items.get(id);
        return entity ? cloneEntity(entity) : undefined;
    }
    getAll() {
        return [...this.#items.values()].map((entity) => cloneEntity(entity));
    }
    filter(predicate) {
        return this.getAll().filter(predicate);
    }
    findBy(field, value) {
        return this.filter((entity) => entity[field] === value);
    }
    update(id, changes) {
        const current = this.#items.get(id);
        if (!current) {
            return undefined;
        }
        const next = cloneEntity({
            ...current,
            ...changes,
            id: current.id
        });
        this.#items.set(id, next);
        return cloneEntity(next);
    }
    remove(id) {
        return this.#items.delete(id);
    }
    has(id) {
        return this.#items.has(id);
    }
    count() {
        return this.#items.size;
    }
    clear() {
        this.#items.clear();
    }
    assertUniqueIdentity(entity) {
        if (this.#items.has(entity.id)) {
            throw new Error(`No se puede agregar la entidad: el ID "${String(entity.id)}" ya existe.`);
        }
    }
    assertUniqueIdentities(entities, options = {}) {
        const incomingIds = new Set();
        for (const entity of entities) {
            if (incomingIds.has(entity.id)) {
                throw new Error(`No se puede cargar el catalogo: el ID "${String(entity.id)}" esta duplicado.`);
            }
            if (!options.ignoreExisting && this.#items.has(entity.id)) {
                throw new Error(`No se puede cargar el catalogo: el ID "${String(entity.id)}" ya existe.`);
            }
            incomingIds.add(entity.id);
        }
    }
}
//# sourceMappingURL=data-catalog-manager.js.map