import type { PartialSeriesDto } from "../dtos/series.dto.js";
import type { Series } from "../models/series.model.js";
import { getSafeNullableString, getSafeNullableYear, getSafeNonNegativeNumber, getSafeString, getSafeStringArray } from "../utils/data-sanitizers.js";

function mapStatus(value: unknown): Series["status"] {
  const normalized = getSafeString(value, "unknown").toLowerCase();

  if (normalized.includes("return")) return "returning";
  if (normalized.includes("end")) return "ended";
  if (normalized.includes("cancel")) return "cancelled";
  return "unknown";
}

export function mapSeriesDtoToSeries(dto: PartialSeriesDto): Series {
  return {
    id: dto.id ?? "series-sin-id",
    contentType: "series",
    title: getSafeString(dto.name, "Serie no disponible"),
    description: getSafeString(dto.overview, "Sin descripcion disponible."),
    year: getSafeNullableYear(dto.first_air_date),
    genres: getSafeStringArray(dto.genre_names),
    seasons: Math.max(0, Math.trunc(getSafeNonNegativeNumber(dto.number_of_seasons, 0))),
    episodes: dto.number_of_episodes === null || dto.number_of_episodes === undefined
      ? null
      : Math.max(0, Math.trunc(getSafeNonNegativeNumber(dto.number_of_episodes, 0))),
    status: mapStatus(dto.status),
    posterUrl: getSafeNullableString(dto.poster_path),
    rating: Number(getSafeNonNegativeNumber(dto.vote_average, 0).toFixed(1))
  };
}
