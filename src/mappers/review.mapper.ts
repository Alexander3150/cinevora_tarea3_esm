import type { ReviewResponseDto } from "../dtos/review-response.dto.js";
import type { Review } from "../models/review.model.js";
import { getSafeNonNegativeNumber, getSafeString } from "../utils/data-sanitizers.js";

export function mapReviewDtoToReview(dto: Partial<ReviewResponseDto>): Review {
  return {
    id: dto.id ?? "review-sin-id",
    author: getSafeString(dto.author_name, "Anonimo"),
    score: getSafeNonNegativeNumber(dto.score, 0),
    comment: getSafeString(dto.body, "Sin comentario disponible.")
  };
}
