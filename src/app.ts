import { exposeDiagnostics } from "./diagnostics/cinevora-diagnostics.js";
import { runCorruptPayloadDemo, runRepositoryDemo } from "./diagnostics/repository-demo.js";
import { parseTmdbGenreResponse, parseTmdbPopularResponse, toMovieCardViewModel } from "./mappers/movie.mapper.js";
import type { Movie, MovieCardViewModel } from "./models/movie.model.js";
import type { Promotion } from "./models/promotion.model.js";
import type { Review } from "./models/review.model.js";
import { DataCatalogManager } from "./repositories/data-catalog-manager.js";
import { createAsyncMovieFilter } from "./services/movie-filter-cache.service.js";
import {
  createPlatformServices,
  orchestratePlatformServices,
  type ServiceName
} from "./services/platform-orchestrator.service.js";
import {
  renderCacheFeedback,
  renderPromotion,
  renderReviews,
  renderServiceStatuses,
  setServicesLoading
} from "./ui/resilience-renderer.js";
import { getErrorMessage } from "./utils/error.utils.js";

type ViewMode = "all" | "newest" | "top" | "favorites";
type SortMode = "popular" | "rating-desc" | "year-desc" | "year-asc" | "title-asc";
type Translator = (key: string, replacements?: Readonly<Record<string, string | number>>) => string;

interface RuntimeMovie extends Movie {
  readonly tmdbId: number | null;
  readonly source: "tmdb" | "static";
  readonly duration: string;
  readonly language: string;
  readonly poster: string;
  readonly synopsis: string;
  readonly detailsLoaded: boolean;
  readonly detailsLocale: string | null;
}

interface LanguageOption {
  readonly locale: string;
  readonly code: string;
  readonly native: string;
  readonly name: string;
}

interface AppState {
  query: string;
  genre: string;
  sort: SortMode;
  view: ViewMode;
  selectedMovieId: RuntimeMovie["id"] | null;
  lastFocusedElement: Element | null;
  locale: string;
  translations: Readonly<Record<string, string>>;
  catalogAbortController: AbortController | null;
  genreFilteredMovies: readonly RuntimeMovie[];
  filterRequestId: number;
}

const TMDB_CONFIG = Object.freeze({
  enabled: true,
  tokenStorageKey: "cinevora_tmdb_read_access_token",
  selectedLocaleKey: "cinevora_selected_locale_fast",
  popularBaseUrl: "https://api.themoviedb.org/3/movie/popular",
  genreBaseUrl: "https://api.themoviedb.org/3/genre/movie/list",
  movieDetailsBaseUrl: "https://api.themoviedb.org/3/movie",
  imageBaseUrl: "https://image.tmdb.org/t/p/w500"
});

