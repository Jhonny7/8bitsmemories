# Backend y persistencia

NestJS 11, TypeORM/PostgreSQL y Socket.IO. Puerto 8115, prefijo `/api`. Base compartida existente `olamsys`, esquema de juego `flappy_plop`, identidad integrada con `core.users` siguiendo HammerRush. No se crea una base independiente por juego. Nunca se activan `synchronize`, migraciones ni seeds automáticos.

## Identidad y REST

Todas las respuestas correctas usan `{data:...}` y los errores `{error:{code}}`. El frontend traduce los códigos. Los cuerpos JSON tienen límite de 32 KB; DTOs rechazan campos desconocidos. Hay límites de solicitudes y `Cache-Control: no-store`. El proxy confiable se limita a loopback.

| Método | Ruta | Contrato |
| --- | --- | --- |
| GET | `/health` | Estado y `testMode`; solo el servidor aislado devuelve true |
| GET | `/auth/alias-availability?alias=...` | Alias ASCII de 3–20 caracteres, disponibilidad sin distinguir mayúsculas |
| POST | `/auth/anonymous` | `{uuid,username,language}`; identidad anónima y Bearer |
| GET | `/auth/me` | Identidad del Bearer |
| DELETE | `/auth/account` | Elimina identidad del juego, credenciales y progreso; rechaza partida activa |
| GET | `/profile` | Progreso, rating, estadísticas, logros, desbloqueos y ajustes |
| PATCH | `/profile/settings` | Idioma, tamaño de letra, volúmenes y vibración validados |
| GET | `/ranking` | `kind=rating|best|wins`, `period=all|daily|weekly`, página y filtros `birdId`/`scenarioId` |
| GET/POST | `/rewards/...` | Intentos, confirmación SSV y prueba explícita; ver 007-rewarded-ads.md |

Los endpoints privados requieren `Authorization: Bearer ...`. El UUID del registro es una credencial privada del dispositivo, no un identificador público de acceso. El servidor guarda su hash y genera tokens aleatorios con hash, vigentes 30 días. El mismo UUID y alias permiten renovar una sesión; un alias solo no permite entrar en otra cuenta. La integración crea `core.users` y perfil en una transacción, con IDs de compañía y tipo de usuario proporcionados mediante entorno, nunca inventados. La eliminación anonimiza y desactiva el registro core exclusivo de esta identidad, rota su UUID, elimina sesiones/perfil y anonimiza la identidad en resultados históricos. HTTPS es obligatorio para el despliegue.

## Sockets y autoridad

El handshake autentica antes de aceptar comandos. `queue:join` recibe `{birdId,scenarioId}`, `queue:leave` cancela; `room:create` devuelve código privado de ocho caracteres; `room:join` recibe `{code,birdId}`. El servidor obtiene el perfil y las mejoras vigentes, valida desbloqueos, crea ambos jugadores y decide escenario/semilla. El matchmaking considera rating y suma de mejoras, ampliando el rango con la espera.

`match:found` devuelve `{matchId,playerId,snapshot}`. `match:snapshot` contiene el mismo estado autoritativo para ambos clientes. `match:input` acepta exclusivamente `{seq,action,value?}`: acciones `flap`, `eat`, `plop` o `move`; `value` es una dirección horizontal finita entre −1 y 1 únicamente para move. No se aceptan posiciones, puntuaciones, energía, velocidades ni tiempo desde el cliente. La simulación impone secuencias, cooldowns, pecking cercano al suelo, semillas físicas, cargas completas y aciertos únicos.

El escenario permanece fijo. Dos señoras en bancas lanzan cuatro semillas cada tres segundos; las semillas caen y se comen con la acción explícita. El joystick no controla altura; el aleteo sí. Los proyectiles nacen en la cola y conservan X durante toda la caída. Los peatones se mueven en ambos sentidos, con once diseños y velocidades diferenciadas. Los alimentadores no puntúan. La simulación avanza a pasos de 20 ms a partir del reloj monotónico del servidor: 3 s de cuenta regresiva y exactamente 50 s de juego.

Una desconexión permite 15 s para volver, sin detener el reloj. La reconexión recibe el estado y resultado existente. `match:leave` provoca abandono; `match:rematch` necesita consentimiento de ambos. `match:result` solo se envía después de guardar el resultado oficial. Si falla la persistencia, se reintenta cada tres segundos y se informa `RESULT_PENDING`. Las salas privadas y los resultados recientes se limpian después de dos minutos.

## Datos, ranking y progresión

