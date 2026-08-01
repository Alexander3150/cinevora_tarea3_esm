export function getRequiredElement(selector) {
    const element = document.querySelector(selector);
    if (!element) {
        throw new Error(`No se encontró el elemento requerido: ${selector}`);
    }
    return element;
}
export function createTextElement(tagName, className, text) {
    const element = document.createElement(tagName);
    element.className = className;
    element.textContent = text;
    return element;
}
//# sourceMappingURL=dom.helpers.js.map