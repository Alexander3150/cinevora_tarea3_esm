import type { MovieFilterResult } from "../models/movie-filter-cache.model.js";
import type { Promotion } from "../models/promotion.model.js";
import type { Review } from "../models/review.model.js";
import type { ServiceName, ServiceStatusMap } from "../models/service-status.model.js";

type Translate = (key: string, replacements?: Record<string, string | number>) => string;
type ServiceCards = Record<ServiceName, HTMLElement>;

function createTextElement<K extends keyof HTMLElementTagNameMap>(
  tagName: K,
  className: string,
  text: string
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tagName);
  element.className = className;
  element.textContent = text;
  return element;
}

export function setServicesLoading(serviceCards: ServiceCards, t: Translate): void {
  for (const card of Object.values(serviceCards)) {
    card.classList.remove("is-fulfilled", "is-rejected");
    card.classList.add("is-pending");

    const stateElement = card.querySelector<HTMLElement>("[data-service-state]");
    const timeElement = card.querySelector<HTMLElement>("[data-service-time]");

    if (stateElement) stateElement.textContent = t("serviceLoading");
    if (timeElement) timeElement.textContent = "—";
  }
}

export function renderServiceStatuses(
  statuses: ServiceStatusMap,
  serviceCards: ServiceCards,
  t: Translate
): void {
  for (const [serviceName, card] of Object.entries(serviceCards) as Array<[ServiceName, HTMLElement]>) {
    const service = statuses[serviceName];

    card.classList.remove("is-pending", "is-fulfilled", "is-rejected");

    const stateElement = card.querySelector<HTMLElement>("[data-service-state]");
    const timeElement = card.querySelector<HTMLElement>("[data-service-time]");

    const isAvailable = service.status === "fulfilled";
    card.classList.add(isAvailable ? "is-fulfilled" : "is-rejected");

    if (stateElement) {
      stateElement.textContent = isAvailable ? t("serviceAvailable") : t("serviceUnavailable");
    }

    if (timeElement) {
      timeElement.textContent = `${service.durationMs} ms`;
    }

    if (service.message) {
      card.title = service.message;
    } else {
      card.removeAttribute("title");
    }
  }
}

export function renderReviews(
  reviews: readonly Review[],
  container: HTMLElement,
  t: Translate
): void {
  container.replaceChildren();

  container.append(
    createTextElement("h4", "resilience-content__title", t("reviewsTitle"))
  );

  if (reviews.length === 0) {
    container.append(
      createTextElement("p", "resilience-content__fallback", t("reviewsUnavailable"))
    );
    container.classList.add("is-degraded");
    return;
  }

  container.classList.remove("is-degraded");

  const list = document.createElement("div");
  list.className = "review-list";

  const fragment = document.createDocumentFragment();

  for (const review of reviews) {
    const article = document.createElement("article");
    article.className = "review-item";

    const header = document.createElement("div");
    header.className = "review-item__header";

    header.append(
      createTextElement("strong", "review-item__author", review.author),
      createTextElement("span", "review-item__score", t("reviewScore", { score: review.score }))
    );

    article.append(
      header,
      createTextElement("p", "review-item__comment", review.comment)
    );

    fragment.append(article);
  }

  list.append(fragment);
  container.append(list);
}

export function renderPromotion(
  promotion: Promotion | null,
  container: HTMLElement,
  t: Translate,
  onAction: (promotion: Promotion) => void
): void {
  container.replaceChildren();

  if (!promotion) {
    container.classList.add("is-degraded");
    container.append(
      createTextElement("p", "resilience-content__fallback", t("promotionUnavailable"))
    );
    return;
  }

  container.classList.remove("is-degraded");

  container.append(
    createTextElement("span", "promotion-card__eyebrow", promotion.eyebrow),
    createTextElement("h4", "promotion-card__title", promotion.title),
    createTextElement("p", "promotion-card__copy", promotion.copy)
  );

  const button = document.createElement("button");
  button.type = "button";
  button.className = "button button--primary promotion-card__button";
  button.textContent = t("promoButton");
  button.addEventListener("click", () => {
    onAction(promotion);
  });

  container.append(button);
}

export function renderCacheFeedback(
  result: MovieFilterResult,
  element: HTMLElement,
  t: Translate
): void {
  const genre = result.genre === "all" ? t("cacheAll") : result.genre;

  element.classList.toggle("is-hit", result.fromCache);
  element.classList.toggle("is-miss", !result.fromCache);
  element.textContent = t(result.fromCache ? "cacheHit" : "cacheMiss", {
    genre,
    duration: result.durationMs
  });
}
