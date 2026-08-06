import type { MovieCardViewModel } from "../models/movie.model.js";

export function formatMovieCardLabel(movie: MovieCardViewModel): string {
  const year = movie.year === null ? "Sin fecha" : String(movie.year);
  const genres = movie.genres.length > 0 ? movie.genres.join(", ") : "Sin genero";
  return `${movie.title} (${year}) - ${genres} - ${movie.rating.toFixed(1)}/10`;
}
