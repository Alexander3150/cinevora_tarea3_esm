import type { PromotionResponseDto } from "../dtos/promotion-response.dto.js";
import type { Promotion } from "../models/promotion.model.js";

export function mapPromotionDtoToPromotion(dto: PromotionResponseDto): Promotion {
  return {
    id: dto.id,
    eyebrow: dto.eyebrow,
    title: dto.title,
    copy: dto.copy,
    targetGenre: dto.targetGenre
  };
}
