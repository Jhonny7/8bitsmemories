# Entrega y evidencia

Fecha: 24 de diciembre de 2026. Aplicación nueva `apps/flappyPlop/`. DinoRewind, MrOhLimpia y HammerRush se consultaron como referencia; no se modificaron. No se ejecutaron operaciones de Git ni scripts, migraciones, seeds o escrituras contra bases reales.

## Ajuste de duración, alimento y sonidos

- Partidas de 60 segundos tras countdown, compartido por práctica y online. Traducidos el contador y las reglas en los siete idiomas. La restricción de duración del esquema para una instalación nueva y la migración numerada para instalaciones existentes aceptan 60 000 ms.
- Cada alimento entrega al menos dos cargas de disparo, con capacidad mínima de dos para todas las aves. Comida ampliada y resaltada en escena.
- Comer mantiene el sonido original de comida; acertar a una persona ahora usa el efecto corto de combo al actualizar el contador.
- Build web ejecutado tras los cambios. No se generaron paquetes nativos.

## Campaña para progresar sin cuenta

- Se quitó el nombre Práctica de la interfaz. Campaña inicia la simulación solitaria sin perfil/usuario y mantiene un progreso local separado del competitivo: 25 XP por partida finalizada, 12 por acierto, niveles cada 250 XP, con aves que requieren nivel y aciertos y destinos que requieren nivel.
- XP, total de aciertos y partidas quedan en `localStorage`; abandonar antes del fin no otorga experiencia. La selección de aves y ciudades refleja sus desbloqueos. El panel principal muestra nivel/avance. La explicación del progreso está en “Cómo jugar”, no junto al rating.
- Traducciones de modo, resultado e instrucciones actualizadas en los siete idiomas. Build web pasó. No se ejecutaron pruebas ni se generaron APK/IPA.

## Sonidos de disparo e impacto

- El evento `plop` usa directamente `public/audio/pedito.mp3`; el evento `hit` usa el efecto existente `public/audio/impact.wav`, y el tercer acierto seguido además conserva el cue `combo`.
- Solicité a Sound un efecto original breve para el impacto. La herramienta devolvió un enlace de descarga que respondió 403 al materializar el archivo; no sustituí ni regeneré esa salida. Quedó conectado el `impact.wav` original existente.
- Build web correcto. No se ejecutaron pruebas ni empaquetado nativo.

## Revisión visual actual

Solicitud actual: corregir fragmentos del spritesheet, proporciones y paso de peatones; conservar el estilo artístico. No se generaron APK ni IPA, ni se ejecutó `cap sync` o Gradle durante esta revisión. Los registros nativos posteriores en este documento corresponden a la entrega anterior y no incluyen estas correcciones.

- Se aislaron 336 cuadros de cinco hojas originales mediante límites y máscaras reales, compartidos por las animaciones de Phaser y los SVG del menú. Se corrigieron filas no uniformes, recortes de pies/alas, dibujos vecinos y cuadros intermedios del fondo CSS.
- Pivotes normalizados; escalado uniforme de peatones, ciclistas y señoras sentadas, con altura visible de referencia 72/64/64. Sin estiramientos a cuadros cuadrados.
- Macetas y obstáculos opacos delante de la calle peatonal; bancas detrás del tránsito. Desapareció el marcador de semillas flotante. La salida física de semillas se bajó a la altura de las manos.
- `npm run build`: TypeScript y Vite correctos. `npm test`: 15/15 pruebas correctas, incluyendo semillas cada tres segundos, suelo y trayectoria vertical.
- `node verification/sprites.mjs`: correcto; límites de 336 cuadros, mínimo seis cuadros distintos por fila, un solo cuadro visible en los ocho pasos del menú, movimiento reducido y comparación real de píxeles de una maceta frente a los once tipos de peatones. Chrome sin errores de JavaScript.
- `npm run test:browser -- --grep 'mobile preferences|practice countdown'`: 2/2 correctas con el código final; preferencias, navegación móvil, countdown, pausa, 50 segundos exactos y regreso al menú. Duración aproximada de un minuto.
- `node verification/visual.mjs`: correcto; menú móvil/escritorio y partida capturados, cuatro acciones Comer llevan la energía a 100 y lanzar la deja en 0; Chrome sin errores de JavaScript. Esta comprobación precedió al último ajuste de altura de salida de semillas.
- Inspección visual de los cinco atlas aislados y del escenario: aves completas, bancas completas, sin fragmentos de personajes vecinos. Evidencia en `front/artifacts/browser/sprites/`.

