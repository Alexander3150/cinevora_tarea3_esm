import { isFiniteNumber, isString } from "./type-guards.js";
const MIN_REASONABLE_YEAR = 1888;
const MAX_REASONABLE_YEAR = 2100;
export function getSafeString(value, fallback) {
    if (!isString(value)) {
        return fallback;
    }
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : fallback;
}
export function getSafeNullableString(value) {
    if (value === null || value === undefined) {
        return null;
    }
    if (!isString(value)) {
        return null;
    }
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : null;
}
export function getSafeNumber(value, fallback) {
    return isFiniteNumber(value) ? value : fallback;
}
export function getSafeNonNegativeNumber(value, fallback) {
    const numberValue = getSafeNumber(value, fallback);
    return numberValue >= 0 ? numberValue : fallback;
}
export function getSafeNullableYear(value) {
    let year = null;
    if (isFiniteNumber(value)) {
        year = Math.trunc(value);
    }
    if (isString(value)) {
        const parsed = Number(value.slice(0, 4));
        year = Number.isFinite(parsed) ? parsed : null;
    }
    if (year === null) {
        return null;
    }
    return year >= MIN_REASONABLE_YEAR && year <= MAX_REASONABLE_YEAR ? year : null;
}
export function getSafeStringArray(value) {
    if (!Array.isArray(value)) {
        return [];
    }
    return value
        .filter(isString)
        .map((item) => item.trim())
        .filter((item) => item.length > 0);
}
export function getSafeNumberArray(value) {
    if (!Array.isArray(value)) {
        return [];
    }
    return value.filter(isFiniteNumber);
}
//# sourceMappingURL=data-sanitizers.js.map