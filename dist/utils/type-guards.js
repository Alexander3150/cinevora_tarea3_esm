export function isRecord(value) {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}
export function isString(value) {
    return typeof value === "string";
}
export function isFiniteNumber(value) {
    return typeof value === "number" && Number.isFinite(value);
}
export function isValidIdentifier(value) {
    return (isString(value) && value.trim().length > 0) || isFiniteNumber(value);
}
export function isUnknownArray(value) {
    return Array.isArray(value);
}
//# sourceMappingURL=type-guards.js.map