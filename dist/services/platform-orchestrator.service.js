const forcedFailures = new Set();
export const failureController = Object.freeze({
    force(serviceName) {
        forcedFailures.add(serviceName);
    },
    clear(serviceName) {
        if (serviceName) {
            forcedFailures.delete(serviceName);
            return;
        }
        forcedFailures.clear();
    },
    shouldFail(serviceName) {
        return forcedFailures.has(serviceName);
    },
    snapshot() {
        return Object.freeze({ forcedFailures: [...forcedFailures] });
    }
});
function wait(milliseconds) {
    return new Promise((resolve) => window.setTimeout(resolve, milliseconds));
}
async function timed(serviceName, task) {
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
export function createPlatformServices(options) {
    return Object.freeze({
        catalog: options.catalogLoader,
        reviews: async () => options.reviewsFactory(),
        promotions: async () => options.promotionFactory()
    });
}
export async function orchestratePlatformServices(services) {
    const [catalogResult, reviewsResult, promotionsResult] = await Promise.allSettled([
        timed("catalog", services.catalog),
        timed("reviews", services.reviews),
        timed("promotions", services.promotions)
    ]);
    const statuses = {
        catalog: statusFromSettled(catalogResult),
        reviews: statusFromSettled(reviewsResult),
        promotions: statusFromSettled(promotionsResult)
    };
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
function statusFromSettled(result) {
    if (result.status === "fulfilled") {
        return Object.freeze({
            status: "fulfilled",
            durationMs: result.value.durationMs,
            message: null
        });
    }
    const durationMs = typeof result.reason === "object" &&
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
//# sourceMappingURL=platform-orchestrator.service.js.map