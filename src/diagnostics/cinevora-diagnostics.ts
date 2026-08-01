import type { MovieFilterCacheStats, MovieFilterResult } from "../models/movie-filter-cache.model.js";
import type { PlatformData } from "../models/platform-data.model.js";
import type { ServiceName } from "../models/service-status.model.js";
import type { CineVoraDemoApi } from "../types/global.js";

const VALID_SERVICES: ReadonlySet<ServiceName> = new Set([
  "catalog",
  "reviews",
  "promotions"
]);

const forcedFailures = new Set<ServiceName>();

export const failureController = Object.freeze({
  force(serviceName: ServiceName): void {
    if (!VALID_SERVICES.has(serviceName)) {
      throw new TypeError(
        `Servicio inválido: ${serviceName}. Usa catalog, reviews o promotions.`
      );
    }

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
    return Object.freeze({
      forcedFailures: [...forcedFailures]
    });
  }
});

export interface DiagnosticsDependencies {
  reloadServices(): Promise<PlatformData>;
  filterGenre(genre: string): Promise<MovieFilterResult>;
  cacheStats(): MovieFilterCacheStats;
  clearTranslationCache(locale?: string): { readonly cleared: string };
}

export function exposeDiagnostics({
  reloadServices,
  filterGenre,
  cacheStats,
  clearTranslationCache
}: DiagnosticsDependencies): CineVoraDemoApi {
  const api: CineVoraDemoApi = Object.freeze({
    forceFailure(serviceName: ServiceName) {
      failureController.force(serviceName);

      console.warn(
        `[CinéVoraDemo] Se forzó el fallo de "${serviceName}". ` +
          "Ejecuta await CineVoraDemo.reloadServices() para demostrarlo."
      );

      return failureController.snapshot();
    },

    clearFailures(serviceName?: ServiceName) {
      failureController.clear(serviceName);

      console.info(
        serviceName
          ? `[CinéVoraDemo] Se eliminó el fallo forzado de "${serviceName}".`
          : "[CinéVoraDemo] Se eliminaron todos los fallos forzados."
      );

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
