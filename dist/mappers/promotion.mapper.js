import { getSafeString } from "../utils/data-sanitizers.js";
export function mapPromotionDtoToPromotion(dto) {
    return {
        id: dto.id ?? "promotion-sin-id",
        eyebrow: getSafeString(dto.eyebrow, "Seleccion destacada"),
        title: getSafeString(dto.headline, "Promocion no disponible"),
        copy: getSafeString(dto.copy, "Consulta el catalogo para mas recomendaciones."),
        targetGenre: getSafeString(dto.target_genre, "Todos")
    };
}
//# sourceMappingURL=promotion.mapper.js.map