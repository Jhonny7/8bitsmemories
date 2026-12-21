# Dino Rewind: Escape Extinction

Punto de entrada para personas y agentes. Campaña de 16 misiones JSON largas en 16 épocas, basada en `specs/dino/Dino_Chronos_Especificacion.txt` y el patrón MVP/datos de MrOhLimpia.

- `front/src/game/`: contrato, catálogo validado, simulación determinista y escenas Phaser.
- `front/src/models/`, `services/`, `presenters/`, `context/`, `views/`: contratos, persistencia/API, coordinación, estado compartido y vistas React.
- `front/src/game/data/`: 16 archivos de misiones largas con coordenadas completas y catálogo de mundos.
- `front/src/i18n/` y `front/src/game/locales/`: siete idiomas, con fallback inglés.
- `front/android/` y `front/ios/`: proyectos Capacitor sincronizados.
- `backend/`: NestJS/PostgreSQL, alias, progreso y catálogo.
- `context/sql/`: SQL numerado; no ejecutar contra una base sin autorización concreta.

Documentos: `001-architecture.md`, `002-backend.md`, `003-frontend.md`, `004-progress.md` y `005-campaign-design.md`.

No modificar `doctorTiempo` ni aplicaciones de referencia. Leer `../../AGENTS.md` y usar los skills del repositorio. No ejecutar Git.

Estado: campaña rediseñada a 16 misiones/épocas y maker local; build web correcto; proyectos Android/iOS generados. Pendientes manuales y evidencia en `004-progress.md`.