const UI_ES: Readonly<Record<string, string>> = Object.freeze({
  pageTitle: "CinéVora | Descubre tu próxima película",
  metaDescription: "CinéVora: catálogo internacional, moderno y responsivo para descubrir películas.",
  skipLink: "Saltar al catálogo",
  mainNavigation: "Navegación principal",
  brandHome: "CinéVora, volver al inicio",
  openMenu: "Abrir menú",
  closeMenu: "Cerrar menú",
  navHome: "Inicio",
  navNew: "Estrenos",
  navTop: "Mejor valoradas",
  navFavorites: "Favoritos",
  international: "Internacional",
  profile: "Perfil de demostración",
  heroEyebrow: "Tu próxima historia comienza aquí",
  heroTitleLine1: "Explora. Descubre.",
  heroTitleLine2: "Vive el cine.",
  heroCopy: "Encuentra películas por género, año o valoración y guarda tus favoritas durante la sesión.",
  exploreCatalog: "Explorar catálogo",
  surprise: "Sorpréndeme",
  movies: "Películas",
  genres: "Géneros",
  catalogEyebrow: "Catálogo seleccionado",
  catalogTitle: "Películas populares",
  preparingCatalog: "Preparando catálogo...",
  searchPlaceholder: "Buscar por título, género o director...",
  allGenres: "Todos los géneros",
  sortFeatured: "Ordenar: Destacadas",
  sortRating: "Mejor valoración",
  sortNewest: "Más recientes",
  sortOldest: "Más antiguas",
  sortTitle: "Título A-Z",
  clearFilters: "Limpiar filtros",
  all: "Todos",
  loadingCatalog: "Consultando el catálogo de CinéVora...",
  simulatedLatency: "Simulando latencia de red",
  emptyTitle: "No encontramos coincidencias",
  emptyCopy: "Prueba con otro título, género o criterio de ordenamiento.",
  showAllMovies: "Ver todas las películas",
  footerProject: "Proyecto demostrativo de manipulación del DOM, eventos, clausuras y asincronía.",
  footerApi: "Este producto utiliza la API de TMDB, pero no está respaldado ni certificado por TMDB.",
  closeDetails: "Cerrar detalles",
  director: "Dirección",
  language: "Idioma",
  addFavorite: "Agregar a favoritos",
  removeFavorite: "Quitar de favoritos",
  close: "Cerrar",
  languageMenuTitle: "Selecciona un idioma",
  languageMenuHint: "La interfaz responde inmediatamente. El catálogo se actualiza de forma asíncrona.",
  languageSearchPlaceholder: "Buscar idioma...",
  noLanguages: "No se encontraron idiomas.",
  viewDetails: "Ver detalles",
  posterOf: "Póster de {title}",
  detailsOf: "Ver detalles de {title}",
  ratingOf: "Valoración {rating} de 10",
  addMovieFavorite: "Agregar {title} a favoritos",
  removeMovieFavorite: "Quitar {title} de favoritos",
  noDate: "Sin fecha",
  noGenre: "Sin género",
  oneMovieResult: "{count} película mostrada de {total}",
  manyMovieResults: "{count} películas mostradas de {total}",
  oneFavorite: "{count} favorito",
  manyFavorites: "{count} favoritos",
  favoriteAdded: "{title} se agregó a tus favoritos.",
  favoriteRemoved: "{title} se quitó de tus favoritos.",
  loadingDetails: "Cargando detalles...",
  durationUnavailable: "Duración no disponible",
  directorUnavailable: "Dirección no disponible",
  unavailable: "No disponible",
  noSynopsis: "Sin sinopsis disponible.",
  apiDisabled: "La integración de TMDB está desactivada.",
  tokenMissing: "No se ingresó el token de acceso de lectura de TMDB.",
  apiStatus: "TMDB respondió con estado {status}.",
  tokenRejected: "TMDB rechazó el token configurado.",
  staticFallback: "La página continuará con películas estáticas de respaldo.",
  tokenExpired: "El token de TMDB dejó de ser válido.",
  detailsStatus: "No se pudieron cargar los detalles ({status}).",
  languageChanged: "Idioma cambiado a {language}.",
  catalogUpdated: "El catálogo se actualizó en {language}.",
  catalogLanguageFailed: "No se pudo actualizar el catálogo. Se conservan las películas actuales.",
  resilienceEyebrow: "Laboratorio de resiliencia",
  resilienceTitle: "Servicios asíncronos",
  resilienceCopy: "Catálogo, reseñas y promociones se orquestan en paralelo con degradación controlada.",
  reloadServices: "Recargar servicios",
  serviceCatalog: "Catálogo de películas",
  serviceReviews: "Reseñas de usuarios",
  servicePromotions: "Anuncios promocionales",
  serviceLoading: "Consultando...",
  serviceAvailable: "Disponible",
  serviceUnavailable: "No disponible",
  reviewsTitle: "Reseñas recientes",
  reviewsUnavailable: "Las reseñas están temporalmente fuera de servicio.",
  promotionUnavailable: "No hay promociones disponibles en este momento.",
  promotionEyebrow: "Selección de la semana",
  promotionTitle: "Maratón de ciencia ficción",
  promotionCopy: "Explora historias que desafían el tiempo, el espacio y la percepción.",
  promotionTargetGenre: "Ciencia ficción",
  reviewAuthor1: "Lucía",
  reviewAuthor2: "Daniel",
  reviewAuthor3: "Sofía",
  reviewComment1: "La selección tiene variedad y el filtrado responde con rapidez.",
  reviewComment2: "La navegación es clara y el modo internacional resulta práctico.",
  reviewComment3: "El catálogo continúa disponible incluso cuando falla un servicio secundario.",
  cacheReady: "Caché privado de géneros preparado.",
  cacheHit: "CACHE HIT: {genre} se obtuvo inmediatamente en {duration} ms.",
  cacheMiss: "CACHE MISS: {genre} se calculó de forma asíncrona en {duration} ms.",
  cacheAll: "Todos los géneros",
  reloadCompleted: "Orquestación finalizada: {fulfilled} servicios disponibles y {rejected} degradados.",
  reloadFailed: "No fue posible cargar el catálogo principal.",
  reviewScore: "{score}/5",
  promoButton: "Explorar catálogo",
  diagnosticsReady: "Diagnóstico disponible en window.CineVoraDemo."
});

const UI_EN: Readonly<Record<string, string>> = Object.freeze({
  ...UI_ES,
  navHome: "Home",
  navNew: "New releases",
  navTop: "Top rated",
  navFavorites: "Favorites",
  international: "International",
  catalogTitle: "Popular movies",
  allGenres: "All genres",
  clearFilters: "Clear filters",
  addFavorite: "Add to favorites",
  removeFavorite: "Remove from favorites",
  close: "Close",
  serviceAvailable: "Available",
  serviceUnavailable: "Unavailable",
  cacheHit: "CACHE HIT: {genre} returned in {duration} ms.",
  cacheMiss: "CACHE MISS: {genre} calculated in {duration} ms."
});

const LOCAL_UI: Readonly<Record<string, Readonly<Record<string, string>>>> = Object.freeze({
  es: UI_ES,
  en: UI_EN
});

const LANGUAGE_OPTIONS: readonly LanguageOption[] = Object.freeze([
  { locale: "es-ES", code: "ES", native: "Español", name: "Español" },
  { locale: "en-US", code: "EN", native: "English", name: "Inglés" }
]);

