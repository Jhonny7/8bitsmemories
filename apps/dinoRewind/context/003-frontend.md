# Frontend Dino Rewind

## Escenas narrativas y encuentros

Los diálogos conservan `SwipeableDrawer` inferior pero ocupan la pantalla como una escena: fondo regional completo, Chrono y su interlocutor presentes y caja de texto pixelada inferior con retrato ampliado. `StoryView` recorta las hojas existentes mediante SVG, sin mostrar cuadros vecinos ni agregar arte de otras franquicias. Se respeta movimiento reducido; el texto permanece completo y desplazable en pantallas pequeñas.

El prólogo mantiene siete intervenciones basadas en `specs/dino/Dino_Chronos_Especificacion.txt`: impacto, piedra temporal, núcleos y búsqueda de refugio para proteger la manada sin borrar la extinción. Las siete traducciones explican ese objetivo. Las 16 misiones con jefe abren su diálogo al entrar a la arena, a través de `RuntimeOptions.onBossEncounter`; el motor pausa simulación/reloj durante la lectura y reanuda al continuar u omitir. Maker omite el encuentro narrativo.

Balance y contrato de animación de jefes en `006-boss-combat.md`. `tests/dialogue-browser.mjs` usa el servidor Vite en 5188 y Chrome CDP en 9238, configurables mediante `DINO_TEST_URL` y `DINO_CDP_URL`. Capturas en `front/artifacts/dialogue/`.

## Stack y estructura

React y React DOM 19.2.7 (versiones fijadas para coincidir con el bundle de `common-lib`), Vite 6, TypeScript estricto, Phaser 4, Material UI 7, i18next, SCSS y Capacitor 7. La app se monta desde `src/main.tsx` y `src/App.tsx` dentro de un contenedor seguro para navegador y WebView.

```text
src/
├── game/          types, data, catalog, simulation, runtime, bridge, pixelArt, locales
├── models/        campaignMetrics, profile, temporalCycle, missionMaker
├── services/      api, storage, audio
├── presenters/    useDinoPresenter, useGameInput
├── context/       GameContext
├── views/         MenuView, GameView, DrawerViews, MakerView
├── components/    CanvasHost, GameDrawer, GameIcon, TouchControls
├── i18n/          es, en, pt, de, ja, zh, hi
└── styles.scss    estilos globales y responsive
```

No se usa `lucide-react`; los iconos pasan por `GameIcon` de la librería común.

## Separación de responsabilidades

- **Modelo**: `game/types.ts` define contratos de datos, comandos y snapshots. `models/` calcula métricas de campaña y preferencias.
- **Catálogo y simulación**: `game/data` contiene las misiones; `game/catalog.ts` valida y resuelve desbloqueos/progreso; `simulation.ts` concentra física, combate, peligros, mecanismos, jefes, oxígeno, poderes y checkpoints sin depender del DOM.
- **Render**: `pixelArt.ts` y `runtime.ts` usan Phaser/canvas únicamente para dibujar snapshots y enviar comandos. `public/art/dino.png` conserva el arte fuente de Chrono; `public/art/dino-frames.png` normaliza sus 30 cuadros en cinco ciclos de seis frames para evitar que los dibujos desbordados de la fuente se mezclen entre filas. Espera, caminar, correr, salto y ataque usan ciclos dibujados; agacharse y mirar arriba ajustan la pose visual.
- **Servicios**: `storage.ts` guarda perfil/progreso local, `api.ts` habla con el backend NestJS y `audio.ts` reproduce sonidos a partir de eventos.
- **Presenters**: `useDinoPresenter` coordina sesión, campaña, checkpoint, selección de poder y sincronización; `useGameInput` unifica teclado y táctil.
- **Vistas**: `MenuView`, `GameView` y `DrawerViews` presentan y delegan acciones a los presenters.

## Simulación y gameplay

