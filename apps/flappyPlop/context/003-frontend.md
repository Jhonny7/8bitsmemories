# Frontend

React 19, Vite 6, Phaser 4.2.1 y Capacitor 7, siguiendo DinoRewind. `src/models` define contratos, `services` contiene API, sockets, audio, preferencias, credenciales, anuncios y plataforma nativa; `presenters/usePlopPresenter.ts` coordina efectos y estados. React presenta los menús/HUD y Phaser solo renderiza snapshots de la simulación compartida. Todos los overlays usan `SwipeableDrawer` inferior de MUI. Iconos mediante `Icon` de common-lib.

## Mecánicas y controles actuales

El escenario es estático, sin avance horizontal automático. Joystick horizontal táctil, A/D y flechas mueven el ave en tierra o aire. Espacio/aleteo controla la altura, E/Comer picotea semillas únicamente cerca del suelo y X/Plop consume una carga completa. Las mujeres sentadas en bancas lanzan semillas cada 3000 ms; el servidor y la simulación compartida validan alimento, posición y energía. La interfaz conserva joystick inferior izquierdo y tres botones pequeños inferiores derechos, con cacámetro arriba para no tapar semillas. Las acciones táctiles soportan multitouch y activación de teclado. Movimiento se limita a 10 mensajes por segundo, ignora variaciones pequeñas y envía liberación a cero inmediatamente; soltar teclas, perder foco, cambiar visibilidad o abrir pausa cancela movimiento.

La práctica usa la misma simulación autoritativa, con delta real medido por `performance.now()` y pasos fijos internos. La pausa evita acumular el tiempo pausado. Su resultado nunca actualiza perfil ni clasificación. Online recibe estado, reloj y resultado oficial del servidor y envía solo acciones secuenciadas. Las opciones no detienen el reloj competitivo. El resultado se presenta únicamente tras confirmación oficial.

Cada partida dura 60 segundos después de los tres segundos de cuenta regresiva. Cada alimento recarga al menos dos disparos y la capacidad mínima de las aves es de dos. La comida tiene mayor tamaño en pantalla y suena al picotearse; cada impacto usa el efecto musical breve del contador/racha.

## Menús

Al abrir la aplicación se presenta una cortinilla breve de 8 Bits Memories antes del menú. Usa una composición pixelada animada, se cierra automáticamente y puede omitirse tocando la pantalla o el botón traducido. No se guarda preferencia: aparece al iniciar cada sesión de la aplicación.

Menú compacto de arcade, selección de ave y ciudad, aviario animado, diez escenarios, mejoras, clasificación filtrada y paginada, logros, perfil y configuración. Campaña es el modo solitario sin cuenta y guarda XP, nivel, aciertos y partidas en localStorage; cada partida terminada da 25 XP más 12 por acierto. Nivel 1 más cada 250 XP. Aves exigen nivel y aciertos acumulados; ciudades exigen nivel. Antes de entrar a matchmaking y dentro de salas privadas se muestra un aviario sobre cables con selección visible de especie. Online y privadas solo permiten seleccionar contenido desbloqueado en el perfil del servidor. Los detalles muestran estadísticas base/finales y siguiente mejora. Ranking no inventa jugadores ni resultados; maneja carga, vacío, error y reintento.

Los siete JSON `src/i18n/{es,en,pt,de,ja,zh,hi}.json` contienen textos visibles, descripciones humorísticas de las aves, ciudades, controles, errores y etiquetas accesibles. Se detecta idioma del navegador/dispositivo, con fallback inglés; idioma y tamaño global de texto persisten y se sincronizan con el perfil cuando la API responde. Música, efectos y vibración tienen controles independientes. Los botones táctiles de aleteo, comer y plop vibran al pulsarse; el joystick vibra una vez al entrar en una dirección o cambiar de izquierda a derecha, sujeto a la preferencia de vibración.

En Android/iOS, un banner AdMob adaptable ocupa el ancho disponible y reemplaza el footer textual como franja inferior del menú. El área desplazable reserva únicamente el alto reportado por el anuncio; el SDK nativo gestiona el inset inferior. Se oculta durante la cortinilla de inicio y las partidas, y se solicita de nuevo al volver al menú. La inicialización de anuncios y el consentimiento UMP se comparten con los videos recompensados.

## Identidad anónima y recuperación

