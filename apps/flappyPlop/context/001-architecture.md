# Arquitectura

Flappy Plop: World Tour es un arcade original de Phaser con React para menús y HUD, siguiendo la separación MVP de DinoRewind. Las diez aves, transeúntes y alimentadores son caricaturas cómicas; las siluetas permiten reconocer especies y roles. El humor es visual y no gráfico.

`shared/` contiene catálogo JSON, contratos y simulación determinista. La misma simulación se usa en práctica local y en el servidor competitivo. El cliente competitivo envía aleteos y deposiciones con secuencia; nunca decide puntuaciones, colisiones, alimento ni ganador. La simulación opera a pasos fijos, con tres segundos de cuenta regresiva y 50 000 ms jugables. La interpolación del cliente solo modifica la presentación.

`front/src/models/` define contratos de interfaz y preferencias; `services/` encapsula API, Socket.IO, persistencia de credenciales/preferencias, audio y Capacitor; `presenters/` coordina efectos, acciones y estado; `views/` y `components/` presentan React. Phaser vive en `front/src/game/`, con registro de texturas y animaciones centralizado. Los overlays interactivos usan SwipeableDrawer de MUI anclado abajo.

`backend/` utiliza NestJS 11, Socket.IO y PostgreSQL mediante TypeORM. Las identidades anónimas siguen el patrón de HammerRush: alias y perfil propio asociados con `core.users` en la base compartida existente. No se crea una base por juego. Los módulos separan autenticación, arena, perfiles, ranking, recompensas y acceso a datos. Los resultados oficiales se guardan de manera atómica e idempotente. La persistencia y sus contratos concretos se describen en 002-backend.md.

Los diez escenarios cambian viento, ráfagas, densidad y velocidad de peatones, alimentación, obstáculos y clima. Las especies tienen gravedad, hitbox y ocho estadísticas propias. Los upgrades se limitan a cinco niveles por atributo y especie. La práctica no afecta perfil ni ranking online.

Todo texto visible vive en JSON de siete idiomas. Las opciones de idioma y tamaño de fuente se restauran localmente. El progreso competitivo vive en el servidor; guardar preferencias o una credencial en el dispositivo no sustituye la base de datos.

No hay migraciones automáticas, seeds automáticos ni conexiones de prueba a la base de producción. La instalación SQL es manual y requiere un destino autorizado. El entorno de integración con repositorio en memoria es exclusivo de pruebas y debe quedar bloqueado en producción.

El despliegue inicial de sockets requiere una sola instancia autoritativa. Escalar horizontalmente exige un coordinador de salas y persistencia/recuperación de partidas activas; no basta con añadir más procesos. Los balances entre salas y el progreso de datos deben conservar una única autoridad.