- Paso fijo determinista de 1/60 s con acumulador; el render puede variar sin alterar resultados.
- Movimiento con aceleración, fricción por superficie (roca, hielo, barro), salto con altura variable, buffer de salto y natación con corriente y oxígeno.
- Salud según dificultad: Aventura 4, Clásica 3, Experta 2. El daño tiene invulnerabilidad temporal y el escudo absorbe un golpe.
- Combate: sin dirección horizontal se ejecuta mordida frontal corta; con dirección se ejecuta coletazo amplio. El área se calcula en `attackBox()` y afecta a fauna y rompibles. Los guardianes de campaña requieren rugido con apertura y condiciones de entorno.
- Rompibles (`breakables`): bloquean como sólidos hasta que el área de ataque los destruye; emiten sonido `break`.
- Interruptores `pressure`: se activan al ser pisados por el jugador o al ser intersectados por un bloque `movable`. Los bloques se empujan al colisionar.
- Jefes: vida, arena, periodicidad, patrones por `boss.kind` y barra en HUD. Los interruptores del jefe crean una apertura de resonancia de 1,5 s; el golpe exige rugido. Se acreditan núcleos solo en los 13 encuentros originales (`boss.core !== false`).
- Checkpoints: al perder por salud/fallo conservando tiempo se puede reintentar desde el último checkpoint, restaurando salud máxima y estado del jugador.
- Poderes temporales: `bubble`, `slow`, `dash` y otros definidos por misión. Si hay varios, el HUD permite seleccionar uno antes de usar; `selectPower` no cambia durante un poder activo.
- Final secreto: se desbloquea con al menos 13 núcleos perfectos y 48 fósiles.

## Presentación y navegación

- Inicio simple con título, descripción y acción principal; sin bloques promocionales tipo hero-card.
- Campaña de 16 misiones en 16 épocas, agrupada en 4 actos con títulos, descripciones, récords por dificultad y progreso.
- Museo con tarjetas por espécimen: especie, ubicación, dieta, rasgos y dato.
- Resultado muestra estrellas, mejor marca, reintento de checkpoint cuando aplica y final secreto.
- HUD con vida máxima, energía, oxígeno, poder actual, selector de poder, tiempo, fósiles y barra de jefe. El indicador de aire se ubica sobre el joystick durante el nado; el enfriamiento del rugido aparece junto al botón de rugido para mantener despejada la parte central del canvas.
- Todos los modales, hojas de detalle y overlays interactivos usan `SwipeableDrawer` de Material UI anclado abajo. No hay modales centrados propios.
- Modo Maker accesible desde la navegación: editor visual desplazable para colocar y mover plataformas/checkpoints, ajustar inicio y meta, editar duración y longitud; guarda borradores locales, exporta JSON y prueba la misión. Durante la prueba permite colocar checkpoints en suelo y saltar al siguiente.
- En cada misión hay diez especies distintas compatibles con su época. El Maker permite elegir especie y comportamiento, colocar/mover enemigos y configurar proyectiles de rama, burbuja de agua o fósil. Cada especie tiene un PNG independiente en `public/assets/enemies/<worldKey>/<species>.png`, con cuatro cuadros de locomoción transparentes; los atlas completos por época se conservan en `artifacts/sprites/enemy-atlases/` como fuentes que no se envían al build. `runtime.ts` carga las hojas del periodo y `pixelArt.ts` avanza sus cuadros según el comportamiento; `simulation.ts` actualiza patrulla, nado, vuelo, salto, carga y disparos.
- Controles táctiles con joystick analógico para direcciones y botones de salto, ataque, poder y rugido; el teclado conserva flechas/WASD, espacio/K, J/B, L y R en escritorio.

## Internacionalización

Siete idiomas completos: español (`es`), inglés (`en`), portugués (`pt`), alemán (`de`), japonés (`ja`), chino (`zh`) e hindi (`hi`). El idioma inicial se detecta del dispositivo/navegador y usa inglés como fallback. La preferencia se persiste. Todos los textos visibles, nombres de mundos/misiones/especies, mensajes, errores y ayudas viven en `src/i18n/*.json` y `src/game/locales/*.json`; el código solo referencia claves.

El perfil permite cambiar idioma, ajustar tamaño de fuente global persistente y eliminar cuenta con confirmación, carga, error y resultado.

## Persistencia y API

- Almacenamiento local para perfil, preferencias y progreso; el juego completo es jugable sin red.
- Registro opcional por alias: `POST /api/auth/register` devuelve token; se guarda localmente y nunca se registra en logs.
- Sincronización de progreso con `PUT/GET /api/campaign/progress`, combinando máximos y unión de fósiles.
- Borrado de cuenta llama `DELETE /api/auth/account`, elimina progreso local y evita resincronizar la identidad eliminada.
- `VITE_API_URL` configura la URL del backend; si no existe, el modo local sigue disponible.

## Capacitor y móvil

