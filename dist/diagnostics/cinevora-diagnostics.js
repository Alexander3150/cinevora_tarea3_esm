const VALID_SERVICES = new Set([
    "catalog",
    "reviews",
    "promotions"
]);
const forcedFailures = new Set();
export const failureController = Object.freeze({
    force(serviceName) {
        if (!VALID_SERVICES.has(serviceName)) {
            throw new TypeError(`Servicio inválido: ${serviceName}. Usa catalog, reviews o promotions.`);
        }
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
        return Object.freeze({
            forcedFailures: [...forcedFailures]
        });
    }
});
export function exposeDiagnostics({ reloadServices, filterGenre, cacheStats, clearTranslationCache }) {
    const api = Object.freeze({
        forceFailure(serviceName) {
            failureController.force(serviceName);
            console.warn(`[CinéVoraDemo] Se forzó el fallo de "${serviceName}". ` +
                "Ejecuta await CineVoraDemo.reloadServices() para demostrarlo.");
            return failureController.snapshot();
        },
        clearFailures(serviceName) {
            failureController.clear(serviceName);
            console.info(serviceName
                ? `[CinéVoraDemo] Se eliminó el fallo forzado de "${serviceName}".`
                : "[CinéVoraDemo] Se eliminaron todos los fallos forzados.");
            return failureController.snapshot();
        },
        reloadServices,
        filterGenre,
        cacheStats,
        clearTranslationCache,
        status() {
            return failureController.snapshot();
        },
        help() {
            const commands = [
                "CineVoraDemo.forceFailure('reviews')",
                "await CineVoraDemo.reloadServices()",
                "CineVoraDemo.clearFailures()",
                "await CineVoraDemo.filterGenre('Acción')",
                "await CineVoraDemo.filterGenre('Acción')",
                "CineVoraDemo.cacheStats()"
            ];
            console.table(commands.map((command) => ({ command })));
            return commands;
        }
    });
    Object.defineProperty(window, "CineVoraDemo", {
        value: api,
        configurable: true,
        enumerable: false,
        writable: false
    });
    return api;
}
//# sourceMappingURL=cinevora-diagnostics.js.map