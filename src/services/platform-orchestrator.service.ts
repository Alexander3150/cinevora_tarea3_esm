import { failureController } from "../diagnostics/cinevora-diagnostics.js";
import type { PromotionResponseDto } from "../dtos/promotion-response.dto.js";
import type { ReviewResponseDto } from "../dtos/review-response.dto.js";
import { mapPromotionDtoToPromotion } from "../mappers/promotion.mapper.js";
import { mapReviewDtoToReview } from "../mappers/review.mapper.js";
import type { Movie } from "../models/movie.model.js";
import type { PlatformData } from "../models/platform-data.model.js";
import type { Promotion } from "../models/promotion.model.js";
import type { Review } from "../models/review.model.js";
import type { ServiceName, ServiceStatus, ServiceStatusMap } from "../models/service-status.model.js";

const DEFAULT_DELAYS = Object.freeze({
  catalog: [180, 420],
  reviews: [350, 850],
  promotions: [280, 720]
} satisfies Record<ServiceName, readonly [number, number]>);

function wait(milliseconds: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, milliseconds);
  });
}

function randomBetween([minimum, maximum]: readonly [number, number], random: () => number): number {
  return Math.round(minimum + random() * (maximum - minimum));
}

class SimulatedServiceError extends Error {
  readonly serviceName: ServiceName;

  constructor(serviceName: ServiceName, reason: string) {
    super(`[${serviceName}] ${reason}`);
    this.name = "SimulatedServiceError";
    this.serviceName = serviceName;
  }
}

interface SimulatedEndpointOptions<TDto, TModel> {
  readonly serviceName: ServiceName;
  readonly dataFactory: () => TDto;
  readonly mapper: (dto: TDto) => TModel;
  readonly delayRange: readonly [number, number];
  readonly failureRate: number;
  readonly random: () => number;
}

async function executeSimulatedEndpoint<TDto, TModel>({
  serviceName,
  dataFactory,
  mapper,
  delayRange,
  failureRate,
  random
}: SimulatedEndpointOptions<TDto, TModel>): Promise<TModel> {
  await wait(randomBetween(delayRange, random));

  const forcedFailure = failureController.shouldFail(serviceName);
  const randomFailure = random() < failureRate;

  if (forcedFailure || randomFailure) {
    throw new SimulatedServiceError(
      serviceName,
      forcedFailure
        ? "Fallo controlado desde las herramientas de desarrollo."
        : "Fallo aleatorio de infraestructura simulado."
    );
  }

  return mapper(dataFactory());
}

export interface PlatformServices {
  catalog(): Promise<Movie[]>;
  reviews(): Promise<Review[]>;
  promotions(): Promise<Promotion>;
}

export interface PlatformServiceOptions {
  readonly catalogLoader: () => Promise<Movie[]>;
  readonly random?: () => number;
  readonly reviewsFailureRate?: number;
  readonly promotionsFailureRate?: number;
  readonly reviewsFactory?: () => readonly ReviewResponseDto[];
  readonly promotionFactory?: () => PromotionResponseDto;
}

export function createPlatformServices({
  catalogLoader,
  random = Math.random,
  reviewsFailureRate = 0.22,
  promotionsFailureRate = 0.28,
  reviewsFactory,
  promotionFactory
}: PlatformServiceOptions): Readonly<PlatformServices> {
  return Object.freeze({
    async catalog(): Promise<Movie[]> {
      await wait(randomBetween(DEFAULT_DELAYS.catalog, random));

      if (failureController.shouldFail("catalog")) {
        throw new SimulatedServiceError("catalog", "Fallo controlado del catálogo.");
      }

      return catalogLoader();
    },

    reviews(): Promise<Review[]> {
      return executeSimulatedEndpoint({
        serviceName: "reviews",
        delayRange: DEFAULT_DELAYS.reviews,
        failureRate: reviewsFailureRate,
        random,
        dataFactory:
          reviewsFactory ??
          (() => [
            {
              id: "review-1",
              author: "Lucía",
              score: 4.8,
              comment: "La selección tiene variedad y el filtrado responde con rapidez."
            },
            {
              id: "review-2",
              author: "Daniel",
              score: 4.5,
              comment: "La navegación es clara y el modo internacional resulta práctico."
            },
            {
              id: "review-3",
              author: "Sofía",
              score: 4.7,
              comment: "El catálogo continúa disponible incluso cuando falla un servicio secundario."
            }
          ]),
        mapper: (dtos) => dtos.map(mapReviewDtoToReview)
      });
    },

    promotions(): Promise<Promotion> {
      return executeSimulatedEndpoint({
        serviceName: "promotions",
        delayRange: DEFAULT_DELAYS.promotions,
        failureRate: promotionsFailureRate,
        random,
        dataFactory:
          promotionFactory ??
          (() => ({
            id: "promo-week",
            eyebrow: "Selección de la semana",
            title: "Maratón de ciencia ficción",
            copy: "Explora historias que desafían el tiempo, el espacio y la percepción.",
            targetGenre: "Ciencia ficción"
          })),
        mapper: mapPromotionDtoToPromotion
      });
    }
  });
}

