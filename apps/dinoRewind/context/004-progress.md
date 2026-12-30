# Progreso Dino Rewind

## Revisión de narrativa y combate — 24 diciembre 2026

- Diálogos como escenas de pantalla completa, escenario regional, personajes enfrentados, retrato ampliado y caja pixelada inferior. Prólogo basado en las specs con objetivo explícito de reunir núcleos, reconstruir el portal y proteger a la manada. Siete idiomas.
- Diálogos de jefe al llegar a la arena, con pausa real de reloj/simulación y continuación sin reiniciar la misión. Maker los omite y se conserva la preferencia de omitir una historia.
- Trece jefes con ciclo local, entrada segura, avisos, dirección bloqueada al atacar, desplazamientos/saltos por especie y recuperación; vida base progresiva 10–17 en JSON y ajuste por dificultad. Invulnerabilidad entre golpes, daño de mordida 1 y coletazo 1,25; interruptores ayudan hasta 40 % de vida. Animación con hojas regionales y estados de impacto.
- `npm run build`: correcto. `npm test`: 54/56 correctas; pasan las cuatro pruebas de combate, incluidas las trece especies. Dos fallos anteriores de estrellas/progreso en `catalog.test.ts` esperan 2 estrellas y reciben 1; no se modificó ese modelo ni esas pruebas. La suite completa no se considera aprobada.
- `node tests/dialogue-browser.mjs`: correcto en Chrome: escena completa, caja inferior, dos personajes, móvil sin overflow, un encuentro y reloj pausado. Sin excepciones de JavaScript. Capturas en `front/artifacts/dialogue/`. No se realizaron pruebas en dispositivo físico ni se generaron paquetes nativos.

Archivos de esta revisión: `front/src/views/StoryView.tsx`, `front/src/styles.scss`, `front/src/presenters/useDinoPresenter.ts`, `front/src/game/{bridge,runtime,pixelArt,simulation,types}.ts`, JSON de misiones con jefes y siete archivos de traducción; `front/tests/{game.test.ts,dialogue-browser.mjs}`; contexto 003/004/006 y capturas. No hubo Git, escrituras a bases de datos ni cambios en otras aplicaciones. El balance cuenta con pruebas de reglas; la dificultad percibida requiere jugar los recorridos completos.

## Estado general

Implementación del frontend web/Capacitor rediseñada a 16 misiones largas en 16 mundos, con simulación determinista, combate direccional, mecanismos, rompibles, bloques movibles, jefes, checkpoints, poderes, museo, campaña por actos, internacionalización completa y backend NestJS de identidad/progreso. Los proyectos nativos Android e iOS están generados y sincronizados.

## Evidencia ejecutada (21 de diciembre de 2026)

- `front npm test`: **28 pruebas, 28 correctas, 0 fallidas** con Vite 6.4.6 SSR y Node 22. Incluye catálogo de 100 misiones, 13 mundos, validación de datos opcionales y malformados, paridad de claves de los 7 idiomas de interfaz y juego, métricas de campaña con núcleos perfectos, determinismo, física, superficies, salto, checkpoints, combate con mordida/coletazo, rompibles, interruptores de presión, selección de poder, jefes, oxígeno y ejecución de las 100 misiones.
- `front npm install --ignore-scripts`: dependencias instaladas localmente en `front/node_modules` desde `package.json`, `vendor/common-lib-1.1.74.tgz` y registro npm; se generó `package-lock.json` local. Se eliminaron enlaces simbólicos previos a `delivery_aldama` que provocaban 403 de Vite al servir `CommonLib.css` fuera de la raíz del proyecto.
- `front npm run build`: correcto. `tsc -b` sin errores y Vite generó `dist/` (531 módulos).
- Servidor Vite de comprobación en puerto alterno: `/` y `/node_modules/common-lib/build/CommonLib.css` respondieron HTTP 200.
- `src/main.tsx`: en desarrollo desregistra service workers heredados y limpia Cache Storage al iniciar, evitando que un `sw.js` antiguo de otra app en `localhost:5173` intercepte peticiones.
- `npx cap add android`: correcto; proyecto Android creado y assets copiados.
- `npx cap add ios`: correcto; proyecto Xcode creado, assets copiados y dependencias CocoaPods actualizadas.
- `npx cap sync`: correcto tras la compilación final.
- JSON de misiones y locales parseados correctamente antes de las pruebas.
- Backend: el validador de progreso ahora conserva IDs históricos 1–100 y acepta los IDs nuevos 101–116. No se conectó a base de datos.

No se ejecutaron pruebas unitarias, compilaciones nativas, pruebas en dispositivos o partidas humanas; la duración real de cuatro a cinco minutos por misión no está verificada. Tampoco se conectó ni escribió PostgreSQL. No se ejecutaron comandos Git.

