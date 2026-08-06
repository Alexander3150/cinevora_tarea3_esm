import type { Movie } from "../models/movie.model.js";
import { DataCatalogManager } from "./data-catalog-manager.js";

const movieCatalog = new DataCatalogManager<Movie>();

// @ts-expect-error El ID es inmutable y no puede formar parte del parche.
movieCatalog.update(1, { id: 2 });

// @ts-expect-error contentType es discriminante inmutable en contenido multimedia.
movieCatalog.update(1, { contentType: "series" });
