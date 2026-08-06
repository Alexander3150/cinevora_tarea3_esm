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
export declare function exposeDiagnostics(api: Omit<CineVoraDiagnostics, "forceFailure" | "clearFailures" | "help">): CineVoraDiagnostics;
