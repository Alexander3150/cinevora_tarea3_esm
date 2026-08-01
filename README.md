# CineVora - Laboratorio 4

Migracion de CineVora a una base TypeScript estricta con arquitectura modular ESM, capas separadas y compilacion a `dist`.

## Scripts

```bash
npm install
npm run typecheck
npm run build
npm run watch
```

Para probar la pagina:

```bash
npx serve .
```

La entrada del navegador es `index.html`, que carga `./dist/main.js`.

Para que los modulos ESM y las llamadas a TMDB funcionen de forma estable, abre la pagina con un servidor local como Live Server o `npx serve .`; evita abrir el HTML con doble clic usando `file://`.

## Arquitectura

- `src/main.ts`: punto de entrada ESM; inicializa el runtime DOM y los modulos de soporte.
- `src/config/`: configuracion de API, traduccion e interfaz.
- `src/dtos/`: contratos de datos externos y respuestas simuladas.
- `src/models/`: modelos internos de dominio.
- `src/mappers/`: conversion de DTOs a modelos internos.
- `src/services/movie-api.service.ts`: service principal de peliculas; aqui estan los `fetch` hacia TMDB.
- `src/services/platform-orchestrator.service.ts`: orquestacion resiliente con `Promise.allSettled`.
- `src/services/movie-filter-cache.service.ts`: cache asincrono encapsulado con clausura.
- `src/ui/`: utilidades DOM y renderizado de estados resilientes.
- `src/diagnostics/`: comandos de demostracion para el screencast.
- `dist/`: salida compilada y runtime listo para navegador.

## Requisitos implementados

- TypeScript con `strict`, `noImplicitAny` y `noEmitOnError`.
- ESM con `import` y `export`.
- Orquestacion paralela con `Promise.allSettled`.
- Fallos secundarios controlados para resenas y promociones sin bloquear el catalogo.
- Cache asincrono encapsulado mediante clausura para filtros de peliculas.
- Separacion obligatoria en `services`, `dtos`, `mappers` y `models`.

## Consola de demostracion

En DevTools se expone `window.CineVoraDemo` para probar el flujo:

```js
await CineVoraDemo.run()
await CineVoraDemo.forceSecondaryFailure()
await CineVoraDemo.filterGenre("Accion")
await CineVoraDemo.filterGenre("Accion")
```

La segunda llamada al mismo genero usa cache privado y evita repetir la promesa simulada.

## Nota tecnica

Para conservar la experiencia visual existente, el runtime original de interfaz se mantiene empaquetado en `dist/legacy`. La capa TypeScript nueva contiene los servicios, DTOs, modelos, mappers, cache, diagnosticos y orquestacion resiliente solicitados; la siguiente mejora natural seria migrar el runtime DOM legacy completo a componentes TypeScript dentro de `src/ui`.
