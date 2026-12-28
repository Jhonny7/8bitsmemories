# Archivos y entregables

## Fuentes principales creadas o completadas

La implementación pertenece exclusivamente a `apps/cheesyMouse/`. El listado documenta las fuentes y contratos de esta entrega; las carpetas nativas contienen además los proyectos y referencias generados por Capacitor.

- `README.md`
- `backend/README.md`
- `context/001-architecture.md`
- `context/002-backend.md`
- `context/003-frontend.md`
- `context/004-progress.md`
- `context/005-levels.md`
- `context/006-art.md`
- `context/007-dependencies.md`
- `context/README.md`
- `front/capacitor.config.ts`
- `front/index.html`
- `front/package-lock.json`
- `front/package.json`
- `front/playwright.config.ts`
- `front/public/art/sprites/cat.png`
- `front/public/art/sprites/items.png`
- `front/public/art/sprites/mouse.png`
- `front/public/art/sprites/terrain.png`
- `front/public/art/sprites/worlds.png`
- `front/public/levels/index.json`
- `front/public/levels/level_001.json`
- `front/public/levels/level_002.json`
- `front/public/levels/level_003.json`
- `front/public/levels/level_004.json`
- `front/public/levels/level_005.json`
- `front/public/levels/level_006.json`
- `front/public/levels/level_007.json`
- `front/public/levels/level_008.json`
- `front/public/levels/level_009.json`
- `front/public/levels/level_010.json`
- `front/public/levels/level_011.json`
- `front/public/levels/level_012.json`
- `front/public/levels/level_013.json`
- `front/public/levels/level_014.json`
- `front/public/levels/level_015.json`
- `front/public/levels/level_016.json`
- `front/public/levels/level_017.json`
- `front/public/levels/level_018.json`
- `front/public/levels/level_019.json`
- `front/public/levels/level_020.json`
- `front/public/levels/level_021.json`
- `front/public/levels/level_022.json`
- `front/public/levels/level_023.json`
- `front/public/levels/level_024.json`
- `front/public/levels/level_025.json`
- `front/public/levels/level_026.json`
- `front/public/levels/level_027.json`
- `front/public/levels/level_028.json`
- `front/public/levels/level_029.json`
- `front/public/levels/level_030.json`
- `front/public/levels/solutions.json`
- `front/public/manifest.webmanifest`
- `front/src/components/Art.tsx`
- `front/src/components/BoardView.tsx`
- `front/src/components/UI.tsx`
- `front/src/editor/EditorPresenter.ts`
- `front/src/editor/EditorView.tsx`
- `front/src/i18n/de.json`
- `front/src/i18n/en.json`
- `front/src/i18n/es.json`
- `front/src/i18n/hi.json`
- `front/src/i18n/index.ts`
- `front/src/i18n/ja.json`
- `front/src/i18n/pt.json`
- `front/src/i18n/zh.json`
- `front/src/main.tsx`
- `front/src/models/levels.ts`
- `front/src/models/storage.ts`
- `front/src/presenters/AppPresenter.ts`
- `front/src/rendering/BoardRenderer.ts`
- `front/src/rendering/sprites.ts`
- `front/src/services/audio.ts`
- `front/src/services/download.ts`
- `front/src/services/solver.worker.ts`
- `front/src/styles.scss`
- `front/src/views/AdventureView.tsx`
- `front/src/views/AppView.tsx`
- `front/src/views/DrawersView.tsx`
- `front/src/views/GameView.tsx`
- `front/tests/game.spec.ts`
- `front/tests/rendering.test.ts`
- `front/tests/storage.test.ts`
- `front/tools/author-levels.py`
- `front/tools/render-icons.mjs`
- `front/tools/translations.py`
- `front/tools/verify-levels.ts`
- `front/tsconfig.json`
- `front/vite.config.ts`
- `shared/engine.ts`
- `shared/level.schema.json`
- `shared/solver.ts`
- `shared/tests/engine.test.ts`
- `shared/types.ts`
- `shared/validation.ts`

## Recursos y plataformas

- `front/public/audio/*.wav`: seis ambientes y diecisiete efectos locales.
- `front/public/art/icon-{192,512,1024}.png`: iconos renderizados con los atlas originales.
- `front/android/`: proyecto Android, iconos para cinco densidades y configuración Capacitor.
- `front/ios/`: proyecto Xcode/CocoaPods, icono original y configuración Capacitor.
- `front/dist/`: distribución estática con todos los recursos y caché sin conexión.
- `artifacts/CheesyMouse-debug.apk`: paquete Android de depuración.
- `artifacts/CheesyMouse-web.zip`: distribución web comprimida, sin dependencias de desarrollo.
- `artifacts/ios-build/Build/Products/Debug-iphonesimulator/App.app`: compilación para simulador iOS.
- `artifacts/home-desktop.png`, `game-sprites-desktop.png`, `game-sprites-mobile.png`: capturas del juego real.
- `artifacts/playwright-report/`: informe navegable de las pruebas de interfaz.

