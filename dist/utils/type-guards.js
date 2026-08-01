export function isRecord(value) {
    return typeof value === "object" && value !== null;
}
export function getErrorMessage(error) {
    return error instanceof Error ? error.message : "Error desconocido";
}
export function isAbortError(error) {
    return error instanceof DOMException && error.name === "AbortError";
}
export function isNumber(value) {
    return typeof value === "number" && Number.isFinite(value);
}
export function isString(value) {
    return typeof value === "string";
}
//# sourceMappingURL=type-guards.js.map