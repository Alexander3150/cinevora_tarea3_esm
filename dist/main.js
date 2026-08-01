import "./config/legacy-config.js";
import "./services/platform-orchestrator.service.js";
import "./services/movie-filter-cache.service.js";
import "./diagnostics/cinevora-diagnostics.js";
import "./ui/resilience-renderer.js";
function loadLegacyDomRuntime() {
    const script = document.createElement("script");
    script.type = "module";
    script.src = "./dist/legacy/app.js?v=localized-services";
    document.head.append(script);
}
loadLegacyDomRuntime();
//# sourceMappingURL=main.js.map