const STATIC_MOVIES: readonly RuntimeMovie[] = Object.freeze([
  {
    id: 1,
    contentType: "movie",
    title: "Dune: Parte Dos",
    description: "Paul Atreides se une a Chani y a los Fremen mientras busca venganza.",
    year: 2024,
    genres: ["Ciencia ficción", "Aventura"],
    rating: 8.5,
    posterUrl: "https://image.tmdb.org/t/p/w500/1pdfLvkbY9ohJlCjQH2CZjjYVvJ.jpg",
    originalLanguage: "EN",
    popularity: 100,
    durationMinutes: 166,
    director: "Denis Villeneuve",
    tmdbId: null,
    source: "static",
    duration: "2 h 46 min",
    language: "Inglés",
    poster: "https://image.tmdb.org/t/p/w500/1pdfLvkbY9ohJlCjQH2CZjjYVvJ.jpg",
    synopsis: "Paul Atreides se une a Chani y a los Fremen mientras busca venganza.",
    detailsLoaded: true,
    detailsLocale: "es-ES"
  },
  {
    id: 2,
    contentType: "movie",
    title: "Oppenheimer",
    description: "El físico J. Robert Oppenheimer lidera el Proyecto Manhattan.",
    year: 2023,
    genres: ["Drama", "Historia"],
    rating: 8.1,
    posterUrl: "https://image.tmdb.org/t/p/w500/8Gxv8gSFCU0XGDykEGv7zR1n2ua.jpg",
    originalLanguage: "EN",
    popularity: 96,
    durationMinutes: 180,
    director: "Christopher Nolan",
    tmdbId: null,
    source: "static",
    duration: "3 h",
    language: "Inglés",
    poster: "https://image.tmdb.org/t/p/w500/8Gxv8gSFCU0XGDykEGv7zR1n2ua.jpg",
    synopsis: "El físico J. Robert Oppenheimer lidera el Proyecto Manhattan.",
    detailsLoaded: true,
    detailsLocale: "es-ES"
  },
  {
    id: 3,
    contentType: "movie",
    title: "Interstellar",
    description: "Un grupo de exploradores viaja a través de un agujero de gusano.",
    year: 2014,
    genres: ["Ciencia ficción", "Drama"],
    rating: 8.7,
    posterUrl: "https://image.tmdb.org/t/p/w500/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg",
    originalLanguage: "EN",
    popularity: 99,
    durationMinutes: 169,
    director: "Christopher Nolan",
    tmdbId: null,
    source: "static",
    duration: "2 h 49 min",
    language: "Inglés",
    poster: "https://image.tmdb.org/t/p/w500/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg",
    synopsis: "Un grupo de exploradores viaja a través de un agujero de gusano.",
    detailsLoaded: true,
    detailsLocale: "es-ES"
  },
  {
    id: 4,
    contentType: "movie",
    title: "Spider-Man: Cruzando el Multiverso",
    description: "Miles Morales atraviesa el multiverso.",
    year: 2023,
    genres: ["Animación", "Aventura", "Acción"],
    rating: 8.6,
    posterUrl: "https://image.tmdb.org/t/p/w500/8Vt6mWEReuy4Of61Lnj5Xj704m8.jpg",
    originalLanguage: "EN",
    popularity: 95,
    durationMinutes: 140,
    director: "Joaquim Dos Santos",
    tmdbId: null,
    source: "static",
    duration: "2 h 20 min",
    language: "Inglés",
    poster: "https://image.tmdb.org/t/p/w500/8Vt6mWEReuy4Of61Lnj5Xj704m8.jpg",
    synopsis: "Miles Morales atraviesa el multiverso.",
    detailsLoaded: true,
    detailsLocale: "es-ES"
  }
]);

function byId<T extends HTMLElement>(id: string, constructor: { new(): T }): T {
  const element = document.querySelector(`#${id}`);
  if (!(element instanceof constructor)) {
    throw new Error(`No se encontró el elemento requerido #${id}.`);
  }
  return element;
}

function query<T extends Element>(selector: string, constructor: { new(): T }): T {
  const element = document.querySelector(selector);
  if (!(element instanceof constructor)) {
    throw new Error(`No se encontró el selector requerido ${selector}.`);
  }
  return element;
}

const elements = Object.freeze({
  header: query(".site-header", HTMLElement),
  metaDescription: byId("meta-description", HTMLMetaElement),
  skipLink: byId("skip-link", HTMLAnchorElement),
  mainNavigation: byId("main-navigation", HTMLElement),
  brandLink: byId("brand-link", HTMLAnchorElement),
  profileButton: byId("profile-button", HTMLButtonElement),
  grid: byId("movie-grid", HTMLDivElement),
  loading: byId("loading-state", HTMLDivElement),
  empty: byId("empty-state", HTMLDivElement),
  emptyReset: byId("empty-reset", HTMLButtonElement),
  search: byId("search-input", HTMLInputElement),
  genreFilter: byId("genre-filter", HTMLSelectElement),
  sortFilter: byId("sort-filter", HTMLSelectElement),
  resetFilters: byId("reset-filters", HTMLButtonElement),
  toolbar: byId("catalog-toolbar", HTMLDivElement),
  genreChips: byId("genre-chips", HTMLDivElement),
  resultsSummary: byId("results-summary", HTMLParagraphElement),
  movieTotal: byId("movie-total", HTMLElement),
  genreTotal: byId("genre-total", HTMLElement),
  favoriteCount: byId("favorite-count", HTMLElement),
  navMenu: byId("main-menu", HTMLDivElement),
  navToggle: byId("nav-toggle", HTMLButtonElement),
  navLinks: [...document.querySelectorAll<HTMLButtonElement>("[data-view]")],
  surpriseButton: byId("surprise-button", HTMLButtonElement),
  modal: byId("movie-modal", HTMLDivElement),
  modalDialog: query(".modal__dialog", HTMLElement),
  modalPoster: byId("modal-poster", HTMLImageElement),
  modalRating: byId("modal-rating", HTMLElement),
  modalYear: byId("modal-year", HTMLElement),
  modalDuration: byId("modal-duration", HTMLElement),
  modalTitle: byId("modal-title", HTMLElement),
  modalGenres: byId("modal-genres", HTMLDivElement),
  modalSynopsis: byId("modal-synopsis", HTMLParagraphElement),
  modalDirector: byId("modal-director", HTMLElement),
  modalLanguage: byId("modal-language", HTMLElement),
  modalFavorite: byId("modal-favorite", HTMLButtonElement),
  languagePicker: byId("language-picker", HTMLDivElement),
  internationalButton: byId("international-button", HTMLButtonElement),
  internationalLabel: byId("international-label", HTMLElement),
  currentLanguageCode: byId("current-language-code", HTMLElement),
  languageMenu: byId("language-menu", HTMLElement),
  languageMenuClose: byId("language-menu-close", HTMLButtonElement),
  languageSearch: byId("language-search", HTMLInputElement),
  languageList: byId("language-list", HTMLDivElement),
  reloadServicesButton: byId("reload-services", HTMLButtonElement),
  cacheStatus: byId("cache-status", HTMLParagraphElement),
  reviewsContainer: byId("reviews-service-content", HTMLElement),
  promotionContainer: byId("promotion-service-content", HTMLElement),
  serviceCards: {
    catalog: document.querySelector<HTMLElement>('[data-service-card="catalog"]'),
    reviews: document.querySelector<HTMLElement>('[data-service-card="reviews"]'),
    promotions: document.querySelector<HTMLElement>('[data-service-card="promotions"]')
  },
  toast: byId("toast", HTMLDivElement)
});

