import type { Movie } from "../models/movie.model.js";
import type { Promotion } from "../models/promotion.model.js";
import type { Review } from "../models/review.model.js";
export type ServiceName = "catalog" | "reviews" | "promotions";
export interface ServiceStatus {
    readonly status: "fulfilled" | "rejected";
    readonly durationMs: number;
    readonly message: string | null;
}
export interface PlatformServices {
    readonly catalog: () => Promise<readonly Movie[]>;
    readonly reviews: () => Promise<readonly Review[]>;
    readonly promotions: () => Promise<Promotion>;
}
export interface PlatformData {
    readonly catalog: readonly Movie[];
    readonly reviews: readonly Review[];
    readonly promotion: Promotion | null;
    readonly statuses: Readonly<Record<ServiceName, ServiceStatus>>;
    readonly summary: {
        readonly fulfilled: number;
        readonly rejected: number;
        readonly total: number;
    };
}
export declare const failureController: Readonly<{
    force(serviceName: ServiceName): void;
    clear(serviceName?: ServiceName): void;
    shouldFail(serviceName: ServiceName): boolean;
    snapshot(): {
        readonly forcedFailures: readonly ServiceName[];
    };
}>;
export declare function createPlatformServices(options: {
    readonly catalogLoader: () => Promise<readonly Movie[]>;
    readonly reviewsFactory: () => readonly Review[];
    readonly promotionFactory: () => Promotion;
}): PlatformServices;
export declare function orchestratePlatformServices(services: PlatformServices): Promise<PlatformData>;