El sandbox impidió iniciar Chrome, Vite e IPC de tsx en los primeros intentos. Las mismas validaciones se ejecutaron con permisos revisados y finalizaron correctamente; no fueron fallos del código. No se detectaron errores preexistentes en el área modificada. Los pendientes de servicios, certificados, tiendas y dispositivos de la entrega anterior permanecen sin cambios.

Archivos de esta revisión: `front/src/components/PixelBird.tsx`, `front/src/styles.scss`, `front/src/game/{animation,runtime,characterFrames}.ts`, `front/src/game/data/character-frames.json`, `front/tools/character-geometry.mjs`, `front/verification/sprites.mjs`, `front/package.json`, `shared/spawn.ts`, contexto 003/004/005 y capturas de navegador. No se modificó el backend ni la configuración nativa.

## Funcionalidad implementada

- React/Phaser con MVP, menús arcade, perfil, ajustes, aviario previo al online, mapa de diez ciudades, ranking filtrado/paginado, logros, resultados y mejoras por especie.
- Diez aves con físicas propias, personajes cómicos y hojas de aleteo/poses. Once diseños de peatones, velocidades, direcciones, ciclistas, corredores y skater.
- Escenario fijo, árboles regionales y objetos delante del fondo, dos mujeres regionales en bancas que mueven la mano y arrojan semillas cada tres segundos.
- Semillas físicas que caen al suelo, sin flotación ni recolección automática. Botón Comer/picoteo para cargar digestión; joystick exclusivamente horizontal; aleteo para altura; liberación de movimiento al soltar, pausar o perder foco.
- Deposición vertical nacida en la cola, sin desplazamiento horizontal. Carga completa obligatoria, cooldowns, objetivos distintos, alimentadores excluidos, combos y colisiones no letales.
- Nest/Socket.IO autoritativo: matchmaking por rating/mejoras, salas privadas, tres segundos de cuenta regresiva, 50 segundos competitivos, snapshots comunes, reconexión de 15 segundos, abandono, revancha y resultado después de persistencia.
- Repositorio PostgreSQL con identidad en core.users, perfiles, sesiones hash, transacciones e idempotencia de resultados/recompensas. SQL manual y configuración de producción preparados.
- AdMob nativo con consentimiento y callback SSV validado por servidor. Prueba explícita de desarrollo separada; no hay recompensas simuladas en producción.
- Siete JSON de idioma, preferencias globales persistentes, eliminación confirmada y recuperación privada JSON/renovación de sesión.
- Arte y audio originales mediante ImageGen y Sound, diez llamadas de ave, efectos, diez ambientes y música con volúmenes independientes.
- Android generado y sincronizado: logo/splash nuevos centrados sin recorte, iconos adaptativos, orientación horizontal en partida, manejo propio de barras/recortes/teclado y APK de depuración.

## Verificaciones ejecutadas