POST `/api/auth/anonymous` recibe UUID privado, alias e idioma. Se conserva sesión local y credencial privada `{uuid,alias}` tras registro correcto. La credencial es un secreto de recuperación; nunca se muestra en logs ni documentación. Si el Bearer expiró y existe una credencial asociada al mismo alias, se renueva la sesión por el endpoint anónimo. La copia web descarga JSON privado; en Capacitor copia el código al portapapeles con resultado explícito y error si falla. Restaurar acepta ese JSON en una textarea. Los Bearers antiguos también pueden restaurarse durante su vigencia, pero no permiten renovación indefinida sin la credencial UUID. La eliminación remota confirmada borra la sesión y credencial local, sin simular éxito cuando la API falla.

## Sonido y assets

Recursos originales en `public/art` y `public/audio`. `audio/manifest.json` registra cues con archivo opcional por efecto, música y ambientación por ciudad. La app intenta iniciar Web Audio al montar la intro y reproduce el cue de `menu.wav` una vez si efectos están activos; música y ambiente usan loops de Web Audio y continúan entre el menú y la partida. La intro también reintenta la activación en su gesto de omitir cuando el navegador haya bloqueado autoplay. Música respeta `musicVolume` en una ganancia separada; ambiente y efectos respetan `soundVolume`. El contexto se suspende al ocultarse la aplicación y se reanuda al volver. No se genera música ni audio mediante síntesis de código.

El lanzamiento del proyectil usa `public/audio/pedito.mp3` y el evento `hit` usa `public/audio/impact.wav`; ambos cues se disparan desde los eventos recibidos del motor. El cue de combo conserva su activación al tercer impacto consecutivo.

Las hojas de personajes tienen posiciones irregulares; no se dividen en una grilla uniforme. `src/game/data/character-frames.json` registra límites, máscaras y pivotes de cada personaje. `characterFrames.ts` comparte esos datos entre Phaser y `PixelBird`. Phaser prepara atlas Canvas en memoria y los menús alternan ocho grupos SVG recortados, sin desplazar un fondo CSS por cuadros intermedios. El modo de movimiento reducido conserva un solo fotograma visible. Los PNG originales permanecen intactos. `npm run assets:geometry` regenera los metadatos si cambia el arte; exige al menos seis cuadros completos por especie y evita cuadros que contienen dos personajes unidos.

Personas de pie usan una altura de referencia de 72 unidades, ciclistas y señoras sentadas de 64, escaladas uniformemente según sus píxeles visibles. Los pies permanecen anclados entre cuadros. Las bancas/alimentadoras quedan detrás de los peatones y las macetas/obstáculos se dibujan delante del paso peatonal, con opacidad completa; las aves mantienen su capa superior. Se eliminó el marcador flotante de semillas encima de las alimentadoras. La altura física de lanzamiento se ajustó a las manos de las señoras.

## Página pública e instalación web

`front/publicidad.html` es la página de información pública en `/flappy-plop/publicidad`. Carga textos desde `public/marketing/i18n/{es,en,pt,de,ja,zh,hi}.json`, muestra capturas existentes de `front/artifacts/browser/` y enlaza al juego en `/flappy-plop/`. Incluye el aviso de privacidad y los pasos para eliminar una cuenta desde Perfil; el backend elimina perfil, credenciales, sesiones y progreso personal, y anonimiza resultados históricos.

El manifest `front/public/manifest.webmanifest` y el service worker `front/public/sw.js` permiten instalar la versión web y conservar recursos visitados para uso sin conexión. El service worker se registra solo en producción y queda limitado al base path de Vite. `front/.env.production` configura `/flappy-plop/`; `front/.env.capacitor` usa `/` para los recursos empaquetados. Ambos modos definen URLs HTTPS completas del backend para API y Socket.IO, necesarias también en Capacitor porque la app corre desde un origen local. Vite carga `FLAPPY_BASE_PATH` desde el archivo de modo además de `VITE_*`. Usa `npm run build:web` para web y `npm run build:capacitor` (incluido en `android:nopen`/`ios:nopen`) para nativo. Vite copia `front/publicidad.html` a `dist/publicidad.html` en cada build. Para servir la página y las capturas originales desde el VPS, aplicar los bloques de Flappy Plop del `config.txt` de la raíz; `context/config.txt` conserva esos bloques como referencia. Las capturas se resuelven desde `front/artifacts/browser/`. `front/dist/` tiene excepciones de ignore para permitir publicar el build web.

## Anuncios

