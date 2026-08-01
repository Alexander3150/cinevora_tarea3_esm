function createTextElement(tagName, className, text) {
  const element = document.createElement(tagName);
  element.className = className;
  element.textContent = text;
  return element;
}

export function setServicesLoading(serviceCards, t) {
  for (const card of Object.values(serviceCards)) {
    card.classList.remove(
      "is-fulfilled",
      "is-rejected"
    );
    card.classList.add("is-pending");

    const stateElement =
      card.querySelector("[data-service-state]");

    const timeElement =
      card.querySelector("[data-service-time]");

    stateElement.textContent = t("serviceLoading");
    timeElement.textContent = "—";
  }
}

export function renderServiceStatuses(
  statuses,
  serviceCards,
  t
) {
  for (
    const [serviceName, card]
    of Object.entries(serviceCards)
  ) {
    const service =
      statuses?.[serviceName];

    card.classList.remove(
      "is-pending",
      "is-fulfilled",
      "is-rejected"
    );

    const stateElement =
      card.querySelector("[data-service-state]");

    const timeElement =
      card.querySelector("[data-service-time]");

    if (!service) {
      card.classList.add("is-rejected");
      stateElement.textContent =
        t("serviceUnavailable");
      timeElement.textContent = "—";
      continue;
    }

    const isAvailable =
      service.status === "fulfilled";

    card.classList.add(
      isAvailable
        ? "is-fulfilled"
        : "is-rejected"
    );

    stateElement.textContent =
      isAvailable
        ? t("serviceAvailable")
        : t("serviceUnavailable");

    timeElement.textContent =
      `${service.durationMs} ms`;

    if (service.message) {
      card.title = service.message;
    } else {
      card.removeAttribute("title");
    }
  }
}

export function renderReviews(
  reviews,
  container,
  t
) {
  container.replaceChildren();

  const heading = createTextElement(
    "h4",
    "resilience-content__title",
    t("reviewsTitle")
  );

  container.append(heading);

  if (!Array.isArray(reviews) || reviews.length === 0) {
    container.append(
      createTextElement(
        "p",
        "resilience-content__fallback",
        t("reviewsUnavailable")
      )
    );

    container.classList.add("is-degraded");
    return;
  }

  container.classList.remove("is-degraded");

  const list = document.createElement("div");
  list.className = "review-list";

  const fragment =
    document.createDocumentFragment();

  for (const review of reviews) {
    const article =
      document.createElement("article");

    article.className = "review-item";

    const header =
      document.createElement("div");

    header.className = "review-item__header";

    header.append(
      createTextElement(
        "strong",
        "review-item__author",
        review.author
      ),
      createTextElement(
        "span",
        "review-item__score",
        t("reviewScore", {
          score: review.score
        })
      )
    );

    article.append(
      header,
      createTextElement(
        "p",
        "review-item__comment",
        review.comment
      )
    );

    fragment.append(article);
  }

  list.append(fragment);
  container.append(list);
}

export function renderPromotion(
  promotion,
  container,
  t,
  onAction
) {
  container.replaceChildren();

  if (!promotion) {
    container.classList.add("is-degraded");
    container.append(
      createTextElement(
        "p",
        "resilience-content__fallback",
        t("promotionUnavailable")
      )
    );

    return;
  }

  container.classList.remove("is-degraded");

  container.append(
    createTextElement(
      "span",
      "promotion-card__eyebrow",
      promotion.eyebrow
    ),
    createTextElement(
      "h4",
      "promotion-card__title",
      promotion.title
    ),
    createTextElement(
      "p",
      "promotion-card__copy",
      promotion.copy
    )
  );

  const button =
    document.createElement("button");

  button.type = "button";
  button.className =
    "button button--primary promotion-card__button";
  button.textContent = t("promoButton");
  button.addEventListener("click", () => {
    onAction(promotion);
  });

  container.append(button);
}

export function renderCacheFeedback(
  result,
  element,
  t
) {
  const genre =
    result.genre === "all"
      ? t("cacheAll")
      : result.genre;

  element.classList.toggle(
    "is-hit",
    result.fromCache
  );

  element.classList.toggle(
    "is-miss",
    !result.fromCache
  );

  element.textContent = t(
    result.fromCache
      ? "cacheHit"
      : "cacheMiss",
    {
      genre,
      duration: result.durationMs
    }
  );
}