| Área | Comando/evidencia | Resultado |
| --- | --- | --- |
| Motor | `front/npm test` | 15 pruebas correctas: reloj, determinismo, entrada inválida, comer explícito, semillas cada 3 s y suelo, mundo fijo, joystick acotado, caída vertical desde cola, objetivos, empate, abandono, colisiones, diez especies/escenarios y upgrades |
| Backend | `backend/npm test` | 10 pruebas correctas: recuperación anónima, credenciales/eliminación, Elo/idempotencia, empates/abandono, recompensas y firmas SSV |
| Tipos/compilación backend | `npm run lint`, `npm run build` | Correctos |
| Frontend | `npm run build` | TypeScript y Vite correctos |
| Navegador móvil | Playwright `mobile preferences...` | Correcto: alias inválido, fuente 1,3, cambio/restauración japonés, todos los paneles y ausencia de overflow |
| Navegador práctica | Playwright `practice countdown...`, reejecución final | Correcto: countdown, bloqueo de carga vacía, pausa, final a cero, controles bloqueados y regreso al menú; 55,6 s incluyendo pausa y navegación |
| Navegador identidad | Playwright con `FLAPPY_BROWSER_ONLINE=true` | Correcto: alias real contra servidor aislado, perfil, preferencias y eliminación |
| Alimentación por UI | `node verification/visual.mjs` | Chrome sin errores; cuatro pulsaciones Comer llevan a 100 y lanzar deja energía en 0 |
| Segunda partida | `node verification/replay.mjs` | Correcto: movimiento horizontal responde también después de terminar/iniciar otra práctica y vuelve a cero al soltar; reloj local acelerado solo para esta comprobación |
| Duelo de dos clientes | `npm run test:online` | Correcto: 53 015 ms incluyendo countdown, 527 snapshots idénticos y resultado oficial 11–5 recibido por ambos; 15 lanzamientos por jugador, estadísticas/ranking, revancha y abandono |
| Ciclo online | `node verification/lifecycle.mjs` | Correcto: queue pública, reconexión sin reiniciar reloj, rechazo de puntuación falsa, rechazo de eliminación activa, abandono y credencial inválida tras borrar |
| Assets | Inspección visual y metadata PNG/WAV | Atlas registrados por dimensiones reales; alimentadoras con fondo limpiado, aproximadamente 48 % de píxeles completamente transparentes; audio decodifica y conserva duración |
| Capacitor | `npm run android:nopen` | Build y sync correctos; siete plugins Android |
| Android | `./gradlew --no-daemon --max-workers=2 assembleDebug` con Java 21/SDK 35 | BUILD SUCCESSFUL; APK en `front/android/app/build/outputs/apk/debug/app-debug.apk` |
| Scripts | `node --check scripts/dev.mjs`, `bash -n scripts/deploy-vps.sh` | Sintaxis correcta; no se ejecutó despliegue |

Las verificaciones online y de identidad usaron exclusivamente el servidor Nest de prueba con repositorio en memoria y health.testMode=true. Los scripts rechazan un destino que no anuncie ese modo antes de crear usuarios de prueba. Esto acredita comunicación real entre clientes, no persistencia PostgreSQL de producción.

Empaquetado previo a la revisión visual: BUILD SUCCESSFUL en 10 s, con 276 tareas Gradle, 24 ejecutadas y 252 reutilizadas. APK de depuración de aproximadamente 45 MB, con joystick, botón Comer, atlas ampliados y recursos nativos de logo/splash centrado. No incluye la revisión visual actual y no se regeneró.

Capturas: `front/artifacts/browser/menu-desktop.png`, `menu-mobile.png`, `game-landscape.png`. Las grabaciones originales y su correspondencia están en `front/artifacts/audio/`; los archivos privados de continuación no se distribuyen en la web ni Android.

## Correcciones encontradas durante validación

Se corrigieron el tipo KeyboardResize del config Capacitor, narrowing de fase en TypeScript, el icono de perfil oculto en móvil, recorte de la segunda fila de navegación, proporciones de personas, transparencia del atlas de señoras, reloj local medido por tiempo real y reinicio del control horizontal entre partidas. Se cambió el splash de un recorte de imagen completa a una composición centrada para ambas orientaciones.

Dos fallos de pruebas correspondían a localizadores: el label implícito del select incluía opciones y el drawer ocultaba el fondo a accesibilidad. Se ajustaron a role combobox y consulta explícita del control oculto; las comprobaciones finales pasaron. Un test inicial se ejecutó mientras HMR cambiaba el presenter; la repetición con fuentes congeladas confirmó el flujo completo. No se encontraron errores preexistentes porque la aplicación se creó en una carpeta nueva y no se auditó ni modificó código de los otros juegos.

El sandbox bloqueó npm/red, IPC de tsx y Chrome/Gradle. Los comandos necesarios se ejecutaron después de la revisión de permisos. Un primer Gradle recibió SIGTERM sin error de código; la compilación con dos trabajadores finalizó correctamente. Permanecen advertencias de dependencias transitivas/flatDir y APIs nativas obsoletas; no impiden el build.

## Pendientes manuales reales

