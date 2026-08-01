export function mapReviewDtoToReview(dto) {
    return {
        id: dto.id,
        author: dto.author,
        score: dto.score,
        comment: dto.comment
    };
}
//# sourceMappingURL=review.mapper.js.map