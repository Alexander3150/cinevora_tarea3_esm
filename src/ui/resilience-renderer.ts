import type { Promotion } from "../models/promotion.model.js";
import type { Review } from "../models/review.model.js";
import type { GenreFilterResult } from "../services/movie-filter-cache.service.js";
import type { ServiceName, ServiceStatus } from "../services/platform-orchestrator.service.js";

type Translator = (key: string, replacements?: Readonly<Record<string, string | number>>) => string;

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

export function setServicesLoading(
  serviceCards: Readonly<Record<ServiceName, HTMLElement | null>>,
  t: Translator
): void {
  for (const [serviceName, card] of Object.entries(serviceCards) as [ServiceName, HTMLElement | null][]) {
    if (!card) continue;
    card.classList.remove("is-fulfilled", "is-rejected");
    card.classList.add("is-pending");
    card.querySelector("[data-service-state]")?.replaceChildren(t("serviceLoading"));
    card.querySelector("[data-service-time]")?.replaceChildren("...");
  }
}

export function renderServiceStatuses(
  statuses: Readonly<Record<ServiceName, ServiceStatus>>,
  serviceCards: Readonly<Record<ServiceName, HTMLElement | null>>,
  t: Translator
): void {
  for (const [serviceName, status] of Object.entries(statuses) as [ServiceName, ServiceStatus][]) {
    const card = serviceCards[serviceName];
    if (!card) continue;

    card.classList.remove("is-pending", "is-fulfilled", "is-rejected");
    card.classList.add(status.status === "fulfilled" ? "is-fulfilled" : "is-rejected");
    card.querySelector("[data-service-state]")?.replaceChildren(
      status.status === "fulfilled" ? t("serviceAvailable") : t("serviceUnavailable")
    );
    card.querySelector("[data-service-time]")?.replaceChildren(`${status.durationMs} ms`);
  }
}

export function renderReviews(reviews: readonly Review[], container: HTMLElement, t: Translator): void {
  if (reviews.length === 0) {
    const fallback = createTextElement("p", "resilience-content__fallback", t("reviewsUnavailable"));
    container.classList.add("is-degraded");
    container.replaceChildren(fallback);
    return;
  }

  container.classList.remove("is-degraded");
  const title = createTextElement("h4", "resilience-content__title", t("reviewsTitle"));
  const list = document.createElement("div");
  list.className = "review-list";

  for (const review of reviews) {
    const item = document.createElement("article");
    item.className = "review-item";
    const header = document.createElement("div");
    header.className = "review-item__header";
    header.append(
      createTextElement("strong", "review-item__author", review.author),
      createTextElement("span", "review-item__score", t("reviewScore", { score: review.score.toFixed(1) }))
    );
    item.append(header, createTextElement("p", "review-item__comment", review.comment));
    list.append(item);
  }

  container.replaceChildren(title, list);
}

export function renderPromotion(
  promotion: Promotion | null,
  container: HTMLElement,
  t: Translator,
  onAction: () => void
): void {
  if (!promotion) {
    container.classList.add("is-degraded");
    container.replaceChildren(createTextElement("p", "resilience-content__fallback", t("promotionUnavailable")));
    return;
  }

  container.classList.remove("is-degraded");
  const eyebrow = createTextElement("span", "promotion-card__eyebrow", promotion.eyebrow);
  const title = createTextElement("h4", "promotion-card__title", promotion.title);
  const copy = createTextElement("p", "promotion-card__copy", promotion.copy);
  const button = document.createElement("button");
  button.className = "button button--primary promotion-card__button";
  button.type = "button";
  button.textContent = t("promoButton");
  button.addEventListener("click", onAction);
  container.replaceChildren(eyebrow, title, copy, button);
}

export function renderCacheFeedback(result: GenreFilterResult, element: HTMLElement, t: Translator): void {
  element.classList.toggle("is-hit", result.fromCache);
  element.classList.toggle("is-miss", !result.fromCache);
  element.textContent = t(result.fromCache ? "cacheHit" : "cacheMiss", {
    genre: result.genre || t("cacheAll"),
    duration: result.durationMs
  });
}