const movieCatalog = new DataCatalogManager<RuntimeMovie>();
const favorites = new Set<RuntimeMovie["id"]>();
const genreFilterCache = createAsyncMovieFilter();

const state: AppState = {
  query: "",
  genre: "all",
  sort: "popular",
  view: "all",
  selectedMovieId: null,
  lastFocusedElement: null,
  locale: localStorage.getItem(TMDB_CONFIG.selectedLocaleKey) || "es-ES",
  translations: UI_ES,
  catalogAbortController: null,
  genreFilteredMovies: [],
  filterRequestId: 0
};

function t(key: string, replacements: Readonly<Record<string, string | number>> = {}): string {
  const template = state.translations[key] ?? UI_EN[key] ?? UI_ES[key] ?? key;
  return Object.entries(replacements).reduce(
    (text, [name, value]) => text.replaceAll(`{${name}}`, String(value)),
    template
  );
}

function getBaseLanguage(locale = state.locale): string {
  return locale.split("-")[0]?.toLowerCase() ?? "es";
}

function getLanguageOption(locale: string): LanguageOption {
  return LANGUAGE_OPTIONS.find((option) => option.locale === locale) ?? LANGUAGE_OPTIONS[0] ?? LANGUAGE_OPTIONS[0]!;
}

function normalizeText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .trim()
    .toLowerCase();
}

function getCatalogMovies(): readonly RuntimeMovie[] {
  return movieCatalog.getAll();
}

function replaceMovieCatalog(movies: readonly RuntimeMovie[]): readonly RuntimeMovie[] {
  movieCatalog.replaceAll(movies);
  return getCatalogMovies();
}

function getMovieById(movieId: RuntimeMovie["id"]): RuntimeMovie | undefined {
  return movieCatalog.getById(movieId);
}

function repositoryStats(): object {
  return Object.freeze({
    movies: movieCatalog.count(),
    visibleMovies: getVisibleMovies().length,
    renderedCards: elements.grid.querySelectorAll(".movie-card").length,
    ids: getCatalogMovies().map((movie) => movie.id)
  });
}

function getTMDBBearerToken(): string {
  return (localStorage.getItem(TMDB_CONFIG.tokenStorageKey) || "").replace(/^Bearer\s+/i, "").trim();
}

function createAuthorizedHeaders(): HeadersInit {
  const token = getTMDBBearerToken();
  if (!token) {
    throw new Error(t("tokenMissing"));
  }

  return { Authorization: `Bearer ${token}`, accept: "application/json" };
}

async function validateTMDBResponse(response: Response): Promise<void> {
  if (response.status === 401) {
    localStorage.removeItem(TMDB_CONFIG.tokenStorageKey);
    throw new Error(t("tokenRejected"));
  }

  if (!response.ok) {
    throw new Error(t("apiStatus", { status: response.status }));
  }
}

function toRuntimeMovie(movie: Movie, fallbackIndex: number): RuntimeMovie {
  const poster = movie.posterUrl ?? "";
  return {
    ...movie,
    tmdbId: typeof movie.id === "number" ? movie.id : null,
    source: "tmdb",
    duration: t("loadingDetails"),
    language: movie.originalLanguage,
    poster,
    synopsis: movie.description,
    detailsLoaded: false,
    detailsLocale: null,
    popularity: movie.popularity || 100 - fallbackIndex
  };
}

async function fetchMoviesFromTMDB(locale: string, signal?: AbortSignal): Promise<readonly RuntimeMovie[]> {
  if (!TMDB_CONFIG.enabled) {
    throw new Error(t("apiDisabled"));
  }

  const popularUrl = new URL(TMDB_CONFIG.popularBaseUrl);
  popularUrl.searchParams.set("language", locale);
  popularUrl.searchParams.set("page", "1");

  const genreUrl = new URL(TMDB_CONFIG.genreBaseUrl);
  genreUrl.searchParams.set("language", locale);

  const [popularResponse, genreResponse] = await Promise.all([
    fetch(popularUrl, { headers: createAuthorizedHeaders(), signal }),
    fetch(genreUrl, { headers: createAuthorizedHeaders(), signal })
  ]);

  await Promise.all([validateTMDBResponse(popularResponse), validateTMDBResponse(genreResponse)]);

  const [popularPayload, genrePayload]: [unknown, unknown] = await Promise.all([
    popularResponse.json(),
    genreResponse.json()
  ]);

  const popularData = parseTmdbPopularResponse(popularPayload);
  const genreData = parseTmdbGenreResponse(genrePayload);
  const genreMap = new Map(
    (genreData.genres ?? [])
      .filter((genre): genre is { id: number; name: string } => typeof genre.id === "number" && typeof genre.name === "string")
      .map((genre) => [genre.id, genre.name])
  );

  return (popularData.results ?? []).map((dto, index) => {
    const baseMovie = {
      ...toRuntimeMovie(
        {
          id: dto.id ?? index + 1,
          contentType: "movie",
          title: dto.title?.trim() || dto.original_title?.trim() || t("unavailable"),
          description: dto.overview?.trim() || t("noSynopsis"),
          year: dto.release_date ? Number(dto.release_date.slice(0, 4)) || null : null,
          genres: (dto.genre_ids ?? []).map((id) => genreMap.get(id)).filter((genre): genre is string => Boolean(genre)),
          rating: Number(dto.vote_average?.toFixed(1)) || 0,
          posterUrl: dto.poster_path ? `${TMDB_CONFIG.imageBaseUrl}${dto.poster_path}` : null,
          originalLanguage: dto.original_language?.toUpperCase() || "N/D",
          popularity: dto.popularity ?? 100 - index,
          durationMinutes: null,
          director: null
        },
        index
      ),
      tmdbId: dto.id ?? null
    };

    return baseMovie;
  });
}