## Cambios implementados en esta ronda

- Contratos: `Breakable`, `Mission.breakables`, `Mission.movables`, `PlayerState.maxHealth`, `PlayerState.attackKind`, `GameSnapshot.difficulty` y sonido `break`.
- Simulación: salud por dificultad, mordida/coletazo con `attackBox`, rompibles como bloqueadores destruibles, presión activada por jugador o bloque movible, patrones de jefe, checkpoint que restaura salud y estado, selección de poder.
- Datos: rompibles añadidos a misiones 10, 34, 50, 55, 70, 90 y 100; bloques movibles a misiones 59 y 100.
- Catálogo: validación condicional de `movables` y `breakables` opcionales, y validación completa de `powers` cuando existe.
- Presentación: barra de jefe, medidores de energía/oxígeno, selector de poder, campaña en 3 actos, museo ampliado, resultado con récord/checkpoint/final secreto, ayudas en Aventura.
- i18n: nuevas claves en los 7 idiomas y textos narrativos `story.w1..w13`.
- Pruebas nuevas de i18n, métricas, salud, checkpoint, combate, rompibles, presión, poderes y validación de datos opcionales.
- Documentación: creados `001-architecture.md`, `003-frontend.md` y este `004-progress.md`; actualizados README y trazabilidad de campaña.

## Archivos principales tocados

- `front/src/game/types.ts`, `catalog.ts`, `simulation.ts`, `pixelArt.ts`
- `front/src/models/campaignMetrics.ts`
- `front/src/services/audio.ts`
- `front/src/presenters/useDinoPresenter.ts`
- `front/src/views/GameView.tsx`, `DrawerViews.tsx`
- `front/src/main.tsx` (limpieza de service workers legados en desarrollo)
- `front/src/styles.scss`
- `front/package-lock.json` (instalación local reproducible)
- `front/src/i18n/{es,en,pt,de,ja,zh,hi}.json`
- `front/src/game/locales/{es,en,pt,de,ja,zh,hi}.json`
- `front/src/game/data/*.json` en las misiones indicadas
- `front/tests/catalog.test.ts`, `front/tests/game.test.ts`
- `front/android/`, `front/ios/` (generados por Capacitor)

## Pendientes y riesgos

- Sin compilación Gradle/Xcode ni firma de tienda; requiere SDK, certificados y credenciales externas.
- Recursos visuales definitivos de icono/splash en `front/resources/` aún no definidos.
- El balance de tiempos, medallas, jefes y dificultad necesita partidas humanas y ajuste de datos si corresponde.
- Los desbloqueos cosméticos no tienen catálogo ni requisitos concretos en el GDD; las recompensas narrativas sí están implementadas. Confirmar con producto antes de añadirlos.
- El backend no se ha probado contra PostgreSQL real; la concurrencia, sincronización entre dispositivos y despliegue requieren un entorno autorizado.
- El smoke CSP/CDP `tests/browser.mjs` no se ejecutó en esta ronda; requiere servidor Vite y Chrome con depuración remota.

## Próximos pasos

1. Abrir `front/android` y `front/ios` en Android Studio/Xcode, ejecutar en simulador/dispositivo y corregir detalles visuales o nativos.
2. Hacer una pasada humana de las 16 misiones, especialmente jefes, checkpoints y el final secreto.
3. Preparar un entorno de staging con PostgreSQL y aplicar SQL solo tras autorización; probar registro, sincronización y eliminación de cuenta.
4. Definir arte final de iconos/splash y firma de builds.

## Cambio de estrategia de campaña y Maker

- Campaña JSON consolidada a 16 misiones/épocas: se añadieron Ediacárico, Cretácico medio y Holoceno; cada misión agrupa las secciones previas de su mundo y tiene un reloj inicial de 300 s y múltiples checkpoints.
- El progreso legado 1–100 se convierte en récords agrupados por mundo; la campaña nueva usa claves 101–116 para conservar las partidas remotas sin colisiones. El backend acepta ambas bandas de claves.
- Maker local: borradores validados, control de longitud/reloj, edición de plataformas y checkpoints, exportación JSON, prueba sin afectar progreso y controles de checkpoint durante el juego.
- Build actual: `npm run build` completó TypeScript y Vite.
- Pendiente: partidas humanas para comprobar que cada recorrido dura al menos 4–5 minutos; la configuración del reloj es 300 s pero no demuestra ese tiempo de finalización. Ejecutar la suite ajustada a la campaña de 16 niveles.

## Editor visual, controles y personaje