Configuración de recompensas proviene de `/rewards/config`. En modo `admob`, solo Capacitor muestra videos, solicita consentimiento UMP, pasa `userId` y `customData` a SSV y espera el perfil confirmado por el servidor. El resultado local del SDK no otorga mejoras. Tras 30 segundos sin callback confirmado se muestra pendiente y ofrece actualización. Web informa disponibilidad nativa. En modo de desarrollo explícito `test`, se muestra advertencia y confirmación de prueba; producción no simula anuncios. No se muestran anuncios durante una partida.

## Nativo y comandos

`services/native.ts` inicializa splash, status bar, keyboard, orientación y botones nativos. El dispositivo permanece bloqueado en portrait; durante la partida, CSS rota el área de juego y el canvas Phaser para presentarlo en landscape sin girar el teléfono. Al volver al menú, el área recupera el flujo normal. El HUD coloca aletear arriba y comer/plop abajo en triángulo, con botones táctiles de 84 px (70 px en alturas landscape reducidas). El botón Atrás cierra la hoja abierta, pausa la partida o sale de la aplicación desde el menú. Insets y teclado se gestionan en la capa nativa propia, sin duplicarlos en el contenedor web.

Desde `front/`: `npm install`, `npm run dev`, `npm run build`, `npm test`, `npm run test:browser`, `npm run android:nopen`. El último script sigue el patrón de DinoRewind: build web y `cap sync android`. Las pruebas de navegador usan Chrome en `/usr/bin/google-chrome` o `CHROME_PATH`, base `FLAPPY_BROWSER_URL` por defecto localhost:5190. El test de registro/eliminación solo se habilita con `FLAPPY_BROWSER_ONLINE=true` y exige health con `testMode:true`, para no crear ni eliminar identidades de producción durante validación.

`npm run test:sprites`, con Vite activo, comprueba límites de los 336 cuadros, visibilidad única del menú, movimiento reducido y oclusión real de once tipos de peatones por una maceta. Produce capturas de los cinco atlas aislados y del escenario en `artifacts/browser/sprites/`. La revisión visual actual es exclusivamente web: no ejecutar sincronización ni empaquetado nativo para esta entrega.

La revisión visual actual pasó build web, quince pruebas del motor, dos pruebas de navegador móvil/práctica y la comprobación de sprites. Los resultados y límites de las validaciones están registrados en `004-progress.md`. No se sincronizó ni recompiló el proyecto nativo en esta revisión.


## Rutas de Nginx y recuperación de la PWA

Los bloques HTTP y HTTPS sirven `/flappy-plop/` e `/flappy-plop/index.html` explícitamente. El resto de `/flappy-plop/` usa `alias` directo al directorio `front/dist/`, sin `try_files $request_filename`: esa combinación vuelve a resolver la ruta absoluta y enviaba `index.html` a las peticiones de JavaScript e imágenes. Los recursos ausentes devuelven 404. La navegación del juego usa estado React y no necesita fallback de rutas SPA. El servidor debe conservar la inclusión habitual de `mime.types` de Nginx.

El service worker usa la caché `flappy-plop-pwa-v2`, elimina las versiones anteriores al activarse, consulta primero la red y recurre a los recursos guardados si falla la conexión. No guarda HTML recibido como respuesta a una petición de recurso. Esto evita conservar el fallo MIME y permite actualizar el shell en despliegues posteriores. Una pestaña que ya estuviera abierta puede necesitar recargarse tras la activación del nuevo worker.

Para aplicar en el VPS: publicar el contenido completo de `front/dist/` en la ruta indicada, actualizar los bloques HTTP y HTTPS de Flappy Plop en el archivo activo de Nginx y ejecutar `sudo nginx -t && sudo systemctl reload nginx`. No hace falta desplegar el backend ni modificar la base de datos. El archivo `backend/scripts/nginx.conf.example` incluye las mismas ubicaciones del frontend.

`npm run test:deployment`, desde `front/`, verifica el despliegue con Chrome real. Configurar `FLAPPY_BROWSER_URL` con la URL de un Nginx de prueba que sirva el build bajo `/flappy-plop/` (por defecto `http://127.0.0.1:8190/flappy-plop/`) y `CHROME_PATH` si Chrome no está en `/usr/bin/google-chrome`. Comprueba recursos/MIME, firma PNG del icono, 404 de recursos ausentes, limpieza de v1, navegación fresca, rechazo de HTML en caché de recursos y reapertura offline; solo usa un contexto de navegador temporal y no crea cuentas.
