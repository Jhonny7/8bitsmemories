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
