import type { Documentary } from "../models/documentary.model.js";
import type { Movie, MovieUpdate } from "../models/movie.model.js";
import type { Series } from "../models/series.model.js";
import { mapDocumentaryDtoToDocumentary } from "../mappers/documentary.mapper.js";
import { mapSeriesDtoToSeries } from "../mappers/series.mapper.js";
import { mapTmdbMovieToMovie, toMovieCardViewModel } from "../mappers/movie.mapper.js";
import { DataCatalogManager } from "../repositories/data-catalog-manager.js";
import { formatMovieCardLabel } from "../ui/movie-renderer.js";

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

const demoMovie: Movie = {
  id: 101,
  contentType: "movie",
  title: "CineVora Demo",
  description: "Pelicula de demostracion saneada.",
  year: 2026,
  genres: ["Accion", "Drama"],
  rating: 8.4,
  posterUrl: null,
  originalLanguage: "ES",
  popularity: 80,
  durationMinutes: 120,
  director: "Equipo CineVora"
};

export function runRepositoryDemo(): RepositoryDemoResult {
  const movieManager = new DataCatalogManager<Movie>();
  const seriesManager = new DataCatalogManager<Series>();
  const documentaryManager = new DataCatalogManager<Documentary>();

  movieManager.add(demoMovie);
  movieManager.addMany([{ ...demoMovie, id: 102, title: "CineVora Demo 2" }]);

  const update: MovieUpdate = { title: "CineVora Demo Actualizada", rating: 9 };
  const updated = movieManager.update(101, update);

  seriesManager.add(mapSeriesDtoToSeries({
    id: "serie-1",
    name: "Archivo CineVora",
    overview: "Serie de prueba",
    first_air_date: "2024-04-12",
    genre_names: ["Drama"],
    number_of_seasons: 2,
    status: "Ended",
    vote_average: 7.8
  }));

  const removedSeries = seriesManager.remove("serie-1");

  documentaryManager.add(mapDocumentaryDtoToDocumentary({
    id: "doc-1",
    title: "La memoria del cine",
    description: "Documental de prueba",
    release_year: 2020,
    topic: "Historia",
    creator: "CineVora",
    runtime_minutes: 95,
    score: 8.1
  }));

  let duplicateRejected = false;
  try {
    movieManager.add(demoMovie);
  } catch {
    duplicateRejected = true;
  }

  const firstMovie = movieManager.findBy("contentType", "movie")[0] ?? demoMovie;
  const card = toMovieCardViewModel(firstMovie);

  return {
    movieCount: movieManager.filter((movie) => movie.rating >= 0).length,
    seriesCount: seriesManager.count(),
    documentaryCount: documentaryManager.count(),
    updatedMovieTitle: updated?.title ?? "No actualizado",
    removedSeries,
    duplicateRejected,
    movieCardLabel: formatMovieCardLabel(card)
  };
}

export function runCorruptPayloadDemo(): CorruptPayloadDemoResult {
  const sanitizedMovie = mapTmdbMovieToMovie(
    {
      id: 9001,
      title: "",
      original_title: "Contrato externo corrupto",
      overview: null,
      release_date: "fecha-invalida",
      vote_average: Number.NaN,
      popularity: -10,
      genre_ids: [28, Number.NaN],
      original_language: null,
      poster_path: null
    },
    new Map([[28, "Accion"]]),
    50
  );

  return {
    sanitizedMovie,
    cardViewModel: toMovieCardViewModel(sanitizedMovie),
    notes: [
      "El DTO se acepto como parcial.",
      "Los campos vacios, null, NaN y fechas invalidas fueron saneados.",
      "La UI consume un ViewModel creado con Pick, no el DTO externo."
    ]
  };
}