SQL manual en orden: `001-schema.sql`, `002-tables.sql`, `003-migrations.sql`. El tercero incluye configuración real de diez aves y diez escenarios, sin usuarios ni puntuaciones ficticias. Las entidades físicas son players, sessions, birds, scenarios, matches, match_players y reward_events. Perfil, ajustes, desbloqueos, logros y mejoras se almacenan como un documento JSONB por jugador, con contratos de dominio y bloqueos transaccionales. El siguiente SQL debe usar número 004.

Finalizar bloquea primero la identidad de partida y luego los jugadores en orden estable, comprueba idempotencia, guarda participantes/resultados y actualiza perfiles en una sola transacción. El Elo inicia en 1000, usa K=32 y resultado 1/0,5/0; se calcula usando los ratings previos de ambos. Gana exclusivamente quien alcance más peatones diferentes. Práctica nunca llama a este repositorio.

XP por partida: 25 de participación, 12 por acierto, 50 adicionales por victoria o 20 por empate. Cada 250 XP aumenta un nivel. Los umbrales de especie/escenario y las curvas de ocho mejoras están en `shared/data/` y `shared/catalog.ts`; cinco niveles máximos por atributo. Las mejoras se capturan al iniciar y no alteran una partida ya comenzada. Hay logros de primera partida/acierto, cien aciertos, diez victorias, combo cinco y tour completo.

Ranking de 20 filas por página, con filtros parametrizados y periodos UTC del servidor. Mejor marca usa aciertos válidos, luego la fecha más temprana en que se logró esa marca y finalmente el ID estable. Rating diario/semanal muestra el rating actual de jugadores con resultados en ese periodo; victorias y partidas se agregan sobre el conjunto filtrado. Los índices cubren rating, historia, marcas y periodos.

## Comandos y entorno

Desde `backend/`: `npm ci`, `npm run lint`, `npm test`, `npm run build`, `npm run dev`. Desarrollo vigila TypeScript y reinicia el servidor compilado. `npm run start:prod` y PM2 cargan `.env` si existe; variables externas tienen prioridad. Requiere Node 22 y PostgreSQL ya preparado. Configurar `DATABASE_URL` para olamsys, TLS con `DATABASE_SSL`, `FLAPPY_CORE_COMPANY_ID`, `FLAPPY_CORE_USER_TYPE_ID` y orígenes exactos en `ALLOWED_ORIGINS`; `*` se rechaza. No publicar secretos.

`npm run test:server` exige `NODE_ENV=test` y `FLAPPY_TEST_SERVER=true`, utiliza memoria y se liga a 127.0.0.1. No importa conexión PostgreSQL y no permite utilizar memoria como fallback de producción. Las identidades ficticias de integración se crean solo ahí. Desde `front/`, `npm run test:online` comprueba `health.testMode` antes de registrar las sesiones.

`scripts/deploy-vps.sh` instala las dependencias de build con `npm ci --include=dev` aunque `NODE_ENV=production`, exige Node 22, valida producción/DB/IDs/orígenes, compila, retira dependencias de desarrollo con `npm prune --omit=dev`, carga una instancia PM2 y comprueba `/api/health`. No ejecuta Git, SQL ni seeds. Desde el directorio `backend/` del VPS, se lanza con `bash scripts/deploy-vps.sh`. `context/config.txt` contiene los bloques nginx para `/api-flappy-plop/api/` y `/socket-flappy-plop.io/`, alineados con `front/package.json` (`VITE_API_URL` y `VITE_SOCKET_PATH`). El backend escucha en `127.0.0.1:8115` detrás de nginx.

`backend/.env` es local e ignorado por Git. Incluye `NODE_ENV=production`, puerto, TLS PostgreSQL y orígenes `https://ar-sa.com.mx` y localhost nativo; falta completar `DATABASE_URL`, `FLAPPY_CORE_COMPANY_ID` y `FLAPPY_CORE_USER_TYPE_ID` con valores confirmados del VPS/base real. El deploy aborta mientras falten. AdMob recompensado queda desactivado hasta configurar el ID de unidad propio.

## Límites externos

No se conectó ni modificó una base real. Quedan la autorización y aplicación de SQL en el destino concreto, los IDs core válidos y la prueba de consultas/transacciones/persistencia después de reiniciar PostgreSQL. La integración local acredita sockets y lógica con memoria, no una conexión de producción. El servidor conserva partidas activas en memoria: un reinicio abrupto pierde partidas no finalizadas; el escalado requiere coordinación de salas y recuperación persistente antes de usar varias instancias.
