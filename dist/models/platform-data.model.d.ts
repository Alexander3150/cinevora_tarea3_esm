import type { Movie } from "./movie.model.js";
import type { Promotion } from "./promotion.model.js";
import type { Review } from "./review.model.js";
export interface PlatformData {
    readonly catalog: readonly Movie[];
    readonly reviews: readonly Review[];
    readonly promotion: Promotion | null;
}