Los WAV originales existentes permanecen en `artifacts/audio/`. No se modificaron otras aplicaciones ni se ejecutaron operaciones de Git o base de datos.

## Cambios de esta actualización: pasos, joystick y respuesta audiovisual

- `shared/{types,engine,solver}.ts` y `shared/tests/engine.test.ts`.
- `front/src/presenters/{AppPresenter,SequentialMovement,JoystickPresenter}.ts`.
- `front/src/components/{VirtualJoystick,UI}.tsx`, `front/src/views/{GameView,AdventureView,DrawersView}.tsx` y `front/src/styles.scss`.
- `front/src/models/storage.ts`, `front/src/services/audio.ts`.
- `front/src/rendering/{BoardRenderer,sprites,timing}.ts`.
- `front/src/editor/{EditorPresenter.ts,EditorView.tsx}`.
- Los siete JSON de `front/src/i18n/`.
- Los treinta `front/public/levels/level_XXX.json` y `solutions.json`, recertificados por pasos.
- `front/public/audio/feedback/`: 24 WAV y manifiesto de medición.
- `front/tools/{prepare-feedback-audio.py,update-feedback-locales.py,translations.py,verify-levels.ts}`.
- `front/tests/{movement.test.ts,rendering.test.ts,storage.test.ts,game.spec.ts}`.
- Contextos de arquitectura, persistencia, frontend, niveles, arte, progreso e inventario.

Los originales de Sound se conservan intactos dentro de `artifacts/audio/feedback-v2/` y `feedback-additions/`. Los recursos exportados se incluyen en las cachés web y paquetes nativos durante el build.

## Revisión de dificultad, controles y estilo retro

Archivos fuente y contenido modificados:

- `shared/types.ts`, `engine.ts`, `solver.ts`, `validation.ts`, `level.schema.json` y `tests/engine.test.ts`: acciones de salto, validación, búsqueda exacta y pruebas de reglas.
- `front/public/levels/level_001.json` a `level_030.json` y `solutions.json`: campaña rediseñada y rutas certificadas.
- `front/src/presenters/AppPresenter.ts`, `SequentialMovement.ts`, `models/storage.ts`: eliminación del historial de jugadas, entrada multitáctil de salto, avance de un paso y migración de récords por revisión de campaña.
- `front/src/views/GameView.tsx`, `DrawersView.tsx`, `AppView.tsx`, `src/editor/EditorPresenter.ts`, `src/main.tsx`, `src/styles.scss`: distribución izquierda/derecha, configuración, estilo retro y Ubuntu global.
- `front/src/rendering/BoardRenderer.ts`: terreno geométrico de alto contraste y arco visual del salto.
- `front/src/i18n/{es,en,pt,de,ja,zh,hi}.json`: controles, ayuda, créditos, nombres e indicaciones de campaña.
- `front/public/fonts/Ubuntu-Regular.ttf`, `Ubuntu-Bold.ttf`, `UFL-Ubuntu.txt`, `front/index.html`, `public/manifest.webmanifest`, `capacitor.config.ts`: tipografía local, precarga y color de fondo coherente.
- `front/tools/author-campaign.ts`, `update-campaign-locales.py`, `author-levels.py`, `translations.py`, `verify-levels.ts`: autoría y verificación, compatibilidad de traducciones y acciones de salto.
- `front/tests/game.spec.ts`, `movement.test.ts`, `storage.test.ts`: campaña completa, salto, controles, Ubuntu, migración y preferencias.
- `context/README.md`, `001-architecture.md`, `003-frontend.md`, `004-progress.md`, `005-levels.md`, `006-art.md`, `008-delivery.md`: documentación de comportamiento y entrega.

Los resultados actuales y el alcance de empaquetado se registran en `004-progress.md` y `artifacts/validation-summary.json`. Las compilaciones nativas históricas no certifican estos cambios hasta volver a compilar sus proyectos sincronizados.

Recursos generados actualizados: `front/dist/`, `front/android/app/src/main/assets/public/`, `front/android/app/src/main/assets/capacitor.config.json`, `front/ios/App/App/public/`, `front/ios/App/App/capacitor.config.json`, las referencias de plugins/dependencias que sincroniza Capacitor, `artifacts/CheesyMouse-web.zip`, `artifacts/validation-summary.json` e informes/capturas de Playwright. Los 107 archivos de `dist` se compararon byte a byte con el ZIP y ambas copias nativas. No se recompilaron binarios Android/iOS en esta revisión.