async function obtainInitialMovies(): Promise<readonly RuntimeMovie[]> {
  try {
    return await fetchMoviesFromTMDB(state.locale);
  } catch (error) {
    console.warn(getErrorMessage(error));
    return STATIC_MOVIES;
  }
}

async function fetchMovieDetails(movie: RuntimeMovie): Promise<RuntimeMovie> {
  if (movie.source !== "tmdb" || movie.tmdbId === null || movie.detailsLoaded) {
    return movie;
  }

  try {
    const endpoint = new URL(`${TMDB_CONFIG.movieDetailsBaseUrl}/${movie.tmdbId}`);
    endpoint.searchParams.set("language", state.locale);
    endpoint.searchParams.set("append_to_response", "credits");
    const response = await fetch(endpoint, { headers: createAuthorizedHeaders() });
    await validateTMDBResponse(response);
    const details = await response.json() as unknown;

    if (typeof details !== "object" || details === null) {
      return movie;
    }

    const record = details as Record<string, unknown>;
    const runtime = typeof record.runtime === "number" && Number.isFinite(record.runtime) ? record.runtime : null;
    const duration = runtime ? `${Math.floor(runtime / 60)} h ${runtime % 60} min` : t("durationUnavailable");
    const next = {
      ...movie,
      duration,
      durationMinutes: runtime,
      detailsLoaded: true,
      detailsLocale: state.locale
    };

    const updated = movieCatalog.update(movie.id, {
      duration: next.duration,
      durationMinutes: next.durationMinutes,
      detailsLoaded: next.detailsLoaded,
      detailsLocale: next.detailsLocale
    });

    return updated ?? next;
  } catch (error) {
    console.warn(getErrorMessage(error));
    return movie;
  }
}

function createReviews(): readonly Review[] {
  return [
    { id: "review-1", author: t("reviewAuthor1"), score: 4.8, comment: t("reviewComment1") },
    { id: "review-2", author: t("reviewAuthor2"), score: 4.5, comment: t("reviewComment2") },
    { id: "review-3", author: t("reviewAuthor3"), score: 4.7, comment: t("reviewComment3") }
  ];
}

function createPromotion(): Promotion {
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
  reviewsFactory: createReviews,
  promotionFactory: createPromotion
});