1. Configurar DATABASE_URL de olamsys, IDs core válidos, TLS y orígenes. Autorizar y aplicar SQL al destino concreto; probar transacciones, concurrencia y persistencia tras reinicio de PostgreSQL. No se realizaron esas operaciones.
2. Publicar API y sockets por HTTPS, adaptar Nginx/PM2 y compilar Android con VITE_API_URL/VITE_SOCKET_URL del servidor real. El APK local incluye práctica funcional; una API relativa no conecta por sí sola un teléfono con el backend del desarrollador.
3. Configurar IDs AdMob propios y callback SSV en la consola; validar consentimiento, reproducción y recompensa real en dispositivo. Ninguna prueba local simula un anuncio de producción exitoso.
4. Firmar release con keystore del propietario, completar ficha/políticas de tienda e instalar en dispositivos para verificar barras, teclado, multitouch, vibración y orientación. Se compiló APK; no se hizo prueba física ni publicación.
5. Revisar auditivamente el audio en dispositivo. El entorno permitió generar, decodificar y medir niveles, pero no escuchar. Los estados secundarios de aves usan poses raster y transformaciones; no se atribuye un ciclo raster independiente de 4–8 cuadros a cada estado.
6. Para más de una instancia del backend o recuperación de partidas activas tras reinicio abrupto, añadir coordinación y persistencia de salas. Los resultados ya finalizados se escriben transaccionalmente; las partidas activas aún residen en memoria del servidor.

## Archivos creados/modificados

Todo el trabajo está bajo `apps/flappyPlop/`: README y .gitignore; `shared/{types,catalog,simulation,input,physics,spawn,events,random,index}.ts`, datos y pruebas; `backend/src/{auth,arena,database,profile,rewards,shared}` y módulos/entradas; configuraciones, lockfile, scripts de desarrollo/despliegue y pruebas; `front/src/{models,services,presenters,context,views,components,game,i18n}`, estilos, entradas, configuración Vite/Capacitor/Playwright, package/lockfile, scripts de audio y verificación; `front/public/{art,audio,fonts}`, recursos fuente y proyecto Android generado con sus recursos; documentación `context/001` a `007` y SQL `001` a `003`.
# Intro de marca 8 Bits Memories (24 de diciembre de 2026)

- Se añadió una pantalla de marca al inicio de FlappyPlop, antes del menú. La animación pixelada se cierra sola tras 2.6 segundos y puede omitirse con toque o botón.
- Etiquetas traducidas en es/en/pt/de/ja/zh/hi; soporte de movimiento reducido y área segura inferior para el control de omisión.
- Validación: build web de producción ejecutado; no se generó APK ni IPA.

# Banner de inicio y vibración de controles (24 de diciembre de 2026)

- Añadido el banner AdMob de producción indicado para Flappy Plop, tamaño estándar, anclado abajo al centro del menú. Se oculta al pasar a intro/partida y reserva espacio inferior; no se usa modo de prueba.
- La inicialización AdMob ahora se comparte entre banners y videos recompensados e incluye el flujo de consentimiento UMP existente.
- Botones táctiles de aleteo, comer y plop vibran al pulsarse. El joystick vibra al cambiar entre direcciones; todo respeta la preferencia Vibración.
- Android usa el Application ID de producción indicado como valor predeterminado, manteniendo la propiedad Gradle `FLAPPY_ADMOB_APP_ID` para sobrescribirlo.
- Validaciones ejecutadas: `npm run build` (TypeScript y Vite), `npx cap sync android` y `./gradlew --no-daemon --max-workers=2 assembleRelease` con JDK 21; todas terminaron correctamente. El manifiesto Android mergeado contiene el Application ID de producción y permisos AD_ID.
- El artefacto generado es `front/android/app/build/outputs/apk/release/app-release-unsigned.apk`; falta firma de distribución del propietario. No se validó carga real del anuncio ni vibración en dispositivo físico.
- El primer intento de Gradle usó Java 17 y falló por `invalid source release: 21`; se repitió con el JDK 21 instalado y compiló correctamente.

# Reproducción continua de música (24 de diciembre de 2026)

- La pista principal y el ambiente por ciudad ahora usan loops de Web Audio dentro del contexto desbloqueado por la interacción. El inicio de audio desde la intro, el menú o la partida ya no depende de que `HTMLAudio.play()` sea autorizado después de una descarga asíncrona.
- `musicVolume` controla directamente la ganancia de la pista y se actualiza mientras el usuario mueve el control de configuración. El ambiente permanece bajo el control independiente de `soundVolume`.
- Validación: `npm run build`, `npx cap sync android` y `assembleRelease` con JDK 21 terminaron correctamente. La pista declarada `music.wav` existe y dura 50 segundos. No se realizó reproducción auditiva en dispositivo físico.

# Página pública y PWA (24 de diciembre de 2026)

