export function wait(milliseconds) {
    return new Promise((resolve) => {
        window.setTimeout(resolve, milliseconds);
    });
}
export function randomBetween([minimum, maximum], random) {
    return Math.round(minimum + random() * (maximum - minimum));
}
//# sourceMappingURL=async.utils.js.map