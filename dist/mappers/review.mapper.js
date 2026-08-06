import { getSafeNonNegativeNumber, getSafeString } from "../utils/data-sanitizers.js";
export function mapReviewDtoToReview(dto) {
    return {
        id: dto.id ?? "review-sin-id",
        author: getSafeString(dto.author_name, "Anonimo"),
        score: getSafeNonNegativeNumber(dto.score, 0),
        comment: getSafeString(dto.body, "Sin comentario disponible.")
    };
}
//# sourceMappingURL=review.mapper.js.map