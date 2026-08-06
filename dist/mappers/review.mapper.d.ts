import type { ReviewResponseDto } from "../dtos/review-response.dto.js";
import type { Review } from "../models/review.model.js";
export declare function mapReviewDtoToReview(dto: Partial<ReviewResponseDto>): Review;