- `capacitor.config.ts` define appId, nombre, `webDir: dist`, color de fondo y plugins SplashScreen, Keyboard y StatusBar.
- Flujos nativos generados en `android/` e `ios/`; tras cambios web ejecutar `npm run build` y `npx cap sync`.
- Para autenticación con proveedores externos móviles se debe usar `signInWithPopup`, nunca `signInWithRedirect` en iOS/Safari. El cliente actual usa alias propio y no depende de redirecciones OAuth.
- `styles.scss` cubre orientación horizontal, alturas pequeñas, safe areas y controles táctiles.

## Comandos y pruebas

Desde `front/`:

```bash
npm run dev
npm test
npm run build
npx cap sync
```

- `npm test`: 76 pruebas correctas sobre catálogo, siete idiomas, métricas, simulación, combate, sprites, agua, Maker y audio. Incluye duración mínima de 210 s, navegación acuática con oxígeno en las tres dificultades, guardianes y ciclo global.
- `npm run build`: TypeScript estricto (`tsc -b`) + Vite de producción.
- Las dependencias se instalan localmente con npm desde `package.json`, `vendor/common-lib-1.1.74.tgz` y `package-lock.json`; no usar enlaces simbólicos a otras aplicaciones.
- En desarrollo, `main.tsx` desregistra service workers heredados y borra Cache Storage al iniciar para evitar que un `sw.js` antiguo de otra app compartiendo `localhost:5173` intercepte la app; tras el primer inicio, recargar una vez.
- `tests/browser.mjs` es un smoke CDP opcional que requiere servidor Vite y Chrome con puerto de depuración; no está enlazado a `npm test`.
- `node tests/maker-browser.mjs` verifica colocación, selección, deshacer/rehacer, redimensionado, guardado, fallo de almacenamiento, prueba acuática y retorno al editor sin afectar progreso. Requiere Vite en `127.0.0.1:5188` y Chrome CDP en `127.0.0.1:9238` (variables `DINO_TEST_URL` y `DINO_CDP_URL`). Usar un perfil de Chrome desechable: el smoke inicializa perfil y borradores de ese origen.

## Integración de sprites, agua y Maker

- `spriteCatalog.ts` comparte geometría entre render, colisiones y editor. Cada especie tiene cuatro cuadros en un PNG de 1280×192; `sprite-frames.json` define el recorte uniforme por especie/época y `sprite-geometry.json` la altura y proporción. Un cuadro lógico mide 24 px: T. rex 72 px, mamut 48 px y oso pardo 24 px. Chrono usa la cuadrícula normalizada 6×5, con 30 cuadros completos y pies alineados.
- `artifacts/sprites/repack_sprites.py` permite reconstruir recursos desde las fuentes conservadas; no debe ejecutarse para una validación rutinaria porque reescribe PNG/JSON. `validation.json` documenta los 640 cuadros enemigos y 30 de Chrono comprobados.
- `environment.ts` limita la paleta de vegetación por periodo. Las 16 misiones almacenan sus decoraciones con coordenadas en JSON. `environmentSprites.ts` comparte los recortes y el mosaico de plataformas entre `EnvironmentDrawing.tsx` y el canvas del juego. Las espinas son peligros independientes.
- La simulación hunde al personaje suavemente y aplica una brazada por pulsación de salto/nado; mantener el botón pulsado no repite brazadas. La respiración depende de la cabeza: superficie y bolsas de aire recargan oxígeno; agotarlo causa daño. El HUD cambia el control a nadar y muestra el aviso de respirar.
- Las misiones acuáticas sellan la superficie con agua sobre el escenario y techo sólido. `breathing` permite ajustar `capacity` y `refillRate` en JSON; `GameSnapshot.maxOxygen` mantiene proporcional el HUD. En campaña usan slow y necesitan las cámaras de aire, sin inmunidad de burbuja obligatoria para completar la ruta.
- El Maker ofrece miniaturas de diez especies por época, piezas naturales compatibles, cuatro tipos de plataforma, superficies, longitud en cuadros, agua, aire, espinas y checkpoints. El modelo comparte validación de apoyo/agua al colocar o mover checkpoints. No modifica la campaña original; conserva borradores locales, exportación y prueba aislada del progreso.
- El inspector del Maker permite posicionar el agua con Y negativa hasta -270 px. Al moverla conserva el borde inferior y amplía su altura, así puede cubrir el nivel por arriba de la pantalla; la validación del catálogo acepta ese rango y el personaje sigue bajo el agua sin recuperar oxígeno hasta llegar a una bolsa de aire.
- La simulación limita el centro del personaje al borde superior visible (Y=12 px, medio alto del cuerpo), también al trepar lianas. En agua que cubre ese borde, las corrientes hacia arriba no permiten escapar ni recuperar oxígeno fuera de pantalla.
- En el Maker, la paleta incluye una herramienta visible **Embestida**, separada de Fauna. Coloca un grupo de tres enemigos espaciados, con sentido izquierda/derecha configurable. Los enemigos guardan `chargeDirection`; la simulación conserva el sentido, se detiene durante el aviso breve y después cruza el nivel volviendo a entrar por el extremo opuesto. El desfase de movimiento se calcula con hash del ID, por lo que los IDs largos aleatorios del Maker no congelan la fase. La dirección y el grupo están traducidos en siete idiomas.
- Al seleccionar un checkpoint del Maker aparece **Probar desde esta marca**. Inicia la prueba con el jugador en ese punto sin cambiar el inicio que queda en el borrador; evita repetir el tramo inicial durante la construcción.
- El presenter conserva historial, selección y autoguardado con errores visibles; el canvas muestra el arrastre antes de confirmar un único cambio. Los botones del modo de prueba mantienen contraste sobre el escenario.
- Los campos numéricos del inspector y ajustes de misión ofrecen botones `+`/`−` con límites y etiquetas accesibles en siete idiomas. Posición, largo, alto y ancho de nivel se ajustan por píxel sin aplicar el snap de arrastre; los valores escritos quedan editables mientras se teclean.

