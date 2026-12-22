# Arquitectura de Dino Rewind

## Propósito y alcance

Dino Rewind: Escape Extinction es una campaña de plataformas y exploración de 16 misiones largas, una por cada una de 16 épocas geológicas. Chrono, un viajero ficticio, recupera fósiles, activa mecanismos y restaura el registro temporal. El catálogo jugable, la simulación y la interfaz viven en `front/`; la identidad por alias y la sincronización de progreso viven en `backend/` NestJS con PostgreSQL.

El alcance actual cubre el frontend web/Capacitor completo, los datos de las 16 misiones, la simulación determinista, la persistencia local y opcional en nube, siete idiomas y documentación operativa. No incluye ranking competitivo, Cuentas con contraseña, recuperación de alias ni contenido cosmético adicional al registro narrativo.

## Componentes

```text
apps/dinoRewind/
├── backend/                  NestJS 11 + TypeORM + PostgreSQL 17
│   └── src/
│       ├── auth/             alias local, registro, token Bearer, borrado
│       ├── campaign/         progreso y combinación de resultados
│       ├── shared/           configuración, CORS, límites y errores
│       └── database/         conexión sin sincronización automática
├── front/                    React + Vite + Phaser + Capacitor
│   ├── src/game/             contrato, catálogo, simulación, render y runtime
│   ├── src/models/           métricas y perfil de usuario
│   ├── src/services/         API, almacenamiento, audio y háptica
│   ├── src/presenters/       coordinación de partida e input
│   ├── src/views/            pantallas, HUD, menús y hojas de detalle
│   ├── src/i18n/             textos de interfaz en 7 idiomas
│   ├── android/ ios/         proyectos Capacitor generados
│   ├── public/               arte y fuentes estáticos
│   └── tests/                pruebas de catálogo, simulación y navegador
└── context/                  documentación, SQL y decisiones
```

## Flujo de datos

1. `src/game/data/*.json` contiene las 16 misiones. `catalog.ts` las carga, valida y expone `MISSIONS`, `WORLDS`, desbloqueo y combinación de progreso.
2. `useGameInput` traduce teclado, botones táctiles y controles a `GameCommand`.
3. `simulation.ts` ejecuta pasos fijos de 1/60 s sin depender del render. Produce `GameSnapshot`, `GameResult` y eventos de sonido. La misma entrada produce el mismo estado a cualquier frecuencia de render.
4. `runtime.ts` conecta el ciclo de Phaser con la simulación y expone el puente `GameRuntime`. `pixelArt.ts` dibuja el snapshot en canvas.
5. `GameView`, `DrawerViews` y `MakerView` presentan el snapshot, formularios y herramientas de edición; `useDinoPresenter` coordina partida, pausa, checkpoint, poderes, resultados y sincronización.
6. `storage.ts` persiste perfil y progreso localmente. `api.ts` registra/consulta la identidad y sincroniza progreso con `backend/` cuando hay configuración y conectividad.

## Modelo de dominio

- **Dificultad**: `adventure`, `classic`, `expert`. Ajusta reloj y salud máxima (4, 3 y 2 vidas respectivamente).
- **Misión**: una ruta larga por época con reloj de 300 s, plataformas, peligros, aguas, fósiles, interruptores, mecanismos, checkpoints, jefe, persecución, poderes y opcionalmente `movables` y `breakables`.
- **Mecanismo**: compuerta, puente o ascensor controlado por interruptores. Los interruptores `touch`, `attack` y `pressure` requieren activación; los `pressure` también responden a bloques movibles.
- **Combate**: mordida direccional corta sin eje de movimiento y coletazo amplio con eje. Ambos usan `attackBox` direccional contra enemigos, jefes y rompibles.
- **Progreso**: guarda récords nuevos bajo claves 101–116. Al leer progreso antiguo, agrupa los IDs originales 1–100 por mundo sin colisionarlos. El núcleo se obtiene al completar una misión con jefe.
- **Final secreto**: requiere al menos 13 núcleos perfectos (3 estrellas con núcleo) y 48 fósiles en el perfil local.

