export function formatMovieCardLabel(movie) {
    const year = movie.year === null ? "Sin fecha" : String(movie.year);
    const genres = movie.genres.length > 0 ? movie.genres.join(", ") : "Sin genero";
    return `${movie.title} (${year}) - ${genres} - ${movie.rating.toFixed(1)}/10`;
}
//# sourceMappingURL=movie-renderer.js.map