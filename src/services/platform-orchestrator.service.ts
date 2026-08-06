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

const forcedFailures = new Set<ServiceName>();

export const failureController = Object.freeze({
  force(serviceName: ServiceName): void {
    forcedFailures.add(serviceName);
  },
  clear(serviceName?: ServiceName): void {
    if (serviceName) {
      forcedFailures.delete(serviceName);
      return;
    }

    forcedFailures.clear();
  },
  shouldFail(serviceName: ServiceName): boolean {
    return forcedFailures.has(serviceName);
  },
  snapshot(): { readonly forcedFailures: readonly ServiceName[] } {
    return Object.freeze({ forcedFailures: [...forcedFailures] });
  }
});

function wait(milliseconds: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, milliseconds));
}

async function timed<T>(serviceName: ServiceName, task: () => Promise<T>): Promise<{
  readonly serviceName: ServiceName;
  readonly data: T;
  readonly durationMs: number;
}> {
  const startedAt = performance.now();
  await wait(serviceName === "catalog" ? 180 : 280);

  if (failureController.shouldFail(serviceName)) {
    throw Object.assign(new Error(`[${serviceName}] Fallo controlado de demostración.`), {
      durationMs: Math.round(performance.now() - startedAt)
    });
  }

  const data = await task();
  return Object.freeze({
    serviceName,
    data,
    durationMs: Math.round(performance.now() - startedAt)
  });
}

export function createPlatformServices(options: {
  readonly catalogLoader: () => Promise<readonly Movie[]>;
  readonly reviewsFactory: () => readonly Review[];
  readonly promotionFactory: () => Promotion;
}): PlatformServices {
  return Object.freeze({
    catalog: options.catalogLoader,
    reviews: async () => options.reviewsFactory(),
    promotions: async () => options.promotionFactory()
  });
}

export async function orchestratePlatformServices(services: PlatformServices): Promise<PlatformData> {
  const [catalogResult, reviewsResult, promotionsResult] = await Promise.allSettled([
    timed("catalog", services.catalog),
    timed("reviews", services.reviews),
    timed("promotions", services.promotions)
  ]);

  const statuses = {
    catalog: statusFromSettled(catalogResult),
    reviews: statusFromSettled(reviewsResult),
    promotions: statusFromSettled(promotionsResult)
  } satisfies Record<ServiceName, ServiceStatus>;

  if (!catalogResult || catalogResult.status === "rejected") {
    throw catalogResult?.reason instanceof Error
      ? catalogResult.reason
      : new Error("No fue posible cargar el catálogo principal.");
  }

  const fulfilled = Object.values(statuses).filter((status) => status.status === "fulfilled").length;
  const rejected = 3 - fulfilled;

  return Object.freeze({
    catalog: catalogResult.value.data,
    reviews: reviewsResult?.status === "fulfilled" ? reviewsResult.value.data : [],
    promotion: promotionsResult?.status === "fulfilled" ? promotionsResult.value.data : null,
    statuses: Object.freeze(statuses),
    summary: Object.freeze({ fulfilled, rejected, total: 3 })
  });
}

function statusFromSettled<T>(
  result: PromiseSettledResult<{ readonly durationMs: number; readonly data: T }>
): ServiceStatus {
  if (result.status === "fulfilled") {
    return Object.freeze({
      status: "fulfilled",
      durationMs: result.value.durationMs,
      message: null
    });
  }

  const durationMs =
    typeof result.reason === "object" &&
    result.reason !== null &&
    "durationMs" in result.reason &&
    typeof result.reason.durationMs === "number"
      ? result.reason.durationMs
      : 0;

  return Object.freeze({
    status: "rejected",
    durationMs,
    message: result.reason instanceof Error ? result.reason.message : "Error de servicio no identificado."
  });
}
