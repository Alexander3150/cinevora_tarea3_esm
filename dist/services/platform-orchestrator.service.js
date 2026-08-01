import { failureController } from "../diagnostics/cinevora-diagnostics.js";
import { mapPromotionDtoToPromotion } from "../mappers/promotion.mapper.js";
import { mapReviewDtoToReview } from "../mappers/review.mapper.js";
const DEFAULT_DELAYS = Object.freeze({
    catalog: [180, 420],
    reviews: [350, 850],
    promotions: [280, 720]
});
function wait(milliseconds) {
    return new Promise((resolve) => {
        window.setTimeout(resolve, milliseconds);
    });
}
function randomBetween([minimum, maximum], random) {
    return Math.round(minimum + random() * (maximum - minimum));
}
class SimulatedServiceError extends Error {
    serviceName;
    constructor(serviceName, reason) {
        super(`[${serviceName}] ${reason}`);
        this.name = "SimulatedServiceError";
        this.serviceName = serviceName;
    }
}
async function executeSimulatedEndpoint({ serviceName, dataFactory, mapper, delayRange, failureRate, random }) {
    await wait(randomBetween(delayRange, random));
    const forcedFailure = failureController.shouldFail(serviceName);
    const randomFailure = random() < failureRate;
    if (forcedFailure || randomFailure) {
        throw new SimulatedServiceError(serviceName, forcedFailure
            ? "Fallo controlado desde las herramientas de desarrollo."
            : "Fallo aleatorio de infraestructura simulado.");
    }
    return mapper(dataFactory());
}
export function createPlatformServices({ catalogLoader, random = Math.random, reviewsFailureRate = 0.22, promotionsFailureRate = 0.28, reviewsFactory, promotionFactory }) {
    return Object.freeze({
        async catalog() {
            await wait(randomBetween(DEFAULT_DELAYS.catalog, random));
            if (failureController.shouldFail("catalog")) {
                throw new SimulatedServiceError("catalog", "Fallo controlado del catálogo.");
            }
            return catalogLoader();
        },
        reviews() {
            return executeSimulatedEndpoint({
                serviceName: "reviews",
                delayRange: DEFAULT_DELAYS.reviews,
                failureRate: reviewsFailureRate,
                random,
                dataFactory: reviewsFactory ??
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
        promotions() {
            return executeSimulatedEndpoint({
                serviceName: "promotions",
                delayRange: DEFAULT_DELAYS.promotions,
                failureRate: promotionsFailureRate,
                random,
                dataFactory: promotionFactory ??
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
async function createTimedTask(serviceName, serviceFunction) {
    const startedAt = performance.now();
    try {
        const data = await serviceFunction();
        return {
            serviceName,
            data,
            durationMs: Math.round(performance.now() - startedAt)
        };
    }
    catch (error) {
        if (error instanceof Error) {
            Object.assign(error, {
                durationMs: Math.round(performance.now() - startedAt)
            });
        }
        throw error;
    }
}
function getDuration(error) {
    if (typeof error === "object" && error !== null && "durationMs" in error) {
        const duration = error.durationMs;
        return typeof duration === "number" ? duration : 0;
    }
    return 0;
}
function getErrorMessage(error) {
    return error instanceof Error ? error.message : "Error de servicio no identificado.";
}
export async function orchestratePlatformServices(services) {
    const serviceEntries = [
        ["catalog", services.catalog],
        ["reviews", services.reviews],
        ["promotions", services.promotions]
    ];
    const settledResults = await Promise.allSettled([
        createTimedTask("catalog", services.catalog.bind(services)),
        createTimedTask("reviews", services.reviews.bind(services)),
        createTimedTask("promotions", services.promotions.bind(services))
    ]);
    const statuses = {
        catalog: { status: "rejected", durationMs: 0, message: "Pendiente" },
        reviews: { status: "rejected", durationMs: 0, message: "Pendiente" },
        promotions: { status: "rejected", durationMs: 0, message: "Pendiente" }
    };
    const catalogResult = settledResults[0];
    const reviewsResult = settledResults[1];
    const promotionsResult = settledResults[2];
    settledResults.forEach((result, index) => {
        const serviceName = serviceEntries[index]?.[0];
        if (!serviceName)
            return;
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
    const reviews = reviewsResult?.status === "fulfilled" ? reviewsResult.value.data : [];
    const promotion = promotionsResult?.status === "fulfilled"
        ? promotionsResult.value.data
        : null;
    const fulfilled = Object.values(statuses).filter((service) => service.status === "fulfilled").length;
    const rejected = serviceEntries.length - fulfilled;
    return Object.freeze({
        catalog,
        reviews,
        promotion,
        statuses: Object.freeze(statuses),
        summary: Object.freeze({
            fulfilled,
            rejected,
            total: serviceEntries.length
        })
    });
}
//# sourceMappingURL=platform-orchestrator.service.js.map