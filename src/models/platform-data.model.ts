import type { Movie } from "./movie.model.js";
import type { Promotion } from "./promotion.model.js";
import type { Review } from "./review.model.js";
import type { ServiceStatusMap } from "./service-status.model.js";

export interface PlatformSummary {
  readonly fulfilled: number;
  readonly rejected: number;
  readonly total: number;
}

export interface PlatformData {
  readonly catalog: Movie[];
  readonly reviews: Review[];
  readonly promotion: Promotion | null;
  readonly statuses: ServiceStatusMap;
  readonly summary: PlatformSummary;
}