- Se creó `front/publicidad.html` con información del juego, capturas de `front/artifacts/browser/`, aviso de privacidad e instrucciones para eliminar cuentas desde Perfil, en siete idiomas.
- Se añadió manifest web y service worker limitado al base path de producción `/flappy-plop/`; conserva el shell y recursos visitados para reabrir el juego sin conexión.
- `context/config.txt` contiene ubicaciones nginx para la página pública, el juego, manifest, service worker, capturas y proxies API/Socket.IO.
- Validación: `npm run build:web` completó, los JSON de traducción y manifest parsean correctamente y existen las tres capturas referenciadas.
- `front/dist/` coincide con la regla `**/dist/` en `apps/flappyPlop/.gitignore`. No se pudo retirar del índice de Git si hubiera archivos previamente rastreados: el entorno impidió crear `.git/index.lock` porque `.git` es de solo lectura.

# Deploy backend VPS (28 de diciembre de 2026)

- Se añadió `backend/scripts/deploy-vps.sh`, basado en el flujo de Hammer Rush: revisa Node 22, lockfile, configuración productiva, instala, valida, compila, administra PM2 y verifica `/api/health`.
- `context/config.txt` enruta `/api-flappy-plop/api/` y Socket.IO al puerto local 8115, alineado con el build del front. `ecosystem.config.cjs` fija el directorio para cargar el `.env` local.
- Se creó `backend/.env` ignorado por Git con configuración segura de producción. La URL de PostgreSQL y los IDs `FLAPPY_CORE_COMPANY_ID`/`FLAPPY_CORE_USER_TYPE_ID` siguen vacíos porque no hay valores autorizados disponibles; el script aborta hasta que se configuren. No se desplegó al VPS.
- Validación ejecutada: `bash -n backend/scripts/deploy-vps.sh`; se verificó la regla de ignore del `.env` y la coincidencia entre `VITE_API_URL`, `VITE_SOCKET_PATH` y las rutas nginx.

# Variables de front web de producción (28 de diciembre de 2026)

- Se añadió `front/.env.production` con base web `/flappy-plop/` y URLs HTTPS completas de API/Socket.IO del VPS. `.env` conserva las rutas de desarrollo local.
- Se añadió `front/.env.capacitor` con base `/` para recursos empaquetados y las mismas URLs HTTPS completas de API/Socket.IO, accesibles desde el origen local de la app.
- Vite carga `FLAPPY_BASE_PATH` con `loadEnv`; `build:web` y `build:capacitor` seleccionan los modos correspondientes. Android/iOS usan el build capacitor antes de `cap sync`.
- Validación: `npm run build:web` y `npm run build:capacitor` pasaron. Se inspeccionaron ambos `dist/index.html` y bundles: base web `/flappy-plop/`, base nativa `/`, API completa HTTPS y origen/ruta Socket.IO completos. No se ejecutó `cap sync` ni compilación nativa.

# Build web para publicación por Git (28 de diciembre de 2026)

- Se ejecutó `npm run build:web` desde `front/`; TypeScript y Vite terminaron correctamente y generaron `front/dist/` (40 MB), con `index.html`, assets, página pública, manifest y service worker.
- Se verificó que `dist/index.html` referencia los assets bajo `/flappy-plop/`.
- Se agregaron excepciones de ignore en el `.gitignore` raíz y el de la app para permitir versionar únicamente `front/dist/`. El resto de `dist/`, `node_modules/` y archivos `.env` conserva su exclusión.
- Se corrigió la ruta de publicación documentada y los alias de Flappy Plop en `context/config.txt` a `/var/www/html/ar-sa.com.mx/8bitsmemories/apps/flappyPlop/`.
- El build permanece local; para que el VPS lo reciba mediante `git pull`, el propietario debe incluir `front/dist/` en un commit y publicarlo en el remoto. No se ejecutaron operaciones de Git ni se subieron archivos al VPS.



# Corrección de dependencias de build en deploy VPS (28 de diciembre de 2026)

- `deploy-vps.sh` exporta `NODE_ENV=production`; npm omitía `typescript` y demás `devDependencies` durante `npm ci`, por eso no existía `tsc` al ejecutar lint.
- La instalación ahora usa `npm ci --include=dev` para lint/compilación y ejecuta `npm prune --omit=dev` después de generar el backend y antes de iniciar PM2.
- Validación ejecutada: `bash -n backend/scripts/deploy-vps.sh`. El despliegue VPS y la conexión a PostgreSQL no se ejecutaron.


# Pantalla en blanco por rutas de Nginx (28 de diciembre de 2026)

