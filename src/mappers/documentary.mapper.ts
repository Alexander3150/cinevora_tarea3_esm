import type { PartialDocumentaryDto } from "../dtos/documentary.dto.js";
import type { Documentary } from "../models/documentary.model.js";
import { getSafeNullableString, getSafeNullableYear, getSafeNonNegativeNumber, getSafeString } from "../utils/data-sanitizers.js";

export function mapDocumentaryDtoToDocumentary(dto: PartialDocumentaryDto): Documentary {
  return {
    id: dto.id ?? "documentary-sin-id",
    contentType: "documentary",
    title: getSafeString(dto.title, "Documental no disponible"),
    description: getSafeString(dto.description, "Sin descripcion disponible."),
    year: getSafeNullableYear(dto.release_year),
    topic: getSafeString(dto.topic, "Tema general"),
    creator: getSafeString(dto.creator, "Creador no disponible"),
    durationMinutes: dto.runtime_minutes === null || dto.runtime_minutes === undefined
      ? null
      : Math.max(0, Math.trunc(getSafeNonNegativeNumber(dto.runtime_minutes, 0))),
    posterUrl: getSafeNullableString(dto.poster_url),
    rating: Number(getSafeNonNegativeNumber(dto.score, 0).toFixed(1))
  };
}