## Backend y contratos

El backend expone `GET /api/health`, `GET /api/auth/alias-availability`, `POST /api/auth/register`, `GET /api/auth/me`, `DELETE /api/auth/account`, `GET /api/campaign/progress` y `PUT /api/campaign/progress`. La identidad se basa en un alias único y un token Bearer aleatorio almacenado como SHA-256; no hay contraseñas. El progreso se combina en transacción con bloqueo de fila, máximos de estrellas/tiempo, unión de fósiles y OR del núcleo. Más detalle y despliegue en `002-backend.md`.

## Datos y SQL

- Misiones y textos jugables están versionados como JSON; no hay niveles ocultos en TypeScript.
- El esquema PostgreSQL está en `context/sql/001-schema.sql`, `002-tables.sql` y `003-migrations.sql`. Deben ejecutarse en orden y solo con autorización concreta sobre una base objetivo.
- El servidor no crea tablas, no ejecuta migraciones y no sincroniza el esquema automáticamente.

## Entorno y configuración

- Frontend: `front/.env` puede definir `VITE_API_URL`; los valores reales no se versionan. El frontend funciona sin backend usando almacenamiento local.
- Backend: `backend/.env` según `.env.example` con `DATABASE_URL`, `DATABASE_SSL`, `PORT` y `ALLOWED_ORIGINS`. No hay credenciales en el repositorio.
- Capacitor usa `capacitor.config.ts` con `appId` `mx.com.ochobitsmemories.dino.rewind`, `webDir: dist` y plugins de SplashScreen, Keyboard y StatusBar.

## Comandos

Desde `front/`:

```bash
npm install
npm run dev
npm test
npm run build
npx cap sync
```

Desde `backend/`: `npm install`, `npm run lint`, `npm test`, `npm run build`, y `npm run dev` o `npm run start:prod`. Requiere PostgreSQL preparado y autorización antes de cualquier cambio de base.

## Decisiones técnicas

- Simulación determinista a paso fijo separada del render para permitir pruebas y reproducibilidad.
- Cinco capas de presentación MVP: tipos/contrato, catálogo y simulación, servicios, presenters y vistas.
- Internacionalización con siete archivos completos y fallback inglés; ningún texto visible fuera de JSON.
- Progreso local primero y sincronización en nube por combinación monótona; los servidores no confían en el cliente para puntuaciones competitivas.
- Maker local en `models/missionMaker.ts` con validación de borradores, edición de longitud, plataformas y checkpoints, exportación JSON y prueba con saltos entre checkpoints.
- Hojas y overlays interactivos con `SwipeableDrawer` inferior de Material UI.
- Plataformas nativas generadas con Capacitor; no se editan artefactos generados salvo necesidad justificada.

## Estado actual y validación

- Frontend web compila con TypeScript estricto y Vite.
- `npm test` del frontend ejecuta 28 pruebas: catálogo, siete idiomas, métricas, simulación, combate direccional, rompibles, presión, salud por dificultad, checkpoint, poderes y niveles.
- Los proyectos `android/` e `ios/` están generados y sincronizados con los assets web.
- No se ejecutaron compilaciones nativas de tienda, pruebas humanas de juego ni validaciones contra PostgreSQL real.

## Pendientes y próximos pasos

- Validar visualmente en dispositivo Android/iOS y generar iconos/splash definitivos en `resources/`.
- Probar campaña completa con jugadores, ajustar tiempos de medalla y revisar todos los jefes en las tres dificultades.
- Autorizar, preparar y aplicar SQL en un entorno no productivo; ejecutar pruebas de concurrencia y sincronización reales.
- Definir y valorar futuros desbloqueos cosméticos solicitados por producto; hoy las recompensas narrativas se cubren con los textos de mundo.
- Configurar HTTPS, CORS, límites de peticiones y respaldos en producción.