## PWA y distribución web

Vite publica bajo `/dino-rewind/`. `public/manifest.webmanifest`, `public/sw.js` y `public/logo.png` describen la instalación y el modo sin conexión; `logo-512.png` debe conservar dimensiones 512×512. `public/publicidad.html` es la página de entrada publicitaria en español, inglés, portugués, alemán, japonés, chino e hindi; su CTA “Jugar” abre la app. El botón de instalación del menú usa `beforeinstallprompt` cuando está disponible y muestra instrucciones para Safari/iOS.

El contenido publicable está en `front/dist/`, versionado mediante excepciones específicas en el `.gitignore` raíz. `config.txt` sirve `/dino-rewind/publicidad`, el manifiesto, el service worker y los recursos de esa carpeta; el mismo archivo se mantiene idéntico en `delivery_aldama` para el VPS.

## Fondos continuos, miniaturas y daño enemigo

- `backdropCatalog.ts` relaciona la clave estable de cada mundo con su escena del atlas de 1672×941, compartida por juego y miniaturas. Evita usar el ordinal de las 16 épocas sobre un atlas anterior con otra distribución. Las épocas acuáticas reutilizan escenarios submarinos; las nuevas épocas comparten arte existente compatible.
- El recorte usa coordenadas enteras y un píxel de margen para evitar contaminación de celdas vecinas. El paralaje alterna copias reflejadas: ambos lados de cada unión comparten el mismo borde y mantienen su orientación al cruzar un ciclo de desplazamiento.
- `WorldBackdrop.tsx` reutiliza ese recorte en las tarjetas de mundo y en la tarjeta de continuar; conserva número, bloqueo y etiquetas existentes. Los fondos originales no se editaron.
- Todo enemigo vivo causa daño por contacto, con escudo e invulnerabilidad temporal de 1,35 s. Se retiró la excepción `harmless` del contrato, simulación, render, Maker y los veinte enemigos que la declaraban. Los borradores antiguos que aún tengan ese campo siguen siendo utilizables y ya no anulan el daño ni el combate.
- El impulso de nado y su límite ascendente son 80 px/s. Una brazada aislada en agua quieta sube aproximadamente 38 px; mantener pulsado no repite brazadas y las pulsaciones sucesivas no acumulan velocidad. El hundimiento, las corrientes y la respiración conservan sus reglas.
- El smoke `tests/browser.mjs` verifica miniaturas reales y compara píxeles de 48 uniones en los 16 mundos antes de comprobar partida, pausa y vista horizontal.

## Video después de la intro de 8bits Memories