- Maker aparece directamente en la navegación. El escenario desplazable permite colocar plataformas/checkpoints y arrastrar plataformas, checkpoints, inicio y meta; conserva guardado local, exportación JSON y prueba de misión.
- Chrono sigue usando su hoja original `front/public/art/dino.png`; no se sustituyó por el personaje de referencia. La simulación expone las poses de agacharse y mirar arriba; agacharse reduce la velocidad de movimiento en suelo.
- La primera versión de sprites tenía diez retratos por época en `front/public/assets/enemies/<worldKey>/spritesheet.png`; en la continuación esos atlas legados se preservaron bajo `front/artifacts/sprites/legacy-enemy-atlases/` y el runtime pasó a cargar sheets animados por especie.
- Controles táctiles: joystick de 8 direcciones para desplazamiento, subida/bajada, agacharse y mirar arriba; botones separados para salto, ataque y poder.
- `front npm run build`: correcto tras estos cambios. No se ejecutó la suite unitaria.

## Verificación de sprites y animación

- `public/art/dino.png` es una hoja de 1152×864 con cuadrícula 6×6. Se corrigió el recorte del jugador, que asumía ocho columnas y mezclaba cuadros de varios dinos.
- Cada especie enemiga conserva una ilustración dentro de la cuadrícula 4×4 por época; no son secuencias ilustradas completas. En partida el render aplica movimiento procedural según tipo de enemigo y la simulación ya desplaza patrulleros, nadadores, voladores, saltadores y atacantes. Los enemigos con ataque también generan el proyectil configurado.
- Se agregaron pruebas de límites y avance de cuadros de Chrono, variación de pose para los seis tipos de enemigos y desplazamiento/disparo de enemigos.
- `front npm run build`: correcto.
- Pruebas enfocadas de sprites, poses, patrulla y disparo: 3 correctas, 0 fallidas.
- `front npm test`: 29 correctas y 2 fallidas. Las fallas están en expectativas previas de métricas/progreso de campaña (`completion awards stars...` y `cloud and local progress merge...`); no corresponden a sprites, movimiento o combate.
- No se realizó una pasada visual interactiva en navegador/dispositivo en esta verificación.

## Continuación de spritesheets animados

- Se conserva el original `front/public/art/dino.png`. Su contenido visible tiene 30 componentes de Chrono que desbordan los límites de filas regulares; se normalizaron en `front/public/art/dino-frames.png`, una cuadrícula transparente de 6×5 con los cuadros completos alineados por los pies. `pixelArt.ts` usa ciclos de espera, caminar, correr, ataque y salto dentro de esos 30 cuadros; agacharse y mirar arriba ajustan la pose con el mismo arte.
- Cada una de las 16 épocas tiene un atlas fuente conservado en `front/artifacts/sprites/enemy-atlases/<worldKey>.png` y diez PNG individuales en `front/public/assets/enemies/<worldKey>/<species>.png`. Cada PNG individual contiene cuatro cuadros de movimiento horizontal con transparencia real. Las hojas se separaron de los atlases y se quitó el fondo claro conectado al borde; las filas del personaje principal se aislaron para no dejar fragmentos de la especie vecina.
- `runtime.ts` carga las diez hojas del periodo y `pixelArt.ts` anima sus cuatro cuadros en ciclo según tipo de enemigo. Se mantiene el desplazamiento y ataque de la simulación.
- Validación de recursos: 16 atlas maestros transparentes, 160 hojas individuales de 4 cuadros y atlas normalizado de Chrono (1152×720); se compararon cuadros adyacentes y se comprobó transparencia en los extremos.
- `npm run build`: correcto.
- `npm test`: 30 pruebas correctas y 2 fallidas en métricas/progreso de campaña (`completion awards stars...` y `cloud and local progress merge...`), las mismas fallas previas no relacionadas con sprites.
- No se realizó una pasada interactiva en navegador o dispositivo. Falta confirmar en partida el encuadre visual a tamaño real y el ritmo de los ciclos.

## Recuperación e integración tras el error 502 (21 de diciembre de 2026)

Se recuperó el último encargo completo leyendo por líneas el registro local, sin modificar el historial. El registro terminaba tras reparar sprites y comprobar sus recortes; los archivos actuales también contenían los cambios de Maker, agua, vegetación, traducciones y pruebas de aquella ronda. Se conservaron esos cambios y se continuó con revisión, correcciones puntuales y validación integrada.

### Comportamiento confirmado

- 160 hojas de enemigos, con 640 cuadros completos y margen transparente; Chrono con 30 cuadros completos y pies alineados. Revisión independiente de los PNG existentes, sin regenerar arte.
- Tamaños compartidos por render, colisiones y Maker: cuadro lógico 24 px, T. rex tres cuadros de altura, mamut dos y oso pardo uno.
- Natación con hundimiento y brazadas por pulsación; oxígeno según posición de la cabeza, recuperación en superficie/aire y daño al agotarse. Checkpoints acuáticos restauran salud y oxígeno.
- Decoración explícita en las 16 misiones y paleta compatible con cada época. El Maker tiene miniaturas, selección de plataformas/superficies, longitud en cuadros, agua/aire/espinas, arrastre, redimensionado y deshacer/rehacer.

