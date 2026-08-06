import type { PromotionResponseDto } from "../dtos/promotion-response.dto.js";
import type { Promotion } from "../models/promotion.model.js";
import { getSafeString } from "../utils/data-sanitizers.js";

export function mapPromotionDtoToPromotion(dto: Partial<PromotionResponseDto>): Promotion {
  return {
    id: dto.id ?? "promotion-sin-id",
    eyebrow: getSafeString(dto.eyebrow, "Seleccion destacada"),
    title: getSafeString(dto.headline, "Promocion no disponible"),
    copy: getSafeString(dto.copy, "Consulta el catalogo para mas recomendaciones."),
    targetGenre: getSafeString(dto.target_genre, "Todos")
  };
}