interface TimedTask<T> {
  readonly serviceName: ServiceName;
  readonly data: T;
  readonly durationMs: number;
}

async function createTimedTask<T>(
  serviceName: ServiceName,
  serviceFunction: () => Promise<T>
): Promise<TimedTask<T>> {
  const startedAt = performance.now();

  try {
    const data = await serviceFunction();
    return {
      serviceName,
      data,
      durationMs: Math.round(performance.now() - startedAt)
    };
  } catch (error: unknown) {
    if (error instanceof Error) {
      Object.assign(error, {
        durationMs: Math.round(performance.now() - startedAt)
      });
    }

    throw error;
  }
}

function getDuration(error: unknown): number {
  if (typeof error === "object" && error !== null && "durationMs" in error) {
    const duration = (error as { readonly durationMs?: unknown }).durationMs;
    return typeof duration === "number" ? duration : 0;
  }

  return 0;
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Error de servicio no identificado.";
}

export async function orchestratePlatformServices(
  services: Readonly<PlatformServices>
): Promise<PlatformData> {
  const serviceEntries = [
    ["catalog", services.catalog],
    ["reviews", services.reviews],
    ["promotions", services.promotions]
  ] as const;

  const settledResults = await Promise.allSettled([
    createTimedTask("catalog", services.catalog.bind(services)),
    createTimedTask("reviews", services.reviews.bind(services)),
    createTimedTask("promotions", services.promotions.bind(services))
  ]);

  const statuses: Record<ServiceName, ServiceStatus> = {
    catalog: { status: "rejected", durationMs: 0, message: "Pendiente" },
    reviews: { status: "rejected", durationMs: 0, message: "Pendiente" },
    promotions: { status: "rejected", durationMs: 0, message: "Pendiente" }
  };

  const catalogResult = settledResults[0];
  const reviewsResult = settledResults[1];
  const promotionsResult = settledResults[2];

  settledResults.forEach((result, index) => {
    const serviceName = serviceEntries[index]?.[0];
    if (!serviceName) return;

    statuses[serviceName] =
      result.status === "fulfilled"
        ? {
            status: "fulfilled",
            durationMs: result.value.durationMs,
            message: null
          }
        : {
            status: "rejected",
            durationMs: getDuration(result.reason),
            message: getErrorMessage(result.reason)
          };
  });

  if (!catalogResult) {
    throw new Error("No fue posible cargar el catálogo principal.");
  }

  if (catalogResult.status === "rejected") {
    throw catalogResult.reason;
  }

  const catalog = catalogResult.value.data;
  const reviews =
    reviewsResult?.status === "fulfilled" ? reviewsResult.value.data : [];
  const promotion =
    promotionsResult?.status === "fulfilled"
      ? promotionsResult.value.data
      : null;

  const fulfilled = Object.values(statuses).filter((service) => service.status === "fulfilled").length;
  const rejected = serviceEntries.length - fulfilled;

  return Object.freeze({
    catalog,
    reviews,
    promotion,
    statuses: Object.freeze(statuses) as ServiceStatusMap,
    summary: Object.freeze({
      fulfilled,
      rejected,
      total: serviceEntries.length
    })
  });
}