## Revisión 3: acertijos de colocación e identidad propia

Se reemplazan los laberintos largos por rompecabezas de dos cajas y dos placas desde el primer nivel. Se modifica `front/tools/author-campaign.ts`, los treinta `level_*.json`, `solutions.json` y el nuevo `puzzle-metrics.json`. `shared/box-puzzle.ts` calcula un mínimo de empujes independiente de los pasos; `shared/tests/box-puzzle.test.ts` verifica límites conocidos, esquinas y errores irreversibles iniciales. Las pruebas de campaña y `front/tools/verify-levels.ts` comprueban el contenido nuevo y sus métricas.

La identidad cálida se implementa en `front/src/styles.scss`, `src/rendering/BoardRenderer.ts`, `src/main.tsx`, `index.html`, `public/manifest.webmanifest` y `capacitor.config.ts`: amarillo queso, naranja, chocolate, paredes de queso y joystick temático. Se mantiene Ubuntu y los controles sin deshacer. Se actualizan `src/i18n/{es,en,pt,de,ja,zh,hi}.json`, `tools/update-campaign-locales.py` y las instrucciones de los niveles.

El guardado en `src/models/storage.ts` usa `campaign: 3` para no comparar récords de mapas distintos. `tests/storage.test.ts` comprueba la migración desde campaña 2, y `tests/game.spec.ts` adapta la reproducción y las capturas al tablero vertical real.

El contexto de arquitectura, frontend, niveles, arte, progreso y README describe esta revisión. El informe actual está en `artifacts/validation-summary.json`; los informes anteriores solo describen revisiones previas. Se actualizan el build web, ZIP y las copias generadas por Capacitor al finalizar las verificaciones.

El solucionador conserva Dijkstra por pasos. `shared/solver.ts` y `front/src/services/solver.worker.ts` amplían el límite a 180 000 estados para los nuevos rompecabezas; el worker conserva el límite temporal y la cancelación. El análisis compartido concentra también el recuento de empujes y giros para autoría y certificación.

`front/tests/rendering.test.ts` también se actualiza para verificar tiempos de animación con un cambio de posición explícito, sin asumir que una dirección concreta está libre en el primer mapa.

Entrega final de revisión 3: `artifacts/CheesyMouse-debug.apk` recompilado con Java 21, `CheesyMouse-web.zip`, `validation-summary.json`, `cheese-opening-mobile.png` y `cheese-campaign-mobile.png`. Los 108 recursos web coinciden con el APK y el ZIP. iOS queda sincronizado; no se recompiló su binario. Resultado final: 49 pruebas unitarias, 18 de Chrome y treinta soluciones certificadas aprobadas.

## Revisión 4: jalar y controles permanentes

- `shared/types.ts`, `engine.ts`, `validation.ts`, `level.schema.json`: regla opcional `allowPull`, acciones `pull:<dirección>` y retroceso físico de caja/ratón, sin historial de deshacer.
- `shared/solver.ts`, `box-puzzle.ts`, `front/tools/author-campaign.ts`, `verify-levels.ts`: búsqueda con jalones, equivalencia de cajas por posición y métricas de desplazamientos físicos.
- `front/src/presenters/AppPresenter.ts`, `views/GameView.tsx`, `styles.scss`: A/B siempre visibles, permisos por misión, toque y arrastre con A, X/Mayús, multitáctil, cancelación y distribución responsive.
- `front/src/models/storage.ts`, `src/editor/EditorPresenter.ts`, `public/levels/level_001.json` a `level_030.json`, `solutions.json`, `puzzle-metrics.json`: campaña 4, habilidades y puntuaciones recertificadas, sin cambiar los tableros.
- `front/src/i18n/{es,en,pt,de,ja,zh,hi}.json`, `tools/update-campaign-locales.py`: instrucciones y estados de A/B traducidos.
- `shared/tests/pull.test.ts`, `box-puzzle.test.ts`, `engine.test.ts`, `front/tests/game.spec.ts`, `storage.test.ts`: recuperación de cajas, reglas, búsqueda, controles y migración.
- `context/README.md`, `001-architecture.md`, `003-frontend.md`, `004-progress.md`, `005-levels.md`, `006-art.md` y este listado: documentación actualizada.

El build, las copias generadas por Capacitor, el ZIP, el APK y el resumen de validaciones se actualizan con esta revisión al completar la entrega.

Entrega final de revisión 4: APK Android de depuración y ZIP actualizados; 56 pruebas unitarias, 20 de Chrome y treinta soluciones aprobadas. Los 108 recursos web se verificaron también dentro del APK. iOS queda sincronizado sin recompilar. Capturas actuales: `controls-ab-mobile.png`, `controls-ab-jump-mobile.png` y `pull-recovery-mobile.png`.
