import type { CorruptPayloadDemoResult, RepositoryDemoResult } from "./repository-demo.js";
import { failureController, type ServiceName } from "../services/platform-orchestrator.service.js";

export interface CineVoraDiagnostics {
  forceFailure(serviceName: ServiceName): ReturnType<typeof failureController.snapshot>;
  clearFailures(serviceName?: ServiceName): ReturnType<typeof failureController.snapshot>;
  reloadServices(): Promise<unknown>;
  filterGenre(genre: string): Promise<unknown>;
  cacheStats(): object;
  repositoryDemo(): RepositoryDemoResult;
  corruptPayloadDemo(): CorruptPayloadDemoResult;
  repositoryStats(): object;
  help(): readonly string[];
}

export function exposeDiagnostics(api: Omit<CineVoraDiagnostics, "forceFailure" | "clearFailures" | "help">): CineVoraDiagnostics {
  const diagnostics: CineVoraDiagnostics = Object.freeze({
    forceFailure(serviceName: ServiceName) {
      failureController.force(serviceName);
      console.warn(`[CineVoraDemo] Se forzó el fallo de "${serviceName}".`);
      return failureController.snapshot();
    },
    clearFailures(serviceName?: ServiceName) {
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