### Correcciones nuevas de la recuperación

- `front/src/models/missionMaker.ts`: una misma resolución de apoyo/agua valida colocación y movimiento de checkpoints. Se rechaza colocar uno sobre un hueco antes de insertarlo.
- `front/src/presenters/useMakerPresenter.ts`: un fallo del autoguardado activa el mensaje de error existente.
- `front/src/styles.scss`: fondo explícito para hacer legibles los botones durante una prueba del Maker.
- `front/tests/game.test.ts`: regresión de checkpoints sin apoyo, con plataforma y bajo el agua.
- `front/tests/maker-browser.mjs`: idioma y borradores iniciales reproducibles en perfil desechable; reselección tras rehacer; manejo del cambio de etiqueta del botón Guardar; fallo de almacenamiento simulado, conservación de ediciones y progreso intacto al volver del juego.
- Contexto actualizado en `README.md`, `003-frontend.md` y este documento. Assets web de `dist/`, `android/app/src/main/assets/public/` e `ios/App/App/public/` renovados mediante build y Capacitor; configuraciones/plugins nativos sincronizados.

### Validación ejecutada

- `npm test`: **39 pruebas, 37 correctas y dos fallidas**. Son las dos fallas previas `completion awards stars...` y `cloud and local progress merge...`: las expectativas usan dos fósiles y tiempos de medalla de la campaña antigua para esperar dos estrellas. No se cambió la puntuación ni esas pruebas ajenas a sprites/Maker/agua.
- `node --test-name-pattern='Maker|swim|underwater|oxygen|species|visual mission|decoration|Chrono' node_modules/.test-dist/game.test.js`: **10 correctas, cero fallidas**.
- `node tests/maker-browser.mjs`: correcto en Chrome headless con perfil temporal. Comprueba añadir plataforma, deshacer/rehacer, redimensionar de 96 a 144 px, paleta de diez especies, dos plantas del Ediacárico, colocar fauna/vegetación, error de autoguardado y recuperación, probar una misión acuática, volver conservando ediciones y progreso intacto, y ausencia de desbordamiento horizontal a 844×390. Cero excepciones de ejecución.
- Capturas revisadas en `front/artifacts/browser-maker/`; `results.json` es el resultado vigente. `failure.json` y `failure.png` conservan evidencia del intento previo fallido por suponer inglés mientras el navegador detectaba otro idioma.
- `npm run build`: TypeScript y Vite correctos, 545 módulos.
- `npx cap sync`: Android, iOS y web correctos, incluido `pod install`.

No se ejecutó Git ni se accedió a bases de datos. No se compilaron binarios nativos ni se probaron dispositivos físicos. Quedan la revisión humana del balance/animación de las 16 misiones, las dos pruebas antiguas de puntuación y los pendientes de firma/tiendas ya documentados.

## Escenarios, daño enemigo y brazada suave (21 de diciembre de 2026)

### Cambios y archivos

- `front/src/game/backdropCatalog.ts` (nuevo): recortes enteros del atlas por clave de época y disposición alternada de copias reflejadas para paralaje continuo. Corrige tanto el borde vertical entre repeticiones como la asignación de escenas tras ampliar la campaña a 16 mundos.
- `front/src/components/WorldBackdrop.tsx` (nuevo), `front/src/views/MenuView.tsx` y `front/src/styles.scss`: las miniaturas de mundos y la tarjeta de continuar muestran el escenario utilizado en partida. Se retiraron los soles/montañas de sustitución y sus estilos.
- `front/src/game/pixelArt.ts`: usa los recortes y el paralaje compartidos; elimina la presentación de enemigo inofensivo en el fallback.
- `front/src/game/simulation.ts`, `front/src/game/types.ts`, `front/src/game/catalog.ts` y `front/src/models/missionMaker.ts`: todos los enemigos hacen daño por contacto y se pueden combatir. Se elimina la excepción de inofensivos; los campos antiguos de borradores no alteran estas reglas. Se mantienen escudo, dash e invulnerabilidad temporal.
- `front/src/game/data/{01-ediacaran,03-ordovician,04-silurian,08-triassic,09-jurassic,12-lateCretaceous,13-paleogene,14-neogene,15-quaternary}.json`: se quitaron veinte marcas `harmless`, incluidas las diez del primer mundo. Se conservaron posiciones, especies y comportamientos.
- `simulation.ts`: brazada reducida de una velocidad efectiva de 145 a 80 px/s hacia arriba. En agua quieta una pulsación sube unos 38 px, frente a unos 124 px anteriormente. Los impulsos no se suman y se conserva la necesidad de soltar y volver a pulsar.
- `front/tests/game.test.ts`: regresiones de continuidad/orientación del fondo, daño por contacto de los 160 enemigos de campaña, compatibilidad con `harmless` antiguo, escudo/invulnerabilidad, combate y recorrido suave de una brazada.
- `front/tests/browser.mjs`: comprueba cuatro miniaturas de escenario y la de continuar, ausencia de sustitutos geométricos y continuidad de píxeles en las uniones del fondo. Capturas y reporte en `front/artifacts/browser/`.
- Contexto actualizado en README, `003-frontend.md` y este documento; distribución web y copias de assets Android/iOS actualizadas con build y Capacitor.

### Evidencia

- `npm test`: **42 pruebas, 40 correctas y las mismas dos fallas preexistentes** de puntuación/progreso (`completion awards stars...` y `cloud and local progress merge...`). Las tres regresiones nuevas pasan.
- `node --test-name-pattern='backdrops|campaign enemy|swim|underwater|oxygen|Maker|visual mission' node_modules/.test-dist/game.test.js`: **9 correctas, cero fallidas**.
- `node tests/browser.mjs`: correcto; 16 mundos y **48 uniones verificadas píxel a píxel**, cinco miniaturas reales, pausa que conserva el reloj, un canvas, tres controles táctiles y cero excepciones. Captura de menú revisada visualmente.
- `npm run build`: TypeScript y Vite correctos, 547 módulos.
- `node tests/maker-browser.mjs`: correcto después de suavizar la brazada; colocación, guardado, prueba acuática y regreso al Maker conservando ediciones, sin modificar progreso ni producir excepciones.
- `npx cap sync`: Android, iOS y web correctos, incluido `pod install`.

Las épocas que comparten ilustración siguen compartiéndola; no se generó arte nuevo. Pendientes la prueba física de Android/iOS y el ajuste humano fino del balance. No se ejecutó Git ni se accedió a bases de datos.

## Video de intro de 8bits Memories (21 de diciembre de 2026)

- Se inserta `front/public/video/intro.mp4` (6.7 MB) después de la escena de presentación “8bits Memories”; al terminar pasa al título usual de Dino Rewind.
- Se agregó el estado de vista `introVideo` en el presenter y se muestra el MP4 en un elemento HTML adaptable, a pantalla completa y con `playsInline`, controles nativos y opción de omitir. Si el navegador bloquea autoplay con audio, el usuario puede iniciar el video desde los controles.
- Etiqueta accesible y texto de omisión añadidos en los siete archivos de idioma. Build y tipos TypeScript comprobados con `npm run build`; JSON de los siete idiomas validado. No se ejecutaron pruebas por tratarse de una integración pequeña y no haberse solicitado pruebas.
- `npx cap sync`: sincronización de assets Android, iOS y web correcta, con `pod install` completado.
- Contexto actualizado en `003-frontend.md` y en este registro. Pendiente reproducción manual en Safari/iOS y dispositivos nativos.

### Ajuste de reproducción del video

- Se ocultaron controles HTML del MP4. El video se reproduce automáticamente cuando el navegador lo permite; si autoplay está bloqueado, un toque o Enter/Espacio sobre el video lo inicia sin mostrar controles de pausa.
- La acción ahora dice «No volver a mostrar». Guarda `dino-rewind.intro-video-hidden.v1` en el almacenamiento local, que no se sube al perfil ni se sincroniza. En futuros arranques del mismo dispositivo la escena de 8bits Memories pasa al título sin mostrar el video.
- Traducción actualizada en los siete idiomas. `npm run build` pasó y `npx cap sync` actualizó correctamente Android, iOS y web.

### Transición difuminada al título

- Al terminar el video o usar «No volver a mostrar», el título se monta debajo del video y la capa se desvanece con desenfoque durante 600 ms. El cambio de estado sucede al terminar la animación y usa una duración de 1 ms cuando el dispositivo solicita movimiento reducido.

## Controles numéricos del Maker (21 de diciembre de 2026)

- Los campos de posición X/Y, largo y alto del inspector, además de duración y ancho del nivel, ahora incluyen botones `+` y `−` estilo carrito. Los campos geométricos incrementan por píxel. El valor se conserva como borrador mientras se teclea y se aplica al confirmar o salir del campo, sin que el snap de arrastre cambie lo escrito.
- Las etiquetas accesibles «Aumentar» y «Disminuir» están en los siete idiomas. Implementado en `front/src/views/MakerView.tsx`, `front/src/views/maker.scss` y `front/src/i18n/*.json`; descrito en `003-frontend.md`.
- Validación: `npm run build` pasó y `npx cap sync` sincronizó web, Android e iOS.

## Diálogos de historia

- Añadido un prólogo RPG global de siete turnos después de comenzar desde el título y una escena de tres turnos antes de la primera misión de cada uno de los 16 mundos por sesión.
- Los parlamentos incluyen a Chrono, su madre, el eco temporal y guardianes de mundo. Los textos están en los siete idiomas y los mundos reutilizan el resumen de época existente para mantener coherencia con la campaña.
- La escena narrada ocupa pantalla completa y presenta «Omitir» arriba a la derecha. Cada turno muestra fondo de época y no duplica a Chrono cuando habla; los retratos de la madre y el eco temporal acompañan sus sprites de escena y los guardianes usan sprites de época.
- `voices.mp3` acompaña cada turno. «No volver a mostrar» guarda de forma local e independiente el prólogo global y la historia de cada mundo.
- Validación: `npm run build`, comprobación de 7 líneas globales y 16 × 3 líneas en cada idioma, y `npx cap sync` en Android, iOS y web.

## Entorno con sprites y vibración (22 de diciembre de 2026)

- Atlas transparente de 30 sprites y catálogo de recortes; render de plantas, materiales, plataformas, roca plana, nubes, objetos, obstáculos, checkpoints y portal compartido entre juego y Maker. Las texturas de plataformas se repiten conservando extremos; las plantas mantienen proporciones. Balanceo y brillo desactivables mediante movimiento reducido.
- Nubes que desaparecen a los 3 segundos acumulados de pisadas; lianas con posición física de péndulo, mordida, trepa y salto para soltar; huecos que recortan suelo y agua sin borrar plataformas originales ni puentes altos. Nuevos datos opcionales `vines` y `gaps` compatibles con misiones y borradores anteriores.
- Maker con lianas, huecos y objetos adicionales, edición por píxel, controles de longitud/balanceo/periodo de lianas, y catálogo por época. Los puntos seguros no admiten huecos. Corregido el foco que volvía a seleccionar una plataforma al colocar otra pieza sobre ella.
- La campaña muestra rocas planas y, en épocas terrestres compatibles, nubes opcionales, lianas, hongos y hierba. Los recursos nuevos están guardados en la aplicación y sus coordenadas viven en los JSON.
- `@capacitor/haptics` añade vibración en golpes recibidos y escudo; el presenter respeta preferencias. El evento es distinto al sonido de daño de jefes. En web se usa Vibration API cuando está disponible.
- Traducciones nuevas en los siete idiomas. Corregida la clave faltante `dialogue.characters.enemy` de los cinco idiomas que no la tenían.
- `npm test`: 50 pruebas, 48 pasan y siguen las dos fallas de puntuación previamente documentadas (`completion awards stars...` y `cloud and local progress merge...`). Las ocho regresiones nuevas de entorno pasan.
- `node tests/environment-browser.mjs`: pasó colocación, filtrado por época, guardado/prueba de nubes/lianas/huecos/escudo, anchura móvil, render animado, agarre y vibración web mediante doble. Capturas revisadas en `front/artifacts/environment/`.
- Corregida una regla CSS heredada que imponía 65 px a los recortes SVG internos de la paleta y mostraba sprites vecinos en las miniaturas. El estilo se limita al SVG exterior; el smoke de Chrome cubre este caso.
- `npm run build`: pasó. `npx cap sync`: pasó en Android, iOS y web; ambos proyectos nativos incluyen Capacitor Haptics 7.0.5 y el atlas coincide con el recurso fuente. Pendiente comprobar vibración física en Android/iOS; la API web no está disponible en todos los navegadores.
# Agua por encima del escenario (22 de diciembre de 2026)

- El campo Y del agua en Maker admite valores desde -270 px. Al mover el agua mantiene el borde inferior y aumenta su alto; esto permite cubrir la superficie desde fuera de pantalla y dejar al personaje siempre sumergido.
- El catálogo valida rectángulos de agua por separado: admite Y negativo y mayor altura dentro de límites, sin ampliar el rango de las demás piezas.
- El borde superior de la simulación mantiene al personaje dentro de la pantalla incluso con corrientes ascendentes o al trepar lianas; el agua que lo cubre sigue consumiendo oxígeno.
- Prueba focal cubre movimiento del agua, borde inferior, validación de misión, límite superior y reducción normal de oxígeno bajo el agua.

# Grupos de embestida del Maker (22 de diciembre de 2026)

- Al elegir el comportamiento de embestida, el Maker coloca tres enemigos nativos de la época espaciados y con dirección izquierda/derecha configurable.
- `Enemy.chargeDirection` conserva el sentido en borradores y exportaciones. La simulación muestra el aviso de carga y desplaza al grupo a través del nivel, reingresando desde el extremo contrario al salir.
- Las pruebas cubren el grupo de tres, su orden espacial, las dos direcciones y el movimiento en runtime.
- La paleta separa la herramienta **Embestida** de Fauna. Al seleccionar un checkpoint aparece **Probar desde esta marca**, que inicia la prueba desde el punto seleccionado sin sobrescribir el inicio guardado del borrador.
- Se corrigió la fase de embestida para IDs largos aleatorios del Maker: el desfase ahora usa un hash acotado en vez de convertir todos los dígitos del ID en un número grande. El grupo avanza todo el tiempo salvo durante el aviso breve previo a la carga.

# Campaña exigente, mínimo 3:30 y nueva música (30 de diciembre de 2026)

- Rediseñados los 16 JSON de misión, conservando los 13 guardianes: 25.412–26.507 px en agua y 48.000 px en tierra, 198–339 enemigos y 10–13 checkpoints por misión. Encuentros de fauna, saltos, obstáculos, plataformas móviles/derrumbables, mecanismos y lianas se intercalan con refugios. Todo el terreno continúa en JSON, sin niveles ocultos en TypeScript.
- Una prueba de presupuesto de movimiento comprueba que ninguna ruta completa pueda terminar en menos de 210 s, incluso concediendo velocidad máxima, energía/dash, alcance de lianas, plataformas y tolerancias de checkpoints. El reloj base/tope queda en 420 s y conserva multiplicadores por dificultad y relojes opcionales.
- Agua sellada arriba, slaloms de roca, bolsillos estrechos y corrientes contrarias. `Mission.breathing` configura capacidad/recarga, y `GameSnapshot.maxOxygen` mantiene correcto el HUD. Quince recorridos de navegación real (cinco mundos por tres dificultades) completaron las cámaras sin ahogarse: 307,2–379,6 s y 2,50–1,27 s mínimos de aire. La prueba aísla navegación y respiración; no pretende acreditar una campaña humana con combate.
- Lianas con fauna voladora compatible donde existen sprites (Meganeura, Archaeopteryx, Quetzalcoatlus, Argentavis); perchas, saltadores y proyectiles disputan los tramos aéreos de las demás épocas. Los checkpoints de persecución ahora permiten reintentar sin quedar atrapado por una amenaza que ya pasó el punto; conservan tiempo y progreso y limpian proyectiles.
- Siete MP3 locales con paleta prehistórica de 16 bits, configurados en `services/music-manifest.json`. Tema acuático original generado con Sound y seis reorquestaciones de notas originales de DinoRewind, con flautas, marimbas, madera/piedra y bajos suaves. `audio.ts` controla buffers en loop, caché de dos pistas, transiciones, pausas, visibilidad, volumen y cargas canceladas. Fuentes/medidas en `artifacts/audio/`; herramientas reproducibles en `tools/export-music.py` y `tools/requirements-audio.txt`. Los archivos privados `.dat` no se distribuyen.
- Corregida la propiedad faltante `EnemyState.phaseOffset`, detectada por TypeScript. Las pruebas antiguas se actualizaron para entidades repetidas, salto mantenido, lianas y puntuación por intento; las dos fallas históricas de expectativas de estrellas ya no aparecen.
- `npm test`: 63/63 correctas. `npm run build`: correcto, con catálogo separado en el chunk `campaign` para mantener el bundle principal acotado. `npx cap sync`: Android, iOS y web correctos, incluyendo `pod install` y las siete pistas.
- `node tests/campaign-browser.mjs`: correcto; siete pistas decodificadas, duraciones/picos/RMS válidos y cuatro ambientes renderizados con sprites reales. Capturas y datos en `artifacts/campaign/`; se revisaron agua, lianas, extinción e hielo. No se generó APK/AAB ni se publicó en tiendas.
- Pendiente manual: partidas humanas completas para calibrar combate, guardianes, comodidad auditiva y rendimiento en Android/iOS físicos. La prueba de respiración, el límite inferior de tiempo y el render no sustituyen esa valoración.


# Guardianes en las 16 épocas, rugido y ciclo global (30 de diciembre de 2026)

## Resultado

