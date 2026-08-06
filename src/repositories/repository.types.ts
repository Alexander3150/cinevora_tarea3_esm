import type { CatalogContent } from "../models/catalog-content.model.js";
import type { Identifiable } from "../models/identifiable.model.js";

export type EntityIdentity<T extends Identifiable> = Pick<T, "id">;

export type EntityPatch<T extends Identifiable> =
  T extends { readonly contentType: unknown }
    ? Partial<Omit<T, "id" | "contentType">>
    : Partial<Omit<T, "id">>;

export type EntityCreateInput<T extends Identifiable> =
  Omit<T, "id"> &
  Partial<Pick<T, "id">>;

export type CatalogEntityPatch<T extends CatalogContent> =
  Partial<Omit<T, "id" | "contentType">>;