- Se confirmó con GET públicos que JavaScript, icono y un recurso inexistente recibían `200 text/html` con el contenido de `index.html`. El build ya tenía la base `/flappy-plop/` correcta.
- Se reprodujo el fallo con Nginx local. Se retiró `try_files $request_filename` del alias de Flappy Plop en ambos servidores del `config.txt` raíz. Se sincronizaron únicamente las ubicaciones del frontend de Flappy Plop en `context/config.txt` y `backend/scripts/nginx.conf.example`. Recursos existentes se sirven directamente y los ausentes devuelven 404.
- El service worker migra de v1 a v2, consulta primero la red y conserva caché como respaldo offline. No guarda HTML de peticiones de recursos. Se regeneró `front/dist/` con el worker actualizado.
- Validaciones ejecutadas: `npm run build:web` (TypeScript/Vite), `nginx -t` del servidor local con las ubicaciones de Flappy Plop y `npm run test:deployment` con Chrome real. Todas pasaron. La comprobación cubre MIME de JS/CSS, manifest, firma PNG, 404, migración de caché, navegación actualizada, rechazo de HTML en caché de recursos y arranque sin conexión. No se compilaron plataformas nativas ni se ejecutó el despliegue del backend.
- Pendiente en VPS: publicar `front/dist/`, aplicar las ubicaciones corregidas y validar/recargar Nginx. El intento SSH al host configurado que coincide con la IP pública del dominio fue rechazado con `Permission denied (publickey,password)`; no se modificó producción ni se ejecutó Git o SQL.


# Orientación y controles de partida (29 de diciembre de 2026)

- Las claves `intro.presents` e `intro.skip` estaban anidadas en los siete JSON pese a que i18next usa `keySeparator: false`. Se aplanaron para que ambas cadenas se resuelvan en es/en/pt/de/ja/zh/hi.
- Android/iOS bloquean landscape mediante ScreenOrientation al comenzar una partida, incluso con el giro automático apagado. Web mantiene el viewport del navegador y rota el área de juego con CSS; el canvas Phaser se dimensiona al ancho de ese viewport horizontal para llenar el espacio disponible.
- Los tres botones de acción se distribuyen en triángulo: aletear arriba, comer y plop abajo. Se ampliaron a 84 px, con 70 px para landscape de poca altura. El joystick permanece abajo a la izquierda.
- `npm run build:web` y `npm run build:capacitor` pasaron. Se dejó `front/dist/` en modo web para publicación; no se sincronizaron plataformas ni se verificó en un teléfono físico.


# Ajuste del canvas en vista vertical (29 de diciembre de 2026)

- La captura del usuario mostró el juego rotado pero el canvas reducido: Phaser medía el rectángulo transformado como viewport vertical y ajustaba el modo FIT con esas dimensiones.
- Se quitó la solicitud de fullscreen y bloqueo de orientación del navegador. En el fallback CSS vertical, el canvas toma el ancho del viewport antes de rotar el área de juego y deja de heredar los límites de tamaño del rectángulo vertical. Android conserva su bloqueo nativo de orientación.
- `npm run build:web` se volvió a ejecutar para regenerar el build web con el ajuste. No se modificó el backend ni se hicieron operaciones externas.


# Resultados de práctica y panel de rating (29 de diciembre de 2026)

- Se añadió `results.practice` a es/en/pt/de/ja/zh/hi para que el resultado de campaña no muestre la clave de i18next.
- Se reordenó el resumen del menú: icono, rating y nivel quedan en una cuadrícula propia, y experiencia/progreso ocupa su bloque debajo. El diseño permite que el texto largo se ajuste sin superponerse.
- `npm run build:web` pasó y regeneró `front/dist/` en modo producción web. No se ejecutaron pruebas de navegador.


# Preparación AdMob para Android (29 de diciembre de 2026)

