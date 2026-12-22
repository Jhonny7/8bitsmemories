# Dino Rewind: Escape Extinction

Punto de entrada para personas y agentes. Campaña de 16 misiones JSON largas en 16 épocas, basada en `specs/dino/Dino_Chronos_Especificacion.txt` y el patrón MVP/datos de MrOhLimpia.

- `front/src/game/`: contrato, catálogo validado, simulación determinista y escenas Phaser.
- `front/src/models/`, `services/`, `presenters/`, `context/`, `views/`: contratos, persistencia/API, coordinación, estado compartido y vistas React, incluido el editor visual Maker.
- `front/src/game/data/`: 16 archivos de misiones largas con coordenadas completas y catálogo de mundos.
- `front/public/assets/enemies/<worldKey>/<species>.png`: hoja transparente de cuatro cuadros animados por especie. Los atlas maestros quedan en `front/artifacts/sprites/enemy-atlases/` como fuentes de edición y no se copian al build web.
- `front/src/i18n/` y `front/src/game/locales/`: siete idiomas, con fallback inglés.
- `front/android/` y `front/ios/`: proyectos Capacitor sincronizados.
- `backend/`: NestJS/PostgreSQL, alias, progreso y catálogo.
- `context/sql/`: SQL numerado; no ejecutar contra una base sin autorización concreta.

Documentos: `001-architecture.md`, `002-backend.md`, `003-frontend.md`, `004-progress.md` y `005-campaign-design.md`.

No modificar `doctorTiempo` ni aplicaciones de referencia. Leer `../../AGENTS.md` y usar los skills del repositorio. No ejecutar Git.

Estado: campaña de 16 misiones/épocas con vegetación JSON; Maker con paleta visual, cuadrícula de 24 px, arrastre, redimensionado y deshacer/rehacer; sprites completos con escalas por especie; natación por pulsaciones y respiración. Recuperación e integración verificadas en navegador, build web y Capacitor. Pendientes manuales y resultados completos en `004-progress.md`.

Último ajuste: fondos con paralaje continuo y miniaturas del escenario, todos los enemigos dañan por contacto y brazadas de nado más suaves.

22 de diciembre: atlas de 30 sprites de entorno/objetos compartido por Maker y juego, plataformas de roca plana y nubes de 3 segundos, lianas con mordida/trepa/balanceo, huecos editables y vibración al recibir daño. Catálogo y controles del Maker filtrados por época. Reglas y comandos en `003-frontend.md`; pruebas y pendientes físicos en `004-progress.md`.
