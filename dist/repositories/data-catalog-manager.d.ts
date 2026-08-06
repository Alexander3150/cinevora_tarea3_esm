import type { EntityPatch } from "./repository.types.js";
export declare class DataCatalogManager<T extends {
    id: string | number;
}> {
    #private;
    constructor(initialItems?: readonly T[]);
    add(entity: T): T;
    addMany(entities: readonly T[]): readonly T[];
    replaceAll(entities: readonly T[]): void;
    getById(id: T["id"]): T | undefined;
    getAll(): readonly T[];
    filter(predicate: (entity: T) => boolean): readonly T[];
    findBy<K extends keyof T>(field: K, value: T[K]): readonly T[];
    update(id: T["id"], changes: EntityPatch<T>): T | undefined;
    remove(id: T["id"]): boolean;
    has(id: T["id"]): boolean;
    count(): number;
    clear(): void;
    private assertUniqueIdentity;
    private assertUniqueIdentities;
}