- Se verificaron los IDs entregados: Application ID `ca-app-pub-3466598562541644~7755386723` y unidad de banner `ca-app-pub-3466598562541644/4154218918`. El banner queda en menú, estándar 320 × 50 dp, bottom-center, fuera de la partida y con espacio reservado.
- Android debug usa Application ID de prueba de Google. El modo `capacitor-test` usa unidades de prueba para banner y rewarded. `android:release:nopen` genera el bundle con IDs de producción.
- Se añadió el acceso traducido a Opciones de privacidad cuando UMP reporta `REQUIRED`; al cambiar consentimiento se oculta y actualiza el banner.
- Validación: `npm run android:nopen` y `npm run android:release:nopen` (build Capacitor + sync), `assembleDebug` y `assembleRelease` con JDK 21 pasaron. Los warnings Gradle existentes de `flatDir`, Android Gradle Plugin/compileSdk y APIs obsoletas no impidieron los builds. No se abrieron anuncios reales ni se firmó/subió la app.
- Pendiente del propietario: configurar los mensajes UMP en AdMob; completar Data safety, política de privacidad y audiencia en Play Console conforme a las prácticas reales; configurar y validar una unidad rewarded/SSV si se desea publicar mejoras pagadas por anuncio.


# Franja inferior para banner nativo (29 de diciembre de 2026)

- El banner nativo permanecía sobre el menú porque el sitio solo agregaba padding al final del contenido, mientras el anuncio queda anclado al viewport. Cuando UMP/AdMob muestra el banner, ahora el menú queda en un scrollport de `100dvh - 56px`; la franja nativa ocupa el área inferior y las pestañas/pie se pueden recorrer por encima del anuncio.
- Se conserva el formato estándar 320 × 50 dp y bottom-center. `android:release:nopen` mantiene los IDs de producción; Android debug mantiene los IDs de prueba para cumplir las recomendaciones de Google durante desarrollo.
- El build Capacitor de release y `npx cap sync android` pasaron. No terminó una recompilación Gradle del APK tras este cambio porque la ejecución escalada fue rechazada; el APK unsigned anterior no contiene necesariamente esta corrección. Falta regenerar el APK/AAB y validar en dispositivo con la firma del propietario.


# Audio al iniciar Flappy Plop (29 de diciembre de 2026)

- El `AudioContext` solo se desbloqueaba al tocar/omitir la cortinilla. El cierre automático no iniciaba música ni el cue de presentación.
- La app ahora intenta desbloquear audio al montar y reproduce una sola vez el cue existente `menu.wav` cuando el volumen de efectos está activo. El clic/tap de la intro conserva el intento como respaldo en navegadores que bloquean autoplay. Música y efectos siguen respetando sus volúmenes independientes.
- Validación: `npm run build:web` y `npm run android:release:nopen` pasaron (build TypeScript/Vite y sincronización Capacitor). No se añadió ni regeneró audio; no se ejecutó Gradle ni se probó en dispositivo físico.


# Banner adaptable a todo el ancho (29 de diciembre de 2026)

- El banner del menú cambió de `BANNER` (320 × 50 dp) a `ADAPTIVE_BANNER`, anclado al borde inferior y dimensionado por AdMob al ancho disponible.
- El listener `SizeChanged` actualiza el espacio reservado por el menú con el alto nativo reportado. Al ocultar el banner, se elimina el espacio y se retira el listener.
- Validación: `npm run android:release:nopen` completó TypeScript, Vite y `npx cap sync android`. No se ejecutó Gradle ni se comprobó la presentación visual en un dispositivo físico.


# Footer y recarga del banner (29 de diciembre de 2026)

- El banner reemplaza el footer textual en Android/iOS. El área desplazable resta solo el alto del anuncio; el inset lo administra el SDK nativo, sin una fila vacía intermedia.
- Las transiciones de AdMob se encolan con recuperación de errores. Cada entrada al menú oculta una vista anterior antes de pedir el banner otra vez; al salir del menú se oculta y se limpia el listener de tamaño.
- Validación: `npm run android:release:nopen` completó TypeScript, Vite y `npx cap sync android`. No se ejecutó Gradle ni se pudo revisar el footer y el regreso de una partida en el dispositivo.


# Banner controlado por estado y orientación portrait (30 de diciembre de 2026)

- `App` controla la solicitud del banner desde `showStudioIntro` y `game.screen`. Al salir del menú se destruye la vista nativa; al volver se emite una solicitud nueva.
- El contenedor completo del menú resta únicamente el alto reportado del banner; el `main` desplazable ocupa ese contenedor, sin un `min-height: 100dvh` residual. El dispositivo queda bloqueado en portrait y el canvas del juego conserva landscape mediante CSS.
- Validación: `npm run android:nopen`, `assembleDebug`, `npm run android:release:nopen` y `assembleRelease` con JDK 21 pasaron. El teléfono se desconectó antes de instalar la compilación final; falta confirmar en dispositivo el portrait durante partida y la nueva solicitud del banner al regresar.
