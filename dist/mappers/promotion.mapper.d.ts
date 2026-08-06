import type { PromotionResponseDto } from "../dtos/promotion-response.dto.js";
import type { Promotion } from "../models/promotion.model.js";
export declare function mapPromotionDtoToPromotion(dto: Partial<PromotionResponseDto>): Promotion;
