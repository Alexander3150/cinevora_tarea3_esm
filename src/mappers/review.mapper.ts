import type { ReviewResponseDto } from "../dtos/review-response.dto.js";
import type { Review } from "../models/review.model.js";

export function mapReviewDtoToReview(dto: ReviewResponseDto): Review {
  return {
    id: dto.id,
    author: dto.author,
    score: dto.score,
    comment: dto.comment
  };
}

