import { failureController } from "../services/platform-orchestrator.service.js";
export function exposeDiagnostics(api) {
    const diagnostics = Object.freeze({
        forceFailure(serviceName) {
            failureController.force(serviceName);
            console.warn(`[CineVoraDemo] Se forzó el fallo de "${serviceName}".`);
            return failureController.snapshot();
        },
        clearFailures(serviceName) {
            failureController.clear(serviceName);
            return failureController.snapshot();
        },
        reloadServices: api.reloadServices,
        filterGenre: api.filterGenre,
        cacheStats: api.cacheStats,
        repositoryDemo: api.repositoryDemo,
        corruptPayloadDemo: api.corruptPayloadDemo,
        repositoryStats: api.repositoryStats,
        help() {
            const commands = [
                "CineVoraDemo.forceFailure('reviews')",
                "await CineVoraDemo.reloadServices()",
                "await CineVoraDemo.filterGenre('Acción')",
                "await CineVoraDemo.filterGenre('Acción')",
                "CineVoraDemo.cacheStats()",
                "CineVoraDemo.repositoryDemo()",
                "CineVoraDemo.corruptPayloadDemo()",
                "CineVoraDemo.repositoryStats()"
            ];
            console.table(commands.map((command) => ({ command })));
            return commands;
        }
    });
    Object.defineProperty(window, "CineVoraDemo", {
        value: diagnostics,
        configurable: true,
        enumerable: false,
        writable: false
    });
    return diagnostics;
}
//# sourceMappingURL=cinevora-diagnostics.js.map