- Tras terminar la escena Phaser de presentación de 8bits Memories, la vista `introVideo` reproduce `public/video/intro.mp4`. Al terminar continúa al título normal. No muestra controles visibles de reproducción; si autoplay está bloqueado, tocar el video o usar Enter/Espacio lo inicia sin agregar controles de pausa.
- El botón «No volver a mostrar» guarda una preferencia local y lleva al título. En aperturas posteriores la app omite el video. La preferencia vive fuera del perfil para no sincronizarla entre dispositivos.
- La etiqueta accesible y el botón se traducen en `src/i18n/*.json` para los siete idiomas.
- Al terminar o esconder el video, la capa de video se difumina y desenfoca mientras el título aparece debajo; la transición respeta `prefers-reduced-motion`.
- El build web incorpora el MP4 en `dist/video/intro.mp4`; sincronizar Capacitor con `npx cap sync` para incluirlo en Android e iOS.

## Diálogos RPG de campaña

- Tras pulsar comenzar, el título abre el prólogo global en un `SwipeableDrawer` inferior. Antes de entrar por primera vez a cada mundo de una sesión se presenta su diálogo; al terminar se inicia la misión seleccionada.
- El drawer narrativo ocupa la pantalla completa con «Omitir» arriba a la derecha. Cada turno muestra una escena de fondo tomada del atlas de esa época, Chrono y el hablante una sola vez en escena, retrato, nombre y texto traducido, con avance y «No volver a mostrar» al estilo de la referencia RPG.
- Chrono usa su sprite; los antagonistas usan el sprite de jefe del mundo (con fauna de época en mundos sin jefe). La madre y el eco temporal tienen retratos pixel art transparentes en `public/art/chrono-mother-portrait.png` y `public/art/temporal-echo-portrait.png`. `voices.mp3` acompaña cada turno.
- «No volver a mostrar» se guarda en una preferencia local independiente: una clave para la historia global y una por mundo. Los diálogos también se marcan como vistos durante la sesión para que reintentos y navegación no los repitan.
- Los textos viven en `src/i18n/*.json` para es, en, pt, de, ja, zh e hi. Las líneas por mundo se apoyan en el catálogo traducido existente y conectan los núcleos, las épocas y sus guardianes con la trama de Chrono.

## Pendientes manuales

- Pruebas en dispositivos físicos y emuladores, orientación, rendimiento, audio y safe areas.
- Generar recursos definitivos de icono/splash en `resources/` y firmar builds de tienda.
- Pruebas humanas de duración real de las misiones, balance, medallas, jefes y accesibilidad; revisión visual final.
- Configurar `VITE_API_URL`, HTTPS y CORS del backend en el entorno de despliegue.

## Música de campaña de 16 bits

- `services/music-manifest.json` configura las siete pistas locales por escena y mundo: título, océano, dosel, roca/estepa, extinción, hielo y guardián. El tema acuático es una composición original generada con Sound; las otras seis pistas reorquestan las notas originales de DinoRewind con flauta, marimba, percusión de madera/piedra y bajos suaves. No usan melodías de juegos de referencia.
- `services/audio.ts` decodifica MP3 en Web Audio, repite los buffers y hace entradas/salidas graduales al cambiar de pista. Pausa, volumen cero y pestaña oculta detienen la reproducción y conservan su posición; las solicitudes obsoletas se cancelan. La caché conserva como máximo dos buffers y el cambio de snapshot no reinicia la canción.
- Los MP3 viven en `public/audio/music/`. Originales, WAV finales y medidas viven en `artifacts/audio/`; los archivos privados de continuación quedan fuera de Git y de `public/`. `tools/export-music.py` permite repetir la edición de timbres y exportación; instalar sus herramientas en un entorno temporal con `pip install -r tools/requirements-audio.txt`.
- `node tests/campaign-browser.mjs` comprueba decodificación, duración, pico y RMS de los siete MP3 y dibuja escenas de agua, lianas, extinción e hielo. Requiere Vite en 5188 y Chrome CDP en 9338, configurables con `DINO_TEST_URL` y `DINO_CDP_URL`; guarda evidencia en `artifacts/campaign/`.

## Sprites de entorno, lianas, nubes y huecos

- `public/art/environment-atlas.png` contiene 30 dibujos con transparencia: vegetación, hongos, materiales, roca plana, nube, objetos de misión, liana, espinas, checkpoint, mecanismo, caja, roca y portal. `game/data/environment-frames.json` conserva las dimensiones y el recorte de cada uno. Plantas y objetos mantienen proporción; las plataformas usan nueve secciones con repetición de textura y extremos conservados. El render limita los parches a la cámara.
- `environmentArt.ts` dibuja plantas desde imágenes con balanceo alrededor de la base. Los coleccionables flotan y brillan; objetos y materiales tienen destellos leves. Movimiento y brillo decorativos respetan movimiento reducido. El balanceo de las lianas sigue siendo física jugable.
- Plataforma `cloud`: colisión desde arriba, se desvanece y desaparece tras tres segundos acumulados de contacto, sin consumir tiempo al estar fuera. Su duración usa tiempo real de simulación y no se extiende con el poder slow. Se restaura al reiniciar la misión.
- `Mission.vines?`: lista de `{id,x,y,length,amplitude,period,phase}`. `terrain.ts/vinePoint` comparte el péndulo con simulación y render. Arriba o ataque cerca de la cuerda permite morderla, arriba/abajo cambia la altura y salto suelta al personaje con impulso. La pose de mordida y dientes coinciden con el punto de agarre. Hay bloqueo breve para no agarrarla otra vez inmediatamente.
- `Mission.gaps?`: lista de `{id,x,w}`. Los huecos se restan de plataformas de suelo y zonas de agua, conservando los puentes elevados y sin modificar los arrays originales. La vegetación de suelo que queda sobre el hueco se oculta al jugar y aparece tenue en el editor para poder recolocarla. Se colocan, mueven, redimensionan y eliminan desde Maker, con deshacer/rehacer y persistencia JSON. No se pueden superponer a inicio, meta ni checkpoints. El Maker usa la misma geometría y muestra el vacío delimitado.
- El Maker añade herramientas de lianas, huecos y coleccionables. Los tres fósiles obligatorios se pueden mover y se conserva al menos un reloj. Los materiales de madera se ofrecen desde el Carbonífero; los materiales de hielo en periodos compatibles. Las nubes son un recurso ficticio y se ofrecen desde las épocas costeras, por encima del agua. Las lianas solo aparecen en los periodos boscosos definidos por el catálogo; hierba desde el Paleógeno, hongos desde el Carbonífero. Los borradores antiguos mantienen sus materiales existentes.
- La campaña incorpora rutas opcionales con nubes, lianas y vegetación compatible, todas con coordenadas en JSON. No se introducen niveles en TypeScript.
- La simulación emite un evento independiente cuando Chrono recibe daño o su escudo absorbe un golpe. `runtime` lo transmite al presenter y `services/haptics.ts` utiliza `@capacitor/haptics` en Android/iOS y `navigator.vibrate` donde existe en web. Respeta la preferencia de vibración; golpear a un jefe no activa este evento.
- `node tests/environment-browser.mjs`: con Vite en `127.0.0.1:5188` y Chrome CDP en `127.0.0.1:9238`, comprueba filtros, huecos, lianas, escudos, nubes, guardado, modo de prueba, anchura móvil, render animado, agarre y vibración web con doble. Crea capturas en `artifacts/environment/`. Usa un perfil de Chrome desechable; inicializa las preferencias y borradores de ese origen.

## Guardianes y reloj global persistente

`game/data/temporal-cycle.json` configura 4320 s de juego activo por ciclo. La simulación recibe el presupuesto al iniciar y emite `globalRemaining` en el snapshot. `models/temporalCycle.ts` valida migración, descenso monótono, formato y rebobinado. El presenter guarda el contador con el perfil local aproximadamente cada segundo y fuerza guardado en pausa, resultado, salida y cierre de página. Cambiar o reiniciar una misión no lo repone; relojes y checkpoints solo afectan el estado local de la misión. El Maker no consume este presupuesto.

A cero se pierde por anomalía antes de evaluar el portal. Menú y resultado ofrecen rebobinar solo al agotarlo: restaura el presupuesto, incrementa el ciclo y mantiene progreso permanente. El HUD presenta tiempo global, borde de anomalía, recarga del rugido y consejos de apertura. Los 16 guardianes usan hojas regionales existentes de cuatro cuadros y reglas de `boss.roar` en JSON. Mecánicas y límites en `006-boss-combat.md`; traducciones en los siete idiomas.

`tests/temporal-cycle-browser.mjs` usa Vite 5188 y Chrome CDP 9338, configurables con `DINO_TEST_URL` y `DINO_CDP_URL`. Comprueba cuatro botones, rugido, pausa, expiración, rebobinado, récords conservados y persistencia tras recargar, además de sprites y golpes en las 16 arenas. Evidencia en `artifacts/encounters/`.