- Las 16 misiones tienen un villano con sprite regional de cuatro cuadros y movimiento por fases. Se mantienen los 13 núcleos originales; Kimberella (1), Spinosaurus (11) y oso pardo (16) son guardianes de paso sin fragmento adicional. Sus fichas del museo se completaron en siete idiomas.
- Checkpoint seguro antes de cada encuentro, con aire en agua y fauna de patrulla alejada del refugio. La campaña conserva rutas de más de 210 s y queda con 197–338 enemigos por misión tras estos ajustes de seguridad.
- Rugido permanente en táctil y tecla R, 0,65 s de efecto y 3 s de recarga, sin repetir al mantener pulsado. Solo daña durante recuperación/resonancia y exige alineación acuática, apoyo estable, percha elevada o frenado en hielo. Los mecanismos crean aperturas; no sustituyen al rugido con daño directo.
- La anomalía tiene un presupuesto global configurable de 72 minutos activos. Se conserva localmente entre misiones, reinicios y recargas; pausa, menús, narrativa y segundo plano lo detienen. Los relojes recogidos no lo rellenan. A cero, derrota por anomalía y acción para rebobinar el ciclo conservando logros. Maker no consume tiempo global.
- HUD con contador, recarga y consejos del entorno; ondas de rugido/burbujas, apertura del guardián y borde de anomalía. Textos nuevos y ayuda completos en es/en/pt/de/ja/zh/hi. El smoke de navegador detectó claves nuevas ausentes; se corrigieron y se añadieron a la regresión de idiomas.

## Archivos modificados

- Contratos y motor: `front/src/game/{types,simulation,catalog,bridge,runtime,pixelArt}.ts`.
- Datos: las 16 misiones `front/src/game/data/01-*.json` a `16-*.json`, `worlds.json` y nuevo `temporal-cycle.json`. La geometría y reglas de encuentros permanecen en JSON.
- Modelo/persistencia/coordinación: `front/src/models/{profile,temporalCycle}.ts`, `front/src/services/storage.ts` y `front/src/presenters/{useDinoPresenter,useGameInput}.ts`.
- Presentación: `front/src/components/TouchControls.tsx`, `front/src/views/{GameView,MenuView,DrawerViews,StoryView}.tsx`, `front/src/styles.scss` y los siete `front/src/i18n/*.json`.
- Pruebas: `front/tests/{game,catalog,encounters,temporal-cycle}.test.ts` y `front/tests/temporal-cycle-browser.mjs`. Evidencia en `front/artifacts/encounters/`.
- Contexto: README, arquitectura, frontend, progreso, diseño de campaña y `006-boss-combat.md`.
- Distribución: `front/dist/` y assets web de `front/android/app/src/main/assets/public/` y `front/ios/App/App/public/` sincronizados mediante Capacitor. No se modificó manualmente código nativo.

## Validaciones ejecutadas

- `npm test`: **76/76 correctas**, cero fallidas. Incluye derrota de los 16 guardianes en Clásico y Experto sobre la geometría original, con fauna/peligros aislados y colocación del jugador para comprobar ventanas; respeta rangos y alturas JSON. También comprueba 13 núcleos, animación, condiciones incorrectas, pulsación mantenida, resonancia, tiempo global, checkpoint y migración del guardado. No quedan fallas preexistentes en esta suite.
- `node tests/temporal-cycle-browser.mjs`: **correcto**, pantalla móvil 844×390, cuatro controles, rugido por R, pausa que conserva el contador, expiración, rebobinado a ciclo 2, récords conservados y persistencia al recargar. Carga de hojas regionales y golpe de rugido válido en las 16 arenas, cero excepciones JavaScript. Se revisaron las capturas de HUD y combates acuático/suelo/copas/hielo.
- `npm run build`: **correcto**, TypeScript y Vite, 559 módulos. Main 1240,64 kB y catálogo separado 1376,91 kB antes de gzip.
- `npx cap sync`: **correcto** en Android, iOS y web, incluido `pod install`; se mantienen los cinco plugins existentes.

El contador global es local al dispositivo; no se amplió el contrato del backend. No se ejecutaron operaciones Git, SQL ni despliegues. Pendientes manuales: partidas humanas completas para ajustar dificultad y duración de ciclos, rendimiento/controles en Android/iOS físicos y generación/firma de binarios para tiendas. Las pruebas aisladas de combate no sustituyen una campaña humana completa.

## Distribución del aire y rugido en HUD

- La barra de oxígeno se movió a la esquina inferior izquierda, encima del joystick, para que acompañe la maniobra de nado sin cruzar la franja superior de la escena.
- Se quitó la pastilla independiente de disponibilidad del rugido. El tiempo de recarga ahora aparece en una insignia pequeña sobre su botón táctil, junto al control que lo ejecuta; el nombre accesible sigue indicando si está listo o en recarga. El HUD superior queda con energía/poder y los avisos temporales del jefe.
- Cambios en `front/src/views/GameView.tsx`, `front/src/components/TouchControls.tsx` y `front/src/styles.scss`. No se agregaron ni ejecutaron pruebas para este ajuste visual.
