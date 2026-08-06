# CineVora - Laboratorio 4

CineVora es una aplicación cinematográfica frontend con HTML, CSS, ECMAScript Modules y TypeScript estricto. La aplicación se compila desde `src/` hacia `dist/` y el HTML ejecuta únicamente el JavaScript compilado.

```html
<script type="module" src="./dist/app.js"></script>
```

## Arquitectura Real

`src/app.ts` es el punto de entrada real. Desde ahí se inicializa la aplicación, se crea el `DataCatalogManager<Movie>`, se carga el catálogo, se registran eventos, se renderiza la UI y se exponen diagnósticos en `window.CineVoraDemo`.

```text
src/
  app.ts
  config/
  diagnostics/
  dtos/
  mappers/
  models/
  repositories/
  services/
  types/
  ui/
  utils/
```

No hay lógica fuente propia en JavaScript fuera de `dist/`. Los módulos legacy fueron migrados a TypeScript:

- `src/services/movie-filter-cache.service.ts`
- `src/services/platform-orchestrator.service.ts`
- `src/diagnostics/cinevora-diagnostics.ts`
- `src/ui/resilience-renderer.ts`

## Tarea 4

La Tarea 4 implementa el patrón Generic Repository mediante:

```ts
DataCatalogManager<T extends { id: string | number }>
```

La fuente principal del catálogo es `DataCatalogManager<Movie>`. El estado visual conserva búsqueda, género, ordenamiento, vista, selección y estados de UI; no existe `state.movies` como segunda fuente de verdad.

## Utility Types

- `Partial<T>`: DTOs incompletos y payloads corruptos.
- `Pick<T, K>`: `MovieCardViewModel`, usado por el renderizador de tarjetas.
- `Omit<T, K>`: parches de actualización que protegen `id` y `contentType`.

## Diagnósticos

En consola del navegador:

```js
CineVoraDemo.repositoryDemo()
CineVoraDemo.corruptPayloadDemo()
CineVoraDemo.repositoryStats()
CineVoraDemo.forceFailure("reviews")
await CineVoraDemo.reloadServices()
await CineVoraDemo.filterGenre("Acción")
await CineVoraDemo.filterGenre("Acción")
CineVoraDemo.cacheStats()
```

## Instalación

```bash
npm install
```

## Compilación y Verificación

```bash
npm run typecheck
npm run build
npm run verify
npx tsc -p tsconfig.json --noEmit
```

## Ejecución por HTTP

```bash
python -m http.server 4174
```

Luego abrir:

```text
http://127.0.0.1:4174/
```

No se recomienda `file://` porque la aplicación usa módulos ESM.