function createFallbackPoster(title: string): string {
  const safeTitle = title.slice(0, 42);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="500" height="750" viewBox="0 0 500 750"><rect width="500" height="750" fill="#151c2b"/><text x="250" y="360" text-anchor="middle" fill="#ffca28" font-family="Arial" font-size="34" font-weight="700">${safeTitle}</text><text x="250" y="420" text-anchor="middle" fill="#9aa5b5" font-family="Arial" font-size="22">CINÉVORA</text></svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

function createMovieCard(movie: RuntimeMovie): HTMLElement {
  const cardViewModel: MovieCardViewModel = toMovieCardViewModel(movie);
  const article = document.createElement("article");
  article.className = "movie-card";
  article.dataset.movieId = String(cardViewModel.id);
  article.tabIndex = 0;
  article.setAttribute("role", "button");
  article.setAttribute("aria-label", t("detailsOf", { title: cardViewModel.title }));

  const posterWrap = document.createElement("div");
  posterWrap.className = "movie-card__poster-wrap";
  const poster = document.createElement("img");
  poster.className = "movie-card__poster";
  poster.src = cardViewModel.posterUrl ?? createFallbackPoster(cardViewModel.title);
  poster.alt = t("posterOf", { title: cardViewModel.title });
  poster.loading = "lazy";
  poster.decoding = "async";
  poster.addEventListener("error", () => {
    poster.src = createFallbackPoster(cardViewModel.title);
  }, { once: true });

  const rating = document.createElement("span");
  rating.className = "movie-card__rating";
  rating.textContent = `★ ${cardViewModel.rating.toFixed(1)}`;

  const favoriteButton = document.createElement("button");
  favoriteButton.className = `favorite-button${favorites.has(cardViewModel.id) ? " is-favorite" : ""}`;
  favoriteButton.type = "button";
  favoriteButton.dataset.action = "favorite";
  favoriteButton.textContent = favorites.has(cardViewModel.id) ? "♥" : "♡";

  const overlay = document.createElement("div");
  overlay.className = "movie-card__overlay";
  const detailsPill = document.createElement("span");
  detailsPill.className = "details-pill";
  detailsPill.textContent = t("viewDetails");
  overlay.append(detailsPill);
  posterWrap.append(poster, rating, favoriteButton, overlay);

  const body = document.createElement("div");
  body.className = "movie-card__body";
  const title = document.createElement("h3");
  title.className = "movie-card__title";
  title.textContent = cardViewModel.title;
  title.title = cardViewModel.title;
  const meta = document.createElement("p");
  meta.className = "movie-card__meta";
  const year = document.createElement("span");
  year.textContent = cardViewModel.year ? String(cardViewModel.year) : t("noDate");
  const genre = document.createElement("span");
  genre.textContent = cardViewModel.genres[0] ?? t("noGenre");
  meta.append(year, genre);
  body.append(title, meta);
  article.append(posterWrap, body);
  return article;
}

function getAllGenres(movies: readonly RuntimeMovie[]): readonly string[] {
  return [...new Set(movies.flatMap((movie) => movie.genres))].sort((a, b) => a.localeCompare(b, state.locale));
}

function getVisibleMovies(): readonly RuntimeMovie[] {
  const normalizedQuery = normalizeText(state.query);
  const source = state.genreFilteredMovies.length > 0 || state.genre !== "all"
    ? state.genreFilteredMovies
    : getCatalogMovies();

  const visible = source.filter((movie) => {
    const matchesFavorites = state.view !== "favorites" || favorites.has(movie.id);
    const searchable = normalizeText(`${movie.title} ${movie.genres.join(" ")} ${movie.director ?? ""} ${movie.year ?? ""}`);
    return matchesFavorites && (normalizedQuery === "" || searchable.includes(normalizedQuery));
  });

  return [...visible].sort((a, b) => {
    if (state.sort === "rating-desc") return b.rating - a.rating;
    if (state.sort === "year-desc") return (b.year ?? 0) - (a.year ?? 0);
    if (state.sort === "year-asc") return (a.year ?? 0) - (b.year ?? 0);
    if (state.sort === "title-asc") return a.title.localeCompare(b.title, state.locale);
    return b.popularity - a.popularity;
  });
}

function renderMovies(): void {
  const visibleMovies = getVisibleMovies();
  const fragment = document.createDocumentFragment();
  for (const movie of visibleMovies) {
    fragment.append(createMovieCard(movie));
  }

  elements.grid.replaceChildren(fragment);
  elements.grid.setAttribute("aria-busy", "false");
  elements.grid.hidden = visibleMovies.length === 0;
  elements.empty.hidden = visibleMovies.length > 0;
  elements.resultsSummary.textContent = t(visibleMovies.length === 1 ? "oneMovieResult" : "manyMovieResults", {
    count: visibleMovies.length,
    total: movieCatalog.count()
  });
}

function renderFilterControls(): void {
  const genres = getAllGenres(getCatalogMovies());
  elements.genreFilter.replaceChildren();
  const allOption = new Option(t("allGenres"), "all", false, state.genre === "all");
  elements.genreFilter.append(allOption);
  for (const genre of genres) {
    elements.genreFilter.append(new Option(genre, genre, false, genre === state.genre));
  }

  elements.sortFilter.replaceChildren(
    new Option(t("sortFeatured"), "popular", false, state.sort === "popular"),
    new Option(t("sortRating"), "rating-desc", false, state.sort === "rating-desc"),
    new Option(t("sortNewest"), "year-desc", false, state.sort === "year-desc"),
    new Option(t("sortOldest"), "year-asc", false, state.sort === "year-asc"),
    new Option(t("sortTitle"), "title-asc", false, state.sort === "title-asc")
  );

  const chips = document.createDocumentFragment();
  for (const genre of ["all", ...genres]) {
    const chip = document.createElement("button");
    chip.className = `genre-chip${genre === state.genre ? " is-active" : ""}`;
    chip.type = "button";
    chip.dataset.genre = genre;
    chip.textContent = genre === "all" ? t("all") : genre;
    chips.append(chip);
  }
  elements.genreChips.replaceChildren(chips);
  elements.movieTotal.textContent = String(movieCatalog.count());
  elements.genreTotal.textContent = String(genres.length);
}

async function applyGenreFilter(genre: string): Promise<object> {
  const requestId = state.filterRequestId + 1;
  state.filterRequestId = requestId;
  state.genre = genre;
  elements.grid.setAttribute("aria-busy", "true");
  const result = await genreFilterCache.filterByGenre(getCatalogMovies(), genre);
  if (requestId !== state.filterRequestId) return result;

  state.genreFilteredMovies = result.movies as readonly RuntimeMovie[];
  renderMovies();
  renderFilterControls();
  renderCacheFeedback(result, elements.cacheStatus, t);
  console.info(`[Caché de géneros] ${result.fromCache ? "HIT" : "MISS"}`, result);
  return result;
}

function resetFilters(): void {
  state.query = "";
  state.genre = "all";
  state.sort = "popular";
  state.view = "all";
  state.genreFilteredMovies = getCatalogMovies();
  elements.search.value = "";
  elements.cacheStatus.textContent = t("cacheReady");
  elements.cacheStatus.classList.remove("is-hit", "is-miss");
  renderFilterControls();
  renderMovies();
}

function paintMovieModal(movie: RuntimeMovie): void {
  elements.modalPoster.src = movie.poster || createFallbackPoster(movie.title);
  elements.modalPoster.alt = t("posterOf", { title: movie.title });
  elements.modalRating.textContent = `★ ${movie.rating.toFixed(1)}`;
  elements.modalYear.textContent = movie.year ? String(movie.year) : t("noDate");
  elements.modalDuration.textContent = movie.duration;
  elements.modalTitle.textContent = movie.title;
  elements.modalSynopsis.textContent = movie.synopsis;
  elements.modalDirector.textContent = movie.director ?? t("directorUnavailable");
  elements.modalLanguage.textContent = movie.language;
  elements.modalGenres.replaceChildren(...movie.genres.map((genre) => {
    const tag = document.createElement("span");
    tag.textContent = genre;
    return tag;
  }));
  elements.modalFavorite.setAttribute("aria-pressed", String(favorites.has(movie.id)));
  elements.modalFavorite.replaceChildren(favorites.has(movie.id) ? "♥ " : "♡ ", favorites.has(movie.id) ? t("removeFavorite") : t("addFavorite"));
}

async function openMovieModal(movie: RuntimeMovie): Promise<void> {
  state.selectedMovieId = movie.id;
  state.lastFocusedElement = document.activeElement;
  paintMovieModal(movie);
  elements.modal.classList.add("is-open");
  elements.modal.setAttribute("aria-hidden", "false");
  document.body.classList.add("modal-open");
  window.setTimeout(() => elements.modalDialog.focus(), 0);
  const updated = await fetchMovieDetails(movie);
  if (state.selectedMovieId === updated.id) {
    paintMovieModal(updated);
  }
}

function closeMovieModal(): void {
  elements.modal.classList.remove("is-open");
  elements.modal.setAttribute("aria-hidden", "true");
  document.body.classList.remove("modal-open");
  if (state.lastFocusedElement instanceof HTMLElement) {
    state.lastFocusedElement.focus();
  }
  state.selectedMovieId = null;
}

function updateFavoriteCounter(): void {
  const count = favorites.size;
  elements.favoriteCount.textContent = String(count);
  elements.favoriteCount.setAttribute("aria-label", t(count === 1 ? "oneFavorite" : "manyFavorites", { count }));
}

function toggleFavorite(movieId: RuntimeMovie["id"]): void {
  const movie = getMovieById(movieId);
  if (!movie) return;
  if (favorites.has(movieId)) {
    favorites.delete(movieId);
  } else {
    favorites.add(movieId);
  }
  updateFavoriteCounter();
  renderMovies();
  if (state.selectedMovieId === movieId) {
    paintMovieModal(movie);
  }
}

function renderLanguageList(filter: string): void {
  const normalized = normalizeText(filter);
  const fragment = document.createDocumentFragment();
  for (const option of LANGUAGE_OPTIONS.filter((item) => normalizeText(`${item.native} ${item.name}`).includes(normalized))) {
    const button = document.createElement("button");
    button.className = `language-option${option.locale === state.locale ? " is-active" : ""}`;
    button.type = "button";
    button.dataset.locale = option.locale;
    button.setAttribute("role", "menuitem");
    button.textContent = `${option.native} - ${option.name}`;
    fragment.append(button);
  }
  elements.languageList.replaceChildren(fragment);
}

function applyInterfaceTranslations(): void {
  document.title = t("pageTitle");
  elements.metaDescription.content = t("metaDescription");
  elements.skipLink.textContent = t("skipLink");
  elements.mainNavigation.setAttribute("aria-label", t("mainNavigation"));
  elements.brandLink.setAttribute("aria-label", t("brandHome"));
  elements.profileButton.setAttribute("aria-label", t("profile"));
  elements.internationalLabel.textContent = t("international");
  elements.currentLanguageCode.textContent = getLanguageOption(state.locale).code;
  const textMap: Readonly<Record<string, string>> = {
    "nav-home-label": "navHome",
    "nav-new-label": "navNew",
    "nav-top-label": "navTop",
    "nav-favorites-label": "navFavorites",
    "hero-eyebrow": "heroEyebrow",
    "hero-title-line-1": "heroTitleLine1",
    "hero-title-line-2": "heroTitleLine2",
    "hero-copy": "heroCopy",
    "explore-label": "exploreCatalog",
    "surprise-label": "surprise",
    "movies-stat-label": "movies",
    "genres-stat-label": "genres",
    "catalog-eyebrow": "catalogEyebrow",
    "catalog-title": "catalogTitle",
    "reset-filters": "clearFilters",
    "loading-title": "loadingCatalog",
    "loading-subtitle": "simulatedLatency",
    "empty-title": "emptyTitle",
    "empty-copy": "emptyCopy",
    "empty-reset-label": "showAllMovies",
    "footer-project": "footerProject",
    "footer-api": "footerApi",
    "modal-director-label": "director",
    "modal-language-label": "language",
    "modal-close-label": "close",
    "language-menu-title": "languageMenuTitle",
    "language-menu-hint": "languageMenuHint",
    "resilience-eyebrow": "resilienceEyebrow",
    "resilience-title": "resilienceTitle",
    "resilience-copy": "resilienceCopy",
    "reload-services-label": "reloadServices",
    "service-catalog-label": "serviceCatalog",
    "service-reviews-label": "serviceReviews",
    "service-promotions-label": "servicePromotions"
  };
  for (const [id, key] of Object.entries(textMap)) {
    const element = document.querySelector(`#${id}`);
    if (element) element.textContent = t(key);
  }
  elements.search.placeholder = t("searchPlaceholder");
  elements.languageSearch.placeholder = t("languageSearchPlaceholder");
}

async function changeLanguage(locale: string): Promise<void> {
  state.locale = locale;
  state.translations = LOCAL_UI[getBaseLanguage(locale)] ?? UI_EN;
  localStorage.setItem(TMDB_CONFIG.selectedLocaleKey, locale);
  applyInterfaceTranslations();
  renderLanguageList("");
  try {
    state.catalogAbortController?.abort();
    state.catalogAbortController = new AbortController();
    const movies = await fetchMoviesFromTMDB(locale, state.catalogAbortController.signal);
    replaceMovieCatalog(movies);
    state.genreFilteredMovies = getCatalogMovies();
    genreFilterCache.clear();
    renderFilterControls();
    renderMovies();
  } catch (error) {
    console.warn(getErrorMessage(error));
  }
}

async function loadResilientPlatform(): Promise<object> {
  setServicesLoading(elements.serviceCards, t);
  elements.reloadServicesButton.disabled = true;
  elements.reloadServicesButton.setAttribute("aria-busy", "true");
  try {
    const data = await orchestratePlatformServices(platformServices);
    replaceMovieCatalog(data.catalog as readonly RuntimeMovie[]);
    state.genreFilteredMovies = getCatalogMovies();
    genreFilterCache.clear();
    renderServiceStatuses(data.statuses, elements.serviceCards, t);
    renderReviews(data.reviews, elements.reviewsContainer, t);
    renderPromotion(data.promotion, elements.promotionContainer, t, () => {
      document.querySelector("#catalogo")?.scrollIntoView({ behavior: "smooth" });
    });
    renderFilterControls();
    renderMovies();
    return data.summary;
  } finally {
    elements.reloadServicesButton.disabled = false;
    elements.reloadServicesButton.removeAttribute("aria-busy");
  }
}

function registerEvents(): void {
  elements.search.addEventListener("input", () => {
    state.query = elements.search.value;
    renderMovies();
  });
  elements.genreFilter.addEventListener("change", () => {
    void applyGenreFilter(elements.genreFilter.value);
  });
  elements.sortFilter.addEventListener("change", () => {
    state.sort = elements.sortFilter.value as SortMode;
    renderMovies();
  });
  elements.genreChips.addEventListener("click", (event) => {
    const target = event.target instanceof Element ? event.target.closest<HTMLElement>("[data-genre]") : null;
    if (target?.dataset.genre) void applyGenreFilter(target.dataset.genre);
  });
  elements.grid.addEventListener("click", (event) => {
    const target = event.target instanceof Element ? event.target : null;
    const card = target?.closest<HTMLElement>(".movie-card");
    if (!card?.dataset.movieId) return;
    const id = Number.isNaN(Number(card.dataset.movieId)) ? card.dataset.movieId : Number(card.dataset.movieId);
    if (target?.closest('[data-action="favorite"]')) {
      toggleFavorite(id);
      return;
    }
    const movie = getMovieById(id);
    if (movie) void openMovieModal(movie);
  });
  elements.grid.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    const target = event.target instanceof Element ? event.target.closest<HTMLElement>(".movie-card") : null;
    if (!target?.dataset.movieId) return;
    event.preventDefault();
    const id = Number.isNaN(Number(target.dataset.movieId)) ? target.dataset.movieId : Number(target.dataset.movieId);
    const movie = getMovieById(id);
    if (movie) void openMovieModal(movie);
  });
  elements.resetFilters.addEventListener("click", resetFilters);
  elements.emptyReset.addEventListener("click", resetFilters);
  elements.reloadServicesButton.addEventListener("click", () => {
    void loadResilientPlatform();
  });
  elements.navToggle.addEventListener("click", () => {
    const willOpen = !elements.navMenu.classList.contains("is-open");
    elements.navMenu.classList.toggle("is-open", willOpen);
    elements.navToggle.setAttribute("aria-expanded", String(willOpen));
  });
  for (const link of elements.navLinks) {
    link.addEventListener("click", () => {
      state.view = (link.dataset.view as ViewMode | undefined) ?? "all";
      if (state.view === "newest") state.sort = "year-desc";
      if (state.view === "top") state.sort = "rating-desc";
      renderFilterControls();
      renderMovies();
    });
  }
  elements.surpriseButton.addEventListener("click", () => {
    const movies = getCatalogMovies();
    const movie = movies[Math.floor(Math.random() * movies.length)];
    if (movie) void openMovieModal(movie);
  });
  elements.modal.addEventListener("click", (event) => {
    if (event.target instanceof Element && event.target.closest("[data-close-modal]")) closeMovieModal();
  });
  elements.modalFavorite.addEventListener("click", () => {
    if (state.selectedMovieId !== null) toggleFavorite(state.selectedMovieId);
  });
  elements.internationalButton.addEventListener("click", (event) => {
    event.stopPropagation();
    elements.languageMenu.hidden = !elements.languageMenu.hidden;
    renderLanguageList("");
  });
  elements.languageMenuClose.addEventListener("click", () => {
    elements.languageMenu.hidden = true;
  });
  elements.languageSearch.addEventListener("input", () => {
    renderLanguageList(elements.languageSearch.value);
  });
  elements.languageList.addEventListener("click", (event) => {
    const option = event.target instanceof Element ? event.target.closest<HTMLElement>("[data-locale]") : null;
    if (option?.dataset.locale) void changeLanguage(option.dataset.locale);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && elements.modal.classList.contains("is-open")) closeMovieModal();
    if (event.key === "Escape") elements.languageMenu.hidden = true;
  });
  window.addEventListener("scroll", () => {
    elements.header.classList.toggle("is-scrolled", window.scrollY > 10);
  }, { passive: true });
}

async function initializeApp(): Promise<void> {
  state.translations = LOCAL_UI[getBaseLanguage(state.locale)] ?? UI_ES;
  applyInterfaceTranslations();
  renderLanguageList("");
  registerEvents();
  exposeDiagnostics({
    reloadServices: loadResilientPlatform,
    filterGenre: applyGenreFilter,
    cacheStats: () => genreFilterCache.stats(),
    repositoryDemo: runRepositoryDemo,
    corruptPayloadDemo: runCorruptPayloadDemo,
    repositoryStats
  });
  elements.loading.hidden = false;
  elements.grid.hidden = true;
  try {
    await loadResilientPlatform();
  } catch (error) {
    elements.resultsSummary.textContent = getErrorMessage(error);
    elements.empty.hidden = false;
  } finally {
    elements.loading.hidden = true;
    elements.grid.hidden = movieCatalog.count() === 0;
  }
  updateFavoriteCounter();
  console.info(t("diagnosticsReady"));
}

void initializeApp();

export { DataCatalogManager, runCorruptPayloadDemo, runRepositoryDemo };
