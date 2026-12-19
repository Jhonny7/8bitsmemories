# Dino Rewind: Escape Extinction

Punto de entrada para personas y agentes. Campaña completa de 100 misiones JSON en 13 periodos, basada en `specs/dino/Dino_Chronos_Especificacion.txt` y el patrón MVP/datos de MrOhLimpia.

- `front/src/game/`: contrato, catálogo validado, simulación determinista y escenas Phaser.
- `front/src/models/`, `services/`, `presenters/`, `context/`, `views/`: contratos, persistencia/API, coordinación, estado compartido y vistas React.
- `front/src/game/data/`: 13 archivos de misiones con coordenadas completas y catálogo de mundos.
- `front/src/i18n/` y `front/src/game/locales/`: siete idiomas, con fallback inglés.
- `backend/`: NestJS/PostgreSQL, alias, progreso y catálogo.
- `context/sql/`: SQL numerado; no ejecutar contra una base sin autorización concreta.

No modificar `doctorTiempo` ni aplicaciones de referencia. Leer `../../AGENTS.md` y usar los skills del repositorio. No ejecutar Git.

Estado: implementación en curso. Ver `004-progress.md` para evidencia real al terminar.
