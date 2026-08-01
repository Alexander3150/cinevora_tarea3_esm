import { failureController } from "./diagnostics.js";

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
  return Math.round(
    minimum + random() * (maximum - minimum)
  );
}

function createServiceError(serviceName, reason) {
  const error = new Error(
    `[${serviceName}] ${reason}`
  );

  error.name = "SimulatedServiceError";
  error.serviceName = serviceName;

  return error;
}

async function executeSimulatedEndpoint({
  serviceName,
  dataFactory,
  delayRange,
  failureRate,
  random
}) {
  await wait(randomBetween(delayRange, random));

  const forcedFailure =
    failureController.shouldFail(serviceName);

  const randomFailure =
    random() < failureRate;

  if (forcedFailure || randomFailure) {
    throw createServiceError(
      serviceName,
      forcedFailure
        ? "Fallo controlado desde las herramientas de desarrollo."
        : "Fallo aleatorio de infraestructura simulado."
    );
  }

  return dataFactory();
}

export function createPlatformServices({
  catalogLoader,
  random = Math.random,
  reviewsFailureRate = 0.22,
  promotionsFailureRate = 0.28,
  reviewsFactory,
  promotionFactory
}) {
  if (typeof catalogLoader !== "function") {
    throw new TypeError(
      "catalogLoader debe ser una función asíncrona."
    );
  }

  return Object.freeze({
    async catalog() {
      await wait(
        randomBetween(DEFAULT_DELAYS.catalog, random)
      );

      if (failureController.shouldFail("catalog")) {
        throw createServiceError(
          "catalog",
          "Fallo controlado del catálogo."
        );
      }

      return catalogLoader();
    },

    reviews() {
      return executeSimulatedEndpoint({
        serviceName: "reviews",
        delayRange: DEFAULT_DELAYS.reviews,
        failureRate: reviewsFailureRate,
        random,
        dataFactory:
          typeof reviewsFactory === "function"
            ? reviewsFactory
            : () => [
                {
                  id: "review-1",
                  author: "Lucía",
                  score: 4.8,
                  comment:
                    "La selección tiene variedad y el filtrado responde con rapidez."
                },
                {
                  id: "review-2",
                  author: "Daniel",
                  score: 4.5,
                  comment:
                    "La navegación es clara y el modo internacional resulta práctico."
                },
                {
                  id: "review-3",
                  author: "Sofía",
                  score: 4.7,
                  comment:
                    "El catálogo continúa disponible incluso cuando falla un servicio secundario."
                }
              ]
      });
    },

    promotions() {
      return executeSimulatedEndpoint({
        serviceName: "promotions",
        delayRange: DEFAULT_DELAYS.promotions,
        failureRate: promotionsFailureRate,
        random,
        dataFactory:
          typeof promotionFactory === "function"
            ? promotionFactory
            : () => ({
                id: "promo-week",
                eyebrow: "Selección de la semana",
                title: "Maratón de ciencia ficción",
                copy:
                  "Explora historias que desafían el tiempo, el espacio y la percepción.",
                targetGenre: "Ciencia ficción"
              })
      });
    }
  });
}

function createTimedTask(serviceName, serviceFunction) {
  const startedAt = performance.now();

  return Promise.resolve()
    .then(serviceFunction)
    .then((data) => ({
      serviceName,
      data,
      durationMs: Math.round(
        performance.now() - startedAt
      )
    }))
    .catch((error) => {
      error.durationMs = Math.round(
        performance.now() - startedAt
      );

      throw error;
    });
}

export async function orchestratePlatformServices(services) {
  const serviceEntries = [
    ["catalog", services.catalog],
    ["reviews", services.reviews],
    ["promotions", services.promotions]
  ];


  const settledResults = await Promise.allSettled(
    serviceEntries.map(([serviceName, serviceFunction]) =>
      createTimedTask(serviceName, serviceFunction)
    )
  );

  const resultByService = new Map();
  const statuses = {};

  settledResults.forEach((result, index) => {
    const [serviceName] = serviceEntries[index];
    resultByService.set(serviceName, result);

    if (result.status === "fulfilled") {
      statuses[serviceName] = Object.freeze({
        status: "fulfilled",
        durationMs: result.value.durationMs,
        message: null
      });

      return;
    }

    statuses[serviceName] = Object.freeze({
      status: "rejected",
      durationMs: result.reason?.durationMs ?? 0,
      message:
        result.reason?.message ??
        "Error de servicio no identificado."
    });
  });

  const catalogResult =
    resultByService.get("catalog");

  if (catalogResult.status === "rejected") {
    throw catalogResult.reason;
  }

  const reviewsResult =
    resultByService.get("reviews");

  const promotionsResult =
    resultByService.get("promotions");

  const fulfilled = Object.values(statuses)
    .filter((service) =>
      service.status === "fulfilled"
    ).length;

  const rejected =
    serviceEntries.length - fulfilled;

  return Object.freeze({
    catalog: catalogResult.value.data,
    reviews:
      reviewsResult.status === "fulfilled"
        ? reviewsResult.value.data
        : [],
    promotion:
      promotionsResult.status === "fulfilled"
        ? promotionsResult.value.data
        : null,
    statuses: Object.freeze(statuses),
    summary: Object.freeze({
      fulfilled,
      rejected,
      total: serviceEntries.length
    })
  });
}
