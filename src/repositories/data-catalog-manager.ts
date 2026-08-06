import type { EntityIdentity, EntityPatch } from "./repository.types.js";
import { cloneEntity } from "../utils/clone.utils.js";

export class DataCatalogManager<
  T extends { id: string | number }
> {
  readonly #items = new Map<T["id"], T>();

  constructor(initialItems?: readonly T[]) {
    if (initialItems) {
      this.replaceAll(initialItems);
    }
  }

  add(entity: T): T {
    this.assertUniqueIdentity(entity);
    const cloned = cloneEntity(entity);
    this.#items.set(cloned.id, cloned);
    return cloneEntity(cloned);
  }

  addMany(entities: readonly T[]): readonly T[] {
    this.assertUniqueIdentities(entities);
    const clonedEntities = entities.map((entity) => cloneEntity(entity));

    for (const entity of clonedEntities) {
      this.#items.set(entity.id, entity);
    }

    return clonedEntities.map((entity) => cloneEntity(entity));
  }

  replaceAll(entities: readonly T[]): void {
    this.assertUniqueIdentities(entities, { ignoreExisting: true });
    const replacement = new Map<T["id"], T>();

    for (const entity of entities) {
      const cloned = cloneEntity(entity);
      replacement.set(cloned.id, cloned);
    }

    this.#items.clear();

    for (const [id, entity] of replacement) {
      this.#items.set(id, entity);
    }
  }

  getById(id: T["id"]): T | undefined {
    const entity = this.#items.get(id);
    return entity ? cloneEntity(entity) : undefined;
  }

  getAll(): readonly T[] {
    return [...this.#items.values()].map((entity) => cloneEntity(entity));
  }

  filter(predicate: (entity: T) => boolean): readonly T[] {
    return this.getAll().filter(predicate);
  }

  findBy<K extends keyof T>(field: K, value: T[K]): readonly T[] {
    return this.filter((entity) => entity[field] === value);
  }

  update(id: T["id"], changes: EntityPatch<T>): T | undefined {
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

  remove(id: T["id"]): boolean {
    return this.#items.delete(id);
  }

  has(id: T["id"]): boolean {
    return this.#items.has(id);
  }

  count(): number {
    return this.#items.size;
  }

  clear(): void {
    this.#items.clear();
  }

  private assertUniqueIdentity(entity: EntityIdentity<T>): void {
    if (this.#items.has(entity.id)) {
      throw new Error(`No se puede agregar la entidad: el ID "${String(entity.id)}" ya existe.`);
    }
  }

  private assertUniqueIdentities(
    entities: readonly EntityIdentity<T>[],
    options: { readonly ignoreExisting?: boolean } = {}
  ): void {
    const incomingIds = new Set<T["id"]>();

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
