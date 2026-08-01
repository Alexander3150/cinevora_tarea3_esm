import {
  TMDB_CONFIG,
  TRANSLATION_CONFIG,
  RTL_LANGUAGES,
  UI_ES,
  UI_EN,
  LANGUAGE_OPTIONS,
  LOCAL_UI,
  STATIC_MOVIES
} from "./modules/config.js?v=localized-services";

import {
  createPlatformServices,
  orchestratePlatformServices
} from "./modules/platform-services.js";

import {
  createAsyncMovieFilter
} from "./modules/movie-filter-cache.js";

import {
  exposeDiagnostics
} from "./modules/diagnostics.js";

import {
  setServicesLoading,
  renderServiceStatuses,
  renderReviews,
  renderPromotion,
  renderCacheFeedback
} from "./modules/resilience-ui.js";


const elements = {
    header: document.querySelector(".site-header"),
    metaDescription: document.querySelector("#meta-description"),
    skipLink: document.querySelector("#skip-link"),
    mainNavigation: document.querySelector("#main-navigation"),
    brandLink: document.querySelector("#brand-link"),
    profileButton: document.querySelector("#profile-button"),
    grid: document.querySelector("#movie-grid"),
    loading: document.querySelector("#loading-state"),
    empty: document.querySelector("#empty-state"),
    emptyReset: document.querySelector("#empty-reset"),
    search: document.querySelector("#search-input"),
    genreFilter: document.querySelector("#genre-filter"),
    sortFilter: document.querySelector("#sort-filter"),
    resetFilters: document.querySelector("#reset-filters"),
    toolbar: document.querySelector("#catalog-toolbar"),
    genreChips: document.querySelector("#genre-chips"),
    resultsSummary: document.querySelector("#results-summary"),
    movieTotal: document.querySelector("#movie-total"),
    genreTotal: document.querySelector("#genre-total"),
    favoriteCount: document.querySelector("#favorite-count"),
    navMenu: document.querySelector("#main-menu"),
    navToggle: document.querySelector("#nav-toggle"),
    navLinks: [...document.querySelectorAll("[data-view]")],
    surpriseButton: document.querySelector("#surprise-button"),
    modal: document.querySelector("#movie-modal"),
    modalDialog: document.querySelector(".modal__dialog"),
    modalPoster: document.querySelector("#modal-poster"),
    modalRating: document.querySelector("#modal-rating"),
    modalYear: document.querySelector("#modal-year"),
    modalDuration: document.querySelector("#modal-duration"),
    modalTitle: document.querySelector("#modal-title"),
    modalGenres: document.querySelector("#modal-genres"),
    modalSynopsis: document.querySelector("#modal-synopsis"),
    modalDirector: document.querySelector("#modal-director"),
    modalLanguage: document.querySelector("#modal-language"),
    modalFavorite: document.querySelector("#modal-favorite"),
    languagePicker: document.querySelector("#language-picker"),
    internationalButton: document.querySelector("#international-button"),
    internationalLabel: document.querySelector("#international-label"),
    currentLanguageCode: document.querySelector("#current-language-code"),
    languageMenu: document.querySelector("#language-menu"),
    languageMenuClose: document.querySelector("#language-menu-close"),
    languageSearch: document.querySelector("#language-search"),
    languageList: document.querySelector("#language-list"),
    resiliencePanel: document.querySelector("#resilience-panel"),
    reloadServicesButton: document.querySelector("#reload-services"),
    cacheStatus: document.querySelector("#cache-status"),
    reviewsContainer: document.querySelector("#reviews-service-content"),
    promotionContainer: document.querySelector("#promotion-service-content"),
    serviceCards: {
      catalog: document.querySelector('[data-service-card="catalog"]'),
      reviews: document.querySelector('[data-service-card="reviews"]'),
      promotions: document.querySelector('[data-service-card="promotions"]')
    },
    toast: document.querySelector("#toast")
  };

  const storedLocale =
    localStorage.getItem(TMDB_CONFIG.selectedLocaleKey) || "es-ES";

  const state = {
    movies: [],
    query: "",
    genre: "all",
    sort: "popular",
    view: "all",
    selectedMovieId: null,
    lastFocusedElement: null,
    locale: storedLocale,
    translations: { ...UI_ES },
    languageRequestId: 0,
    catalogAbortController: null,
    translationTasks: new Map(),
    genreFilteredMovies: [],
    filterRequestId: 0,
    platformData: null
  };

  function t(key, replacements = {}) {
    const template =
      state.translations[key] ??
      UI_EN[key] ??
      UI_ES[key] ??
      key;

    return Object.entries(replacements).reduce(
      (text, [name, value]) =>
        text.replaceAll(`{${name}}`, String(value)),
      template
    );
  }

  function getBaseLanguage(locale = state.locale) {
    return String(locale).split("-")[0].toLowerCase();
  }

  function getTranslationLanguage(locale) {
    const normalized = String(locale);

    if (
      normalized.startsWith("zh-TW") ||
      normalized.startsWith("zh-HK")
    ) {
      return "zh-TW";
    }

    if (normalized.startsWith("zh")) {
      return "zh-CN";
    }

    return getBaseLanguage(normalized);
  }

  function getDocumentDirection(locale = state.locale) {
    return RTL_LANGUAGES.has(getBaseLanguage(locale))
      ? "rtl"
      : "ltr";
  }

  function getLanguageOption(locale) {
    return LANGUAGE_OPTIONS.find((item) => item.locale === locale)
      || LANGUAGE_OPTIONS[0];
  }

  function getTMDBBearerToken() {
    let token =
      localStorage.getItem(TMDB_CONFIG.tokenStorageKey) ||
      sessionStorage.getItem(TMDB_CONFIG.tokenStorageKey) ||
      TMDB_CONFIG.defaultReadAccessToken ||
      "";

    token = token.replace(/^Bearer\s+/i, "").trim();

    if (token) {
      localStorage.setItem(
        TMDB_CONFIG.tokenStorageKey,
        token
      );

      return token;
    }

    token = window.prompt(
      `${t("tokenPromptTitle")}\n\n` +
      `${t("tokenPromptText")}\n` +
      t("tokenPromptWarning")
    );

    if (!token) return "";

    token = token.replace(/^Bearer\s+/i, "").trim();

    if (token) {
      localStorage.setItem(
        TMDB_CONFIG.tokenStorageKey,
        token
      );
    }

    return token;
  }

  function clearTMDBBearerToken() {
    localStorage.removeItem(TMDB_CONFIG.tokenStorageKey);
    sessionStorage.removeItem(TMDB_CONFIG.tokenStorageKey);
  }

  function createFavoritesManager() {
    const favoriteIds = new Set();

    return Object.freeze({
      toggle(movieId) {
        if (favoriteIds.has(movieId)) {
          favoriteIds.delete(movieId);
          return false;
        }

        favoriteIds.add(movieId);
        return true;
      },
      has(movieId) {
        return favoriteIds.has(movieId);
      },
      count() {
        return favoriteIds.size;
      }
    });
  }

  const favorites = createFavoritesManager();

  const genreFilterCache = createAsyncMovieFilter({
    delayMs: 520
  });

  function createLocalizedReviews() {
    return [
      {
        id: "review-1",
        author: t("reviewAuthor1"),
        score: 4.8,
        comment: t("reviewComment1")
      },
      {
        id: "review-2",
        author: t("reviewAuthor2"),
        score: 4.5,
        comment: t("reviewComment2")
      },
      {
        id: "review-3",
        author: t("reviewAuthor3"),
        score: 4.7,
        comment: t("reviewComment3")
      }
    ];
  }

  function createLocalizedPromotion() {
    return {
      id: "promo-week",
      eyebrow: t("promotionEyebrow"),
      title: t("promotionTitle"),
      copy: t("promotionCopy"),
      targetGenre: t("promotionTargetGenre")
    };
  }

  const platformServices = createPlatformServices({
    catalogLoader: obtainInitialMovies,
    reviewsFactory: createLocalizedReviews,
    promotionFactory: createLocalizedPromotion
  });

  function simulateNetworkRequest(payload, delay = 650) {
    return new Promise((resolve) => {
      window.setTimeout(() => resolve(payload), delay);
    });
  }

  function createAuthorizedHeaders() {
    const bearerToken = getTMDBBearerToken();

    if (!bearerToken) {
      throw new Error(t("tokenMissing"));
    }

    return {
      Authorization: `Bearer ${bearerToken}`,
      accept: "application/json"
    };
  }

  async function validateTMDBResponse(response) {
    if (response.status === 401) {
      clearTMDBBearerToken();
      throw new Error(t("tokenRejected"));
    }

    if (!response.ok) {
      throw new Error(
        t("apiStatus", { status: response.status })
      );
    }

    return response;
  }

  async function fetchMoviesFromTMDB(locale, signal) {
    if (!TMDB_CONFIG.enabled) {
      throw new Error(t("apiDisabled"));
    }

    const headers = createAuthorizedHeaders();

    const popularUrl = new URL(TMDB_CONFIG.popularBaseUrl);
    popularUrl.searchParams.set("language", locale);
    popularUrl.searchParams.set("page", "1");

    const genreUrl = new URL(TMDB_CONFIG.genreBaseUrl);
    genreUrl.searchParams.set("language", locale);

    const [popularResponse, genreResponse] = await Promise.all([
      fetch(popularUrl, { headers, signal }),
      fetch(genreUrl, { headers, signal })
    ]);

    await Promise.all([
      validateTMDBResponse(popularResponse),
      validateTMDBResponse(genreResponse)
    ]);

    const [popularData, genreData] = await Promise.all([
      popularResponse.json(),
      genreResponse.json()
    ]);

    const genreMap = new Map(
      (genreData.genres || []).map((genre) => [
        genre.id,
        genre.name
      ])
    );

    return (popularData.results || []).map((movie, index) => ({
      id: movie.id,
      tmdbId: movie.id,
      source: "tmdb",
      title: movie.title || movie.original_title,
      year: Number(movie.release_date?.slice(0, 4)) || 0,
      genres: (movie.genre_ids || [])
        .map((genreId) => genreMap.get(genreId))
        .filter(Boolean),
      rating: Number(movie.vote_average?.toFixed(1)) || 0,
      duration: t("loadingDetails"),
      director: t("loadingDetails"),
      language: movie.original_language?.toUpperCase() || "N/D",
      poster: movie.poster_path
        ? `${TMDB_CONFIG.imageBaseUrl}${movie.poster_path}`
        : "",
      synopsis: movie.overview || t("noSynopsis"),
      popularity: Number(movie.popularity) || 100 - index,
      detailsLoaded: false,
      detailsLocale: null
    }));
  }

  async function fetchMovieDetailsFromTMDB(movie) {
    if (
      movie.source !== "tmdb" ||
      (
        movie.detailsLoaded &&
        movie.detailsLocale === state.locale
      )
    ) {
      return movie;
    }

    const headers = createAuthorizedHeaders();
    const endpoint = new URL(
      `${TMDB_CONFIG.movieDetailsBaseUrl}/${movie.tmdbId}`
    );

    endpoint.searchParams.set("language", state.locale);
    endpoint.searchParams.set(
      "append_to_response",
      "credits"
    );

    const response = await fetch(endpoint, { headers });

    if (response.status === 401) {
      clearTMDBBearerToken();
      throw new Error(t("tokenExpired"));
    }

    if (!response.ok) {
      throw new Error(
        t("detailsStatus", { status: response.status })
      );
    }

    const details = await response.json();
    const director = details.credits?.crew?.find(
      (person) => person.job === "Director"
    );

    if (details.runtime) {
      const hours = Math.floor(details.runtime / 60);
      const minutes = details.runtime % 60;

      movie.duration = minutes
        ? t("durationHoursMinutes", { hours, minutes })
        : t("durationHours", { hours });
    } else {
      movie.duration = t("durationUnavailable");
    }

    movie.title = details.title || movie.title;
    movie.director =
      director?.name || t("directorUnavailable");
    movie.language =
      details.spoken_languages
        ?.map((language) =>
          language.name || language.english_name
        )
        .filter(Boolean)
        .join(", ") ||
      movie.language;
    movie.genres =
      details.genres
        ?.map((genre) => genre.name)
        .filter(Boolean) ||
      movie.genres;
    movie.synopsis =
      details.overview ||
      movie.synopsis ||
      t("noSynopsis");
    movie.detailsLoaded = true;
    movie.detailsLocale = state.locale;

    return movie;
  }

  async function obtainInitialMovies() {
    try {
      const movies = await fetchMoviesFromTMDB(
        state.locale,
        undefined
      );

      return simulateNetworkRequest(movies, 650);
    } catch (error) {
      console.warn(error.message);

      window.alert(
        `${error.message}\n\n` +
        `${t("staticFallback")}\n\n` +
        t("resetTokenHelp")
      );

      return simulateNetworkRequest(
        STATIC_MOVIES.map((movie) => ({
          ...movie,
          source: "static",
          detailsLoaded: true,
          detailsLocale: "es-ES"
        })),
        650
      );
    }
  }

  function decodeHtmlEntities(value) {
    const textarea = document.createElement("textarea");
    textarea.innerHTML = value;
    return textarea.value;
  }

  function protectPlaceholders(text) {
    const placeholders = [];

    const protectedText = text.replace(
      /\{[^}]+\}/g,
      (placeholder) => {
        const token =
          `__CINEVORA_VAR_${placeholders.length}__`;

        placeholders.push({ token, placeholder });
        return token;
      }
    );

    return { protectedText, placeholders };
  }

  function restorePlaceholders(text, placeholders) {
    return placeholders.reduce(
      (result, item) =>
        result.replaceAll(item.token, item.placeholder),
      text
    );
  }

  function createTranslationBatches(entries) {
    const batches = [];
    let currentBatch = [];
    let currentLength = 0;

    for (const entry of entries) {
      const marker = `§${entry.index}§ `;
      const projectedLength =
        currentLength +
        marker.length +
        entry.protectedText.length +
        1;

      if (
        currentBatch.length > 0 &&
        projectedLength >
          TRANSLATION_CONFIG.maxBatchCharacters
      ) {
        batches.push(currentBatch);
        currentBatch = [];
        currentLength = 0;
      }

      currentBatch.push(entry);
      currentLength +=
        marker.length +
        entry.protectedText.length +
        1;
    }

    if (currentBatch.length > 0) {
      batches.push(currentBatch);
    }

    return batches;
  }

  function parseTranslatedBatch(translatedText) {
    const values = new Map();
    const expression =
      /§(\d+)§\s*([\s\S]*?)(?=§\d+§|$)/g;
    let match;

    while (
      (match = expression.exec(translatedText)) !== null
    ) {
      values.set(
        Number(match[1]),
        match[2].trim()
      );
    }

    return values;
  }

  async function requestTranslation(text, targetLanguage) {
    const url = new URL(TRANSLATION_CONFIG.endpoint);
    url.searchParams.set("q", text);
    url.searchParams.set(
      "langpair",
      `${TRANSLATION_CONFIG.sourceLanguage}|${targetLanguage}`
    );

    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(
        `Translation API: ${response.status}`
      );
    }

    const data = await response.json();
    const translatedText =
      data.responseData?.translatedText;

    if (!translatedText) {
      throw new Error(
        "Translation API returned no text."
      );
    }

    return decodeHtmlEntities(translatedText);
  }

  async function mapWithConcurrency(
    items,
    concurrency,
    worker
  ) {
    const results = new Array(items.length);
    let nextIndex = 0;

    async function runWorker() {
      while (nextIndex < items.length) {
        const currentIndex = nextIndex;
        nextIndex += 1;

        results[currentIndex] = await worker(
          items[currentIndex],
          currentIndex
        );
      }
    }

    const workers = Array.from(
      { length: Math.min(concurrency, items.length) },
      () => runWorker()
    );

    await Promise.all(workers);
    return results;
  }

  async function translateInterfaceWithAPI(locale) {
    const targetLanguage =
      getTranslationLanguage(locale);

    const entries = Object.entries(UI_ES).map(
      ([key, value], index) => {
        const protectedValue =
          protectPlaceholders(value);

        return {
          key,
          index,
          protectedText:
            protectedValue.protectedText,
          placeholders:
            protectedValue.placeholders
        };
      }
    );

    const batches = createTranslationBatches(entries);

    const translatedBatchMaps =
      await mapWithConcurrency(
        batches,
        TRANSLATION_CONFIG.concurrency,
        async (batch) => {
          const sourceText = batch
            .map(
              (entry) =>
                `§${entry.index}§ ${entry.protectedText}`
            )
            .join("\n");

          const translatedBatch =
            await requestTranslation(
              sourceText,
              targetLanguage
            );

          return parseTranslatedBatch(
            translatedBatch
          );
        }
      );

    const translatedValues = new Map();

    for (const translatedMap of translatedBatchMaps) {
      for (const [index, value] of translatedMap) {
        translatedValues.set(index, value);
      }
    }

    const missingEntries = entries.filter(
      (entry) =>
        !translatedValues.has(entry.index)
    );

    if (missingEntries.length > 0) {
      const missingResults =
        await mapWithConcurrency(
          missingEntries,
          TRANSLATION_CONFIG.concurrency,
          async (entry) => ({
            index: entry.index,
            value: await requestTranslation(
              entry.protectedText,
              targetLanguage
            )
          })
        );

      for (const item of missingResults) {
        translatedValues.set(
          item.index,
          item.value
        );
      }
    }

    return Object.fromEntries(
      entries.map((entry) => [
        entry.key,
        restorePlaceholders(
          translatedValues.get(entry.index) ||
            UI_EN[entry.key] ||
            UI_ES[entry.key],
          entry.placeholders
        )
      ])
    );
  }

  function translationCacheKey(locale) {
    return (
      TRANSLATION_CONFIG.cachePrefix +
      getTranslationLanguage(locale)
    );
  }

  function readCachedTranslation(locale) {
    const cached = localStorage.getItem(
      translationCacheKey(locale)
    );

    if (!cached) return null;

    try {
      return JSON.parse(cached);
    } catch {
      localStorage.removeItem(
        translationCacheKey(locale)
      );
      return null;
    }
  }

  function clearTranslationCache(locale) {
    if (locale) {
      localStorage.removeItem(
        translationCacheKey(locale)
      );

      return;
    }

    for (const key of Object.keys(localStorage)) {
      if (
        key.startsWith(
          TRANSLATION_CONFIG.cachePrefix
        )
      ) {
        localStorage.removeItem(key);
      }
    }
  }

  function getImmediateTranslations(locale) {
    const baseLanguage = getBaseLanguage(locale);

    if (LOCAL_UI[baseLanguage]) {
      return {
        translations: LOCAL_UI[baseLanguage],
        isComplete: true,
        isLocal: true
      };
    }

    const cached = readCachedTranslation(locale);

    if (cached) {
      return {
        translations: cached,
        isComplete: true,
        isLocal: false
      };
    }

    return {
      translations: UI_EN,
      isComplete: false,
      isLocal: false
    };
  }

  async function getBackgroundTranslation(locale) {
    const baseLanguage = getBaseLanguage(locale);

    if (LOCAL_UI[baseLanguage]) {
      return LOCAL_UI[baseLanguage];
    }

    const cached = readCachedTranslation(locale);
    if (cached) return cached;

    const taskKey = getTranslationLanguage(locale);

    if (state.translationTasks.has(taskKey)) {
      return state.translationTasks.get(taskKey);
    }

    const task = translateInterfaceWithAPI(locale)
      .then((translations) => {
        localStorage.setItem(
          translationCacheKey(locale),
          JSON.stringify(translations)
        );

        return translations;
      })
      .finally(() => {
        state.translationTasks.delete(taskKey);
      });

    state.translationTasks.set(taskKey, task);
    return task;
  }

  function localeDisplayName(
    locale,
    displayLocale = state.locale
  ) {
    const option = getLanguageOption(locale);

    try {
      const [language, region] =
        locale.split("-");

      const languageNames = new Intl.DisplayNames(
        [displayLocale, "es"],
        { type: "language" }
      );

      const regionNames = new Intl.DisplayNames(
        [displayLocale, "es"],
        { type: "region" }
      );

      const languageName =
        languageNames.of(language) ||
        option.native;

      const regionName =
        region ? regionNames.of(region) : "";

      return regionName
        ? `${languageName} (${regionName})`
        : languageName;
    } catch {
      return option.native;
    }
  }

  function normalizeText(value) {
    return String(value)
      .normalize("NFD")
      .replace(/\p{Diacritic}/gu, "")
      .toLowerCase()
      .trim();
  }

  function setText(selector, value) {
    const element = document.querySelector(selector);
    if (element) element.textContent = value;
  }

  function applyInterfaceTranslations() {
    document.title = t("pageTitle");
    elements.metaDescription.content =
      t("metaDescription");
    elements.skipLink.textContent = t("skipLink");
    elements.mainNavigation.setAttribute(
      "aria-label",
      t("mainNavigation")
    );
    elements.brandLink.setAttribute(
      "aria-label",
      t("brandHome")
    );
    elements.profileButton.setAttribute(
      "aria-label",
      t("profile")
    );

    setText("#nav-home-label", t("navHome"));
    setText("#nav-new-label", t("navNew"));
    setText("#nav-top-label", t("navTop"));
    setText(
      "#nav-favorites-label",
      t("navFavorites")
    );
    elements.internationalLabel.textContent =
      t("international");

    setText("#hero-eyebrow", t("heroEyebrow"));
    setText(
      "#hero-title-line-1",
      t("heroTitleLine1")
    );
    setText(
      "#hero-title-line-2",
      t("heroTitleLine2")
    );
    setText("#hero-copy", t("heroCopy"));
    setText(
      "#explore-label",
      t("exploreCatalog")
    );
    setText("#surprise-label", t("surprise"));

    document.querySelector("#hero-stats")
      .setAttribute(
        "aria-label",
        t("catalogSummary")
      );

    setText(
      "#movies-stat-label",
      t("movies")
    );
    setText(
      "#genres-stat-label",
      t("genres")
    );

    setText(
      "#catalog-eyebrow",
      t("catalogEyebrow")
    );
    setText(
      "#catalog-title",
      t("catalogTitle")
    );

    elements.toolbar.setAttribute(
      "aria-label",
      t("filtersAria")
    );

    setText(
      "#search-sr-label",
      t("searchMovie")
    );
    elements.search.placeholder =
      t("searchPlaceholder");

    setText(
      "#genre-filter-sr-label",
      t("filterGenre")
    );
    setText(
      "#sort-filter-sr-label",
      t("sortMovies")
    );

    elements.resetFilters.textContent =
      t("clearFilters");

    elements.genreChips.setAttribute(
      "aria-label",
      t("genreQuickAccess")
    );

    setText(
      "#loading-title",
      t("loadingCatalog")
    );
    setText(
      "#loading-subtitle",
      t("simulatedLatency")
    );
    setText("#empty-title", t("emptyTitle"));
    setText("#empty-copy", t("emptyCopy"));
    setText(
      "#empty-reset-label",
      t("showAllMovies")
    );

    setText(
      "#footer-project",
      t("footerProject")
    );
    setText("#footer-api", t("footerApi"));

    document.querySelector(".modal__close")
      .setAttribute(
        "aria-label",
        t("closeDetails")
      );

    setText(
      "#modal-director-label",
      t("director")
    );
    setText(
      "#modal-language-label",
      t("language")
    );
    setText(
      "#modal-close-label",
      t("close")
    );

    setText(
      "#language-menu-title",
      t("languageMenuTitle")
    );
    setText(
      "#language-menu-hint",
      t("languageMenuHint")
    );

    elements.languageSearch.placeholder =
      t("languageSearchPlaceholder");

    elements.languageMenuClose.setAttribute(
      "aria-label",
      t("close")
    );

    setText(
      "#resilience-eyebrow",
      t("resilienceEyebrow")
    );
    setText(
      "#resilience-title",
      t("resilienceTitle")
    );
    setText(
      "#resilience-copy",
      t("resilienceCopy")
    );
    setText(
      "#reload-services-label",
      t("reloadServices")
    );
    setText(
      "#service-catalog-label",
      t("serviceCatalog")
    );
    setText(
      "#service-reviews-label",
      t("serviceReviews")
    );
    setText(
      "#service-promotions-label",
      t("servicePromotions")
    );

    if (!elements.cacheStatus.textContent.trim()) {
      elements.cacheStatus.textContent =
        t("cacheReady");
    }

    document.documentElement.lang =
      getBaseLanguage(state.locale);
    document.documentElement.dir =
      getDocumentDirection(state.locale);

    elements.currentLanguageCode.textContent =
      getBaseLanguage(state.locale).toUpperCase();

    const isMenuOpen =
      elements.navMenu.classList.contains("is-open");

    elements.navToggle.setAttribute(
      "aria-label",
      isMenuOpen
        ? t("closeMenu")
        : t("openMenu")
    );

    renderLanguageList(
      elements.languageSearch.value
    );
  }

  function createFallbackPoster(title) {
    const safeTitle = String(title).slice(0, 40);

    const svg = `
      <svg xmlns="http://www.w3.org/2000/svg" width="500" height="750" viewBox="0 0 500 750">
        <defs>
          <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stop-color="#1b2435"/>
            <stop offset="1" stop-color="#090c14"/>
          </linearGradient>
        </defs>
        <rect width="500" height="750" fill="url(#g)"/>
        <circle cx="390" cy="130" r="130" fill="#ffca28" opacity=".12"/>
        <path d="M215 300v150l120-75z" fill="#ffca28" opacity=".9"/>
        <text x="250" y="560" text-anchor="middle" fill="#f7f8fc"
              font-family="Arial, sans-serif" font-size="30" font-weight="700">
          ${safeTitle.replace(/[<>&'"]/g, "")}
        </text>
        <text x="250" y="615" text-anchor="middle" fill="#9aa5b5"
              font-family="Arial, sans-serif" font-size="20">
          CINÉVORA
        </text>
      </svg>
    `;

    return (
      "data:image/svg+xml;charset=UTF-8," +
      encodeURIComponent(svg)
    );
  }

  function createMovieCard(movie, isFavorite) {
    const article =
      document.createElement("article");

    article.className = "movie-card";
    article.dataset.movieId = String(movie.id);
    article.tabIndex = 0;
    article.setAttribute("role", "button");
    article.setAttribute(
      "aria-label",
      t("detailsOf", { title: movie.title })
    );

    const posterWrap =
      document.createElement("div");

    posterWrap.className =
      "movie-card__poster-wrap";

    const poster =
      document.createElement("img");

    poster.className = "movie-card__poster";
    poster.src =
      movie.poster ||
      createFallbackPoster(movie.title);
    poster.alt =
      t("posterOf", { title: movie.title });
    poster.loading = "lazy";
    poster.decoding = "async";

    poster.addEventListener(
      "error",
      () => {
        poster.src =
          createFallbackPoster(movie.title);
      },
      { once: true }
    );

    const rating =
      document.createElement("span");

    rating.className = "movie-card__rating";
    rating.innerHTML =
      `<span aria-hidden="true">★</span>${movie.rating.toFixed(1)}`;
    rating.setAttribute(
      "aria-label",
      t("ratingOf", {
        rating: movie.rating.toFixed(1)
      })
    );

    const favoriteButton =
      document.createElement("button");

    favoriteButton.className =
      `favorite-button${
        isFavorite ? " is-favorite" : ""
      }`;

    favoriteButton.type = "button";
    favoriteButton.dataset.action = "favorite";
    favoriteButton.setAttribute(
      "aria-label",
      t(
        isFavorite
          ? "removeMovieFavorite"
          : "addMovieFavorite",
        { title: movie.title }
      )
    );
    favoriteButton.setAttribute(
      "aria-pressed",
      String(isFavorite)
    );
    favoriteButton.textContent =
      isFavorite ? "♥" : "♡";

    const overlay =
      document.createElement("div");

    overlay.className = "movie-card__overlay";

    const detailsPill =
      document.createElement("span");

    detailsPill.className = "details-pill";
    detailsPill.innerHTML =
      `${t("viewDetails")} <span aria-hidden="true">→</span>`;

    overlay.append(detailsPill);
    posterWrap.append(
      poster,
      rating,
      favoriteButton,
      overlay
    );

    const body =
      document.createElement("div");

    body.className = "movie-card__body";

    const title =
      document.createElement("h3");

    title.className = "movie-card__title";
    title.textContent = movie.title;
    title.title = movie.title;

    const meta =
      document.createElement("p");

    meta.className = "movie-card__meta";

    const year =
      document.createElement("span");

    year.textContent =
      movie.year || t("noDate");

    const genre =
      document.createElement("span");

    genre.textContent =
      movie.genres[0] || t("noGenre");

    meta.append(year, genre);
    body.append(title, meta);
    article.append(posterWrap, body);

    return article;
  }

  function createOption(
    value,
    label,
    selectedValue
  ) {
    const option =
      document.createElement("option");

    option.value = value;
    option.textContent = label;
    option.selected = value === selectedValue;

    return option;
  }

  function createGenreChip(
    genre,
    isActive
  ) {
    const button =
      document.createElement("button");

    button.type = "button";
    button.className =
      `genre-chip${
        isActive ? " is-active" : ""
      }`;

    button.dataset.genre = genre;
    button.textContent =
      genre === "all" ? t("all") : genre;

    return button;
  }

  function createLanguageOption(option) {
    const button =
      document.createElement("button");

    button.type = "button";
    button.className =
      `language-option${
        option.locale === state.locale
          ? " is-active"
          : ""
      }`;

    button.dataset.locale = option.locale;
    button.setAttribute("role", "menuitemradio");
    button.setAttribute(
      "aria-checked",
      String(option.locale === state.locale)
    );

    const flag =
      document.createElement("span");

    flag.className = "language-option__flag";
    flag.textContent = option.flag;
    flag.setAttribute("aria-hidden", "true");

    const text =
      document.createElement("span");

    text.className = "language-option__text";

    const native =
      document.createElement("span");

    native.className =
      "language-option__native";
    native.textContent = option.native;

    const secondary =
      document.createElement("span");

    secondary.className =
      "language-option__secondary";
    secondary.textContent =
      `${option.name} ? ${option.locale}`;

    text.append(native, secondary);
    button.append(flag, text);

    return button;
  }

  function renderLanguageList(filter = "") {
    const normalizedFilter =
      normalizeText(filter);

    const filteredOptions =
      LANGUAGE_OPTIONS.filter((option) => {
        const searchable =
          normalizeText(
            `${option.native} ${option.name} ${option.locale}`
          );

        return (
          normalizedFilter === "" ||
          searchable.includes(normalizedFilter)
        );
      });

    const fragment =
      document.createDocumentFragment();

    for (const option of filteredOptions) {
      fragment.append(
        createLanguageOption(option)
      );
    }

    if (filteredOptions.length === 0) {
      const empty =
        document.createElement("p");

      empty.className = "language-list__empty";
      empty.textContent = t("noLanguages");
      fragment.append(empty);
    }

    elements.languageList.replaceChildren(fragment);
  }

  function getAllGenres(movies) {
    return [
      ...new Set(
        movies.flatMap((movie) => movie.genres)
      )
    ]
      .filter(Boolean)
      .sort((a, b) =>
        a.localeCompare(b, state.locale)
      );
  }

  async function applyGenreFilter(
    genre,
    { announce = true } = {}
  ) {
    const requestId =
      ++state.filterRequestId;

    state.genre = genre;
    elements.genreFilter.value = genre;
    elements.grid.setAttribute(
      "aria-busy",
      "true"
    );

    const result =
      await genreFilterCache.filterByGenre(
        state.movies,
        genre
      );

    if (requestId !== state.filterRequestId) {
      return result;
    }

    state.genreFilteredMovies =
      result.movies;

    renderMovies();
    renderCacheFeedback(
      result,
      elements.cacheStatus,
      t
    );

    if (announce) {
      console.info(
        `[Caché de géneros] ${result.fromCache ? "HIT" : "MISS"}`,
        {
          genre,
          durationMs: result.durationMs,
          cache: genreFilterCache.stats()
        }
      );
    }

    return result;
  }

  function getVisibleMovies() {
    const normalizedQuery =
      normalizeText(state.query);

    const sourceMovies =
      Array.isArray(state.genreFilteredMovies)
        ? state.genreFilteredMovies
        : state.movies;

    const visible =
      sourceMovies.filter((movie) => {
        const matchesView =
          state.view !== "favorites" ||
          favorites.has(movie.id);

        const searchableText =
          normalizeText(
            `${movie.title} ${movie.genres.join(" ")} ${movie.director} ${movie.year}`
          );

        const matchesQuery =
          normalizedQuery === "" ||
          searchableText.includes(
            normalizedQuery
          );

        return (
          matchesView &&
          matchesQuery
        );
      });

    return [...visible].sort((a, b) => {
      switch (state.sort) {
        case "rating-desc":
          return b.rating - a.rating;
        case "year-desc":
          return b.year - a.year;
        case "year-asc":
          return a.year - b.year;
        case "title-asc":
          return a.title.localeCompare(
            b.title,
            state.locale
          );
        case "popular":
        default:
          return b.popularity - a.popularity;
      }
    });
  }

  function renderMovies() {
    const visibleMovies =
      getVisibleMovies();

    const fragment =
      document.createDocumentFragment();

    for (const movie of visibleMovies) {
      fragment.append(
        createMovieCard(
          movie,
          favorites.has(movie.id)
        )
      );
    }

    elements.grid.replaceChildren(fragment);
    elements.grid.setAttribute(
      "aria-busy",
      "false"
    );

    const isEmpty =
      visibleMovies.length === 0;

    elements.grid.hidden = isEmpty;
    elements.empty.hidden = !isEmpty;

    elements.resultsSummary.textContent =
      t(
        visibleMovies.length === 1
          ? "oneMovieResult"
          : "manyMovieResults",
        {
          count: visibleMovies.length,
          total: state.movies.length
        }
      );

    updateGenreChips();
  }

  function renderFilterControls() {
    const genres =
      getAllGenres(state.movies);

    const genreOptions =
      document.createDocumentFragment();

    const sortOptions =
      document.createDocumentFragment();

    const chipsFragment =
      document.createDocumentFragment();

    genreOptions.append(
      createOption(
        "all",
        t("allGenres"),
        state.genre
      )
    );

    for (const genre of genres) {
      genreOptions.append(
        createOption(
          genre,
          genre,
          state.genre
        )
      );
    }

    const sortDefinitions = [
      ["popular", t("sortFeatured")],
      ["rating-desc", t("sortRating")],
      ["year-desc", t("sortNewest")],
      ["year-asc", t("sortOldest")],
      ["title-asc", t("sortTitle")]
    ];

    for (const [value, label] of sortDefinitions) {
      sortOptions.append(
        createOption(
          value,
          label,
          state.sort
        )
      );
    }

    for (const genre of ["all", ...genres]) {
      chipsFragment.append(
        createGenreChip(
          genre,
          genre === state.genre
        )
      );
    }

    elements.genreFilter.replaceChildren(
      genreOptions
    );
    elements.sortFilter.replaceChildren(
      sortOptions
    );
    elements.genreChips.replaceChildren(
      chipsFragment
    );

    elements.movieTotal.textContent =
      String(state.movies.length);

    elements.genreTotal.textContent =
      String(genres.length);
  }

  function renderPlatformExperience() {
    if (!state.platformData) {
      return;
    }

    renderServiceStatuses(
      state.platformData.statuses,
      elements.serviceCards,
      t
    );

    renderReviews(
      state.platformData.reviews.length > 0
        ? createLocalizedReviews()
        : [],
      elements.reviewsContainer,
      t
    );

    renderPromotion(
      state.platformData.promotion
        ? createLocalizedPromotion()
        : null,
      elements.promotionContainer,
      t,
      () => {
        document
          .querySelector("#catalogo")
          .scrollIntoView({
            behavior: "smooth"
          });
      }
    );
  }

  async function loadResilientPlatform({
    notify = false
  } = {}) {
    setServicesLoading(
      elements.serviceCards,
      t
    );

    elements.reloadServicesButton.disabled = true;
    elements.reloadServicesButton.setAttribute(
      "aria-busy",
      "true"
    );

    try {
      const platformData =
        await orchestratePlatformServices(
          platformServices
        );

      const previousGenre = state.genre;

      state.platformData = platformData;
      state.movies = platformData.catalog;
      state.genre =
        previousGenre === "all" ||
        getAllGenres(state.movies).includes(
          previousGenre
        )
          ? previousGenre
          : "all";

      state.genreFilteredMovies =
        [...state.movies];

      genreFilterCache.clear();

      renderFilterControls();
      updateFavoriteCounter();
      renderPlatformExperience();

      if (state.genre === "all") {
        renderMovies();
      } else {
        await applyGenreFilter(
          state.genre,
          { announce: false }
        );
      }

      if (notify) {
        showToast(
          t("reloadCompleted", {
            fulfilled:
              platformData.summary.fulfilled,
            rejected:
              platformData.summary.rejected
          })
        );
      }

      console.groupCollapsed(
        "[CinéVora] Promise.allSettled"
      );
      console.table(
        Object.entries(
          platformData.statuses
        ).map(([service, status]) => ({
          service,
          status: status.status,
          durationMs: status.durationMs,
          message: status.message ?? ""
        }))
      );
      console.groupEnd();

      return platformData;
    } catch (error) {
      console.error(
        "[CinéVora] Falló el servicio principal:",
        error
      );

      elements.serviceCards.catalog
        .classList.remove("is-pending");
      elements.serviceCards.catalog
        .classList.add("is-rejected");

      elements.serviceCards.catalog
        .querySelector("[data-service-state]")
        .textContent =
          t("serviceUnavailable");

      showToast(t("reloadFailed"));
      throw error;
    } finally {
      elements.reloadServicesButton.disabled = false;
      elements.reloadServicesButton.removeAttribute(
        "aria-busy"
      );
    }
  }

  function updateGenreChips() {
    for (
      const chip of
      elements.genreChips.querySelectorAll(
        "[data-genre]"
      )
    ) {
      chip.classList.toggle(
        "is-active",
        chip.dataset.genre === state.genre
      );
    }
  }

  function updateFavoriteCounter() {
    const count = favorites.count();

    elements.favoriteCount.textContent =
      String(count);

    elements.favoriteCount.setAttribute(
      "aria-label",
      t(
        count === 1
          ? "oneFavorite"
          : "manyFavorites",
        { count }
      )
    );
  }

  function updateActiveNavigation(view) {
    for (const link of elements.navLinks) {
      link.classList.toggle(
        "is-active",
        link.dataset.view === view
      );
    }
  }

  function setView(view) {
    state.view = view;

    if (view === "newest") {
      state.sort = "year-desc";
    } else if (view === "top") {
      state.sort = "rating-desc";
    } else if (view === "all") {
      state.sort = "popular";
    }

    renderFilterControls();
    updateActiveNavigation(view);
    renderMovies();

    document
      .querySelector("#catalogo")
      .scrollIntoView({
        behavior: "smooth"
      });
  }

  function resetFilters() {
    state.query = "";
    state.genre = "all";
    state.sort = "popular";
    state.view = "all";
    state.genreFilteredMovies =
      [...state.movies];
    elements.search.value = "";

    renderFilterControls();
    updateActiveNavigation("all");
    renderMovies();
    elements.cacheStatus.textContent =
      t("cacheReady");
    elements.cacheStatus.classList.remove(
      "is-hit",
      "is-miss"
    );
  }

  function getMovieById(movieId) {
    return state.movies.find(
      (movie) => movie.id === movieId
    );
  }

  function updateModalFavoriteButton(movieId) {
    const isFavorite =
      favorites.has(movieId);

    const icon =
      isFavorite ? "♥" : "♡";

    const label =
      isFavorite
        ? t("removeFavorite")
        : t("addFavorite");

    elements.modalFavorite.innerHTML =
      `<span aria-hidden="true">${icon}</span><span>${label}</span>`;

    elements.modalFavorite.setAttribute(
      "aria-pressed",
      String(isFavorite)
    );
  }

  function paintMovieModal(movie) {
    elements.modalPoster.src =
      movie.poster ||
      createFallbackPoster(movie.title);

    elements.modalPoster.alt =
      t("posterOf", {
        title: movie.title
      });

    elements.modalPoster.onerror = () => {
      elements.modalPoster.src =
        createFallbackPoster(movie.title);
      elements.modalPoster.onerror = null;
    };

    elements.modalRating.textContent =
      `★ ${movie.rating.toFixed(1)}`;

    elements.modalYear.textContent =
      movie.year || t("noDate");

    elements.modalDuration.textContent =
      movie.duration ||
      t("durationUnavailable");

    elements.modalTitle.textContent =
      movie.title;

    elements.modalSynopsis.textContent =
      movie.synopsis ||
      t("noSynopsis");

    elements.modalDirector.textContent =
      movie.director ||
      t("directorUnavailable");

    elements.modalLanguage.textContent =
      movie.language ||
      t("unavailable");

    const genresFragment =
      document.createDocumentFragment();

    for (const genre of movie.genres) {
      const tag =
        document.createElement("span");

      tag.textContent = genre;
      genresFragment.append(tag);
    }

    elements.modalGenres.replaceChildren(
      genresFragment
    );

    updateModalFavoriteButton(movie.id);
  }

  async function openMovieModal(movie) {
    state.selectedMovieId = movie.id;
    state.lastFocusedElement =
      document.activeElement;

    paintMovieModal(movie);

    elements.modal.classList.add("is-open");
    elements.modal.setAttribute(
      "aria-hidden",
      "false"
    );
    document.body.classList.add("modal-open");

    window.setTimeout(
      () => elements.modalDialog.focus(),
      0
    );

    if (
      movie.source === "tmdb" &&
      (
        !movie.detailsLoaded ||
        movie.detailsLocale !== state.locale
      )
    ) {
      try {
        await fetchMovieDetailsFromTMDB(movie);

        if (
          state.selectedMovieId === movie.id
        ) {
          paintMovieModal(movie);
        }
      } catch (error) {
        console.warn(error.message);

        movie.duration = t("unavailable");
        movie.director = t("unavailable");

        if (
          state.selectedMovieId === movie.id
        ) {
          paintMovieModal(movie);
        }
      }
    }
  }

  function closeMovieModal() {
    elements.modal.classList.remove("is-open");
    elements.modal.setAttribute(
      "aria-hidden",
      "true"
    );
    document.body.classList.remove("modal-open");
    state.selectedMovieId = null;

    if (
      state.lastFocusedElement instanceof
      HTMLElement
    ) {
      state.lastFocusedElement.focus();
    }
  }

  function openLanguageMenu() {
    elements.languageMenu.hidden = false;
    elements.internationalButton.setAttribute(
      "aria-expanded",
      "true"
    );

    elements.languageSearch.value = "";
    renderLanguageList("");

    window.setTimeout(
      () => elements.languageSearch.focus(),
      0
    );
  }

  function closeLanguageMenu() {
    elements.languageMenu.hidden = true;
    elements.internationalButton.setAttribute(
      "aria-expanded",
      "false"
    );
  }

  function toggleLanguageMenu() {
    if (elements.languageMenu.hidden) {
      openLanguageMenu();
    } else {
      closeLanguageMenu();
    }
  }

  let toastTimer = 0;

  function showToast(message) {
    window.clearTimeout(toastTimer);
    elements.toast.textContent = message;
    elements.toast.classList.add("is-visible");

    toastTimer = window.setTimeout(() => {
      elements.toast.classList.remove(
        "is-visible"
      );
    }, 2800);
  }

  function toggleFavorite(movieId) {
    const movie = getMovieById(movieId);
    if (!movie) return;

    const wasAdded =
      favorites.toggle(movieId);

    updateFavoriteCounter();
    renderMovies();

    if (
      state.selectedMovieId === movieId
    ) {
      updateModalFavoriteButton(movieId);
    }

    showToast(
      t(
        wasAdded
          ? "favoriteAdded"
          : "favoriteRemoved",
        { title: movie.title }
      )
    );
  }

  function refreshTranslatedUI() {
    applyInterfaceTranslations();
    renderFilterControls();
    updateFavoriteCounter();
    renderMovies();
    renderPlatformExperience();

    if (state.selectedMovieId !== null) {
      const selectedMovie =
        getMovieById(state.selectedMovieId);

      if (selectedMovie) {
        paintMovieModal(selectedMovie);
      }
    }
  }

  async function changeLanguage(locale) {
    if (!locale || locale === state.locale) {
      closeLanguageMenu();
      return;
    }

    const requestId =
      ++state.languageRequestId;

    state.catalogAbortController?.abort();
    state.catalogAbortController =
      new AbortController();

    const languageOption =
      getLanguageOption(locale);

    closeLanguageMenu();

    state.locale = locale;
    localStorage.setItem(
      TMDB_CONFIG.selectedLocaleKey,
      locale
    );

    state.query = "";
    state.genre = "all";
    state.sort = "popular";
    state.view = "all";
    elements.search.value = "";

    const immediate =
      getImmediateTranslations(locale);

    state.translations =
      immediate.translations;

    /*
     * RESPUESTA INMEDIATA:
     * El DOM cambia antes de esperar la red.
     */
    refreshTranslatedUI();
    updateActiveNavigation("all");

    elements.internationalButton.classList.add(
      "is-loading"
    );
    elements.internationalButton.setAttribute(
      "aria-busy",
      "true"
    );

    showToast(
      t("languageChanged", {
        language: languageOption.native
      })
    );

    /*
     * ASINCRONÍA REAL:
     * Las dos tareas arrancan al mismo tiempo, pero NO se espera a que
     * termine la traducción automática para mostrar el catálogo.
     *
     * 1. TMDB actualiza las películas apenas responde.
     * 2. La traducción remota continúa independientemente en segundo plano.
     */
    const catalogPromise =
      fetchMoviesFromTMDB(
        locale,
        state.catalogAbortController.signal
      );

    const translationPromise =
      immediate.isComplete
        ? null
        : getBackgroundTranslation(locale);

    if (translationPromise) {
      showToast(t("translatingBackground"));

      translationPromise
        .then((translations) => {
          if (
            requestId !== state.languageRequestId ||
            state.locale !== locale
          ) {
            return;
          }

          state.translations = translations;
          refreshTranslatedUI();
          showToast(t("translationReady"));
        })
        .catch((error) => {
          if (
            requestId !== state.languageRequestId ||
            state.locale !== locale
          ) {
            return;
          }

          console.warn(error.message);
          showToast(t("translationFailed"));
        });
    }

    try {
      const translatedMovies =
        await catalogPromise;

      if (
        requestId !== state.languageRequestId ||
        state.locale !== locale
      ) {
        return;
      }

      state.movies = translatedMovies;
      state.genreFilteredMovies =
        [...translatedMovies];
      genreFilterCache.clear();

      if (state.platformData) {
        state.platformData = {
          ...state.platformData,
          catalog: translatedMovies
        };
      }

      state.query = "";
      state.genre = "all";
      state.sort = "popular";
      state.view = "all";
      elements.search.value = "";

      renderFilterControls();
      updateActiveNavigation("all");
      renderMovies();

      showToast(
        t("catalogUpdated", {
          language: languageOption.native
        })
      );
    } catch (error) {
      if (error.name !== "AbortError") {
        console.warn(error.message);
        showToast(t("catalogLanguageFailed"));
      }
    } finally {
      if (
        requestId === state.languageRequestId
      ) {
        elements.internationalButton.classList.remove(
          "is-loading"
        );
        elements.internationalButton.removeAttribute(
          "aria-busy"
        );
      }
    }
  }

  exposeDiagnostics({
    reloadServices: () =>
      loadResilientPlatform({
        notify: true
      }),
    filterGenre: (genre) =>
      applyGenreFilter(genre),
    cacheStats: () =>
      genreFilterCache.stats(),
    clearTranslationCache: (locale) => {
      clearTranslationCache(locale);
      renderLanguageList(
        elements.languageSearch.value
      );
      return {
        cleared:
          locale ||
          `${TRANSLATION_CONFIG.cachePrefix}*`
      };
    }
  });

  console.info(t("diagnosticsReady"));
  console.info(
    "Escribe CineVoraDemo.help() para ver los comandos del screencast."
  );

  elements.grid.addEventListener(
    "pointermove",
    (event) => {
      const card =
        event.target.closest(".movie-card");

      if (
        !card ||
        !elements.grid.contains(card)
      ) {
        return;
      }

      const bounds =
        card.getBoundingClientRect();

      const x =
        ((event.clientX - bounds.left) /
          bounds.width) * 100;

      const y =
        ((event.clientY - bounds.top) /
          bounds.height) * 100;

      card.style.setProperty(
        "--glow-x",
        `${x.toFixed(1)}%`
      );

      card.style.setProperty(
        "--glow-y",
        `${y.toFixed(1)}%`
      );
    }
  );

  elements.grid.addEventListener(
    "pointerleave",
    () => {
      for (
        const card of
        elements.grid.querySelectorAll(".movie-card")
      ) {
        card.style.removeProperty("--glow-x");
        card.style.removeProperty("--glow-y");
      }
    }
  );

  elements.grid.addEventListener(
    "click",
    (event) => {
      const card =
        event.target.closest(".movie-card");

      if (
        !card ||
        !elements.grid.contains(card)
      ) {
        return;
      }

      const movieId =
        Number(card.dataset.movieId);

      const favoriteButton =
        event.target.closest(
          '[data-action="favorite"]'
        );

      if (favoriteButton) {
        event.stopPropagation();
        toggleFavorite(movieId);
        return;
      }

      const movie =
        getMovieById(movieId);

      if (movie) {
        openMovieModal(movie);
      }
    }
  );

  elements.grid.addEventListener(
    "keydown",
    (event) => {
      if (
        event.key !== "Enter" &&
        event.key !== " "
      ) {
        return;
      }

      if (
        event.target.closest(
          '[data-action="favorite"]'
        )
      ) {
        return;
      }

      const card =
        event.target.closest(".movie-card");

      if (!card) return;

      event.preventDefault();

      const movie =
        getMovieById(
          Number(card.dataset.movieId)
        );

      if (movie) {
        openMovieModal(movie);
      }
    }
  );

  elements.search.addEventListener(
    "input",
    (event) => {
      state.query = event.target.value;
      renderMovies();
    }
  );

  elements.genreFilter.addEventListener(
    "change",
    async (event) => {
      await applyGenreFilter(
        event.target.value
      );
    }
  );

  elements.sortFilter.addEventListener(
    "change",
    (event) => {
      state.sort = event.target.value;
      state.view =
        state.view === "favorites"
          ? "favorites"
          : "all";

      updateActiveNavigation(state.view);
      renderMovies();
    }
  );

  elements.genreChips.addEventListener(
    "click",
    async (event) => {
      const chip =
        event.target.closest("[data-genre]");

      if (!chip) return;

      await applyGenreFilter(
        chip.dataset.genre
      );
    }
  );

  elements.reloadServicesButton.addEventListener(
    "click",
    async () => {
      await loadResilientPlatform({
        notify: true
      });
    }
  );

  elements.resetFilters.addEventListener(
    "click",
    resetFilters
  );

  elements.emptyReset.addEventListener(
    "click",
    resetFilters
  );

  for (const link of elements.navLinks) {
    link.addEventListener("click", () => {
      setView(link.dataset.view);
      elements.navMenu.classList.remove(
        "is-open"
      );
      elements.navToggle.setAttribute(
        "aria-expanded",
        "false"
      );
      elements.navToggle.setAttribute(
        "aria-label",
        t("openMenu")
      );
    });
  }

  elements.navToggle.addEventListener(
    "click",
    () => {
      const willOpen =
        !elements.navMenu.classList.contains(
          "is-open"
        );

      elements.navMenu.classList.toggle(
        "is-open",
        willOpen
      );

      elements.navToggle.setAttribute(
        "aria-expanded",
        String(willOpen)
      );

      elements.navToggle.setAttribute(
        "aria-label",
        willOpen
          ? t("closeMenu")
          : t("openMenu")
      );
    }
  );

  elements.surpriseButton.addEventListener(
    "click",
    () => {
      if (!state.movies.length) return;

      const randomIndex =
        Math.floor(
          Math.random() *
          state.movies.length
        );

      openMovieModal(
        state.movies[randomIndex]
      );
    }
  );

  elements.modal.addEventListener(
    "click",
    (event) => {
      if (
        event.target.closest(
          "[data-close-modal]"
        )
      ) {
        closeMovieModal();
      }
    }
  );

  elements.modalFavorite.addEventListener(
    "click",
    () => {
      if (
        state.selectedMovieId !== null
      ) {
        toggleFavorite(
          state.selectedMovieId
        );
      }
    }
  );

  elements.internationalButton.addEventListener(
    "click",
    (event) => {
      event.stopPropagation();
      toggleLanguageMenu();
    }
  );

  elements.languageMenu.addEventListener(
    "click",
    (event) => {
      event.stopPropagation();
    }
  );

  elements.languageMenuClose.addEventListener(
    "click",
    closeLanguageMenu
  );

  elements.languageSearch.addEventListener(
    "input",
    (event) => {
      renderLanguageList(
        event.target.value
      );
    }
  );

  elements.languageList.addEventListener(
    "click",
    (event) => {
      const option =
        event.target.closest(
          "[data-locale]"
        );

      if (!option) return;

      changeLanguage(
        option.dataset.locale
      );
    }
  );

  document.addEventListener("click", (event) => {
    if (
      !elements.languagePicker.contains(
        event.target
      )
    ) {
      closeLanguageMenu();
    }
  });

  document.addEventListener(
    "keydown",
    (event) => {
      if (
        event.key === "Escape" &&
        !elements.languageMenu.hidden
      ) {
        closeLanguageMenu();
        elements.internationalButton.focus();
        return;
      }

      if (
        event.key === "Escape" &&
        elements.modal.classList.contains(
          "is-open"
        )
      ) {
        closeMovieModal();
      }
    }
  );

  window.addEventListener(
    "scroll",
    () => {
      elements.header.classList.toggle(
        "is-scrolled",
        window.scrollY > 10
      );
    },
    { passive: true }
  );

  async function initializeApp() {
    const immediate =
      getImmediateTranslations(
        state.locale
      );

    state.translations =
      immediate.translations;

    applyInterfaceTranslations();
    renderLanguageList("");

    elements.loading.hidden = false;
    elements.grid.hidden = true;
    elements.grid.setAttribute(
      "aria-busy",
      "true"
    );

    /*
     * Si no existe una traducción local o almacenada,
     * se inicia en segundo plano sin bloquear el catálogo.
     */
    if (!immediate.isComplete) {
      getBackgroundTranslation(state.locale)
        .then((translations) => {
          if (
            getBaseLanguage(state.locale) ===
            getBaseLanguage(storedLocale)
          ) {
            state.translations = translations;
            refreshTranslatedUI();
          }
        })
        .catch((error) => {
          console.warn(error.message);
        });
    }

    try {
      await loadResilientPlatform({
        notify: false
      });
    } catch (error) {
      console.error(error);
      elements.resultsSummary.textContent =
        error.message;
      elements.empty.hidden = false;
    } finally {
      elements.loading.hidden = true;

      if (state.movies.length > 0) {
        elements.grid.hidden = false;
      }
    }
  }

  initializeApp();
