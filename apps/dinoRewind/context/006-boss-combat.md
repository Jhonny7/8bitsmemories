# Guardianes, rugido y anomalía temporal

## Historia y catálogo

Chrono escapa de la anomalía y busca refugio para su manada, sin borrar la extinción histórica, según `specs/dino/Dino_Chronos_Especificacion.txt`. Las 16 misiones tienen un guardián regional, sprite de cuatro cuadros, movimiento, aviso, ataque y recuperación. Los 13 guardianes originales entregan los 13 núcleos narrativos; Kimberella (1), Spinosaurus (11) y oso pardo (16) protegen el paso sin añadir fragmentos (`boss.core: false`). Todos deben ser vencidos para abrir el portal, junto con los mecanismos pendientes de la misión.

Cada misión contiene un checkpoint seguro antes del disparador `boss.arenaStart - 110`. El refugio acuático permite recuperar aire; las arenas de copas tienen perchas elevadas. El diálogo de encuentro pausa la simulación y ambos relojes. Maker omite ese diálogo y no consume tiempo global.

## Configuración y combate

`boss.roar` vive en cada JSON de misión: `environment`, `range`, `verticalTolerance`, `hits` y `minimumHeight`. El catálogo valida sus límites. La salud máxima conserva los multiplicadores por dificultad: `ceil(health * 0.85)` en Aventura, valor JSON en Clásico y `ceil(health * 1.25)` en Experto. Cada rugido válido quita una fracción de la vida inicial; hacen falta los `hits` configurados (3–5), más uno en Experto.

El rugido tiene botón táctil permanente y tecla **R**. Dura 0,65 s, recarga en 3 s y exige soltar y volver a pulsar: mantener el botón no repite golpes. Debe emitirse durante la recuperación, mirando al guardián y dentro del alcance horizontal y vertical configurado.

| Entorno | Misiones | Condición adicional |
| --- | --- | --- |
| Acuático | 1–5 | Nadar a la profundidad del guardián, tolerancia vertical de 34 px. |
| Suelo | 7–8 | Apoyarse en suelo firme y reducir velocidad horizontal a 45 px/s o menos. |
| Copas | 6, 9–14 | Apoyarse en una percha al menos 38 px sobre el suelo. |
| Hielo | 15–16 | Estar apoyado y frenar hasta 30 px/s o menos. |

Mordida y coletazo siguen combatiendo fauna y rompiendo obstáculos; no dañan a los guardianes configurados con rugido. Los interruptores de arena abren una ventana de resonancia de 1,5 s una vez por interruptor y no quitan vida. Al terminar la resonancia, el ciclo vuelve a la aproximación para conservar el aviso previo al ataque. Los borradores antiguos sin `boss.roar` conservan el combate anterior por compatibilidad.

La aproximación respeta los límites de la arena. El aviso dura al menos 0,65 s y fija la dirección; la recuperación dura al menos 0,85 s. Bajo la mitad de vida, las cargas aceleran un 15 %. Los guardianes marinos oscilan y nadan; los saltadores conservan sus trayectorias. La vida llega a cero sin residuos de coma flotante y el guardián derrotado deja de dañar en ese mismo paso.

## Reloj global

`front/src/game/data/temporal-cycle.json` configura **4320 segundos (72 minutos)** por ciclo. Es tiempo de juego activo: menús, pausa, narración y segundo plano no lo consumen. La simulación descuenta el presupuesto a paso fijo antes de comprobar victoria; llegar al portal al agotarse el ciclo causa derrota por `anomaly`.

`models/temporalCycle.ts` valida, formatea y actualiza el contador sin permitir recargas implícitas. `SavedProfile.temporalCycle` guarda `{remaining, cycle}` en el perfil local. El presenter conserva el presupuesto entre misiones y reintentos, guarda aproximadamente cada segundo y fuerza persistencia al pausar, salir, resolver la partida o abandonar la página. Los perfiles anteriores reciben el primer ciclo completo. El contrato del backend no cambia: este contador es local al dispositivo.

Ni los relojes recogidos, ni los checkpoints, ni reiniciar una misión rellenan el tiempo global. Al agotarse aparece **Rebobinar ciclo**, que restaura el presupuesto, incrementa el número de ciclo y conserva progreso, núcleos, fósiles, récords, cuenta y preferencias. Solo se permite después de agotar el ciclo; el Maker queda aislado de esta regla.

## Presentación y verificación

El HUD muestra reloj global, recarga del rugido, barra del guardián e instrucción del entorno. `BossState.vulnerable` informa una apertura válida para la posición actual; el renderer la destaca y dibuja las ondas de rugido, con burbujas bajo el agua. El borde violeta de la anomalía se intensifica conforme baja el tiempo. Las animaciones respetan movimiento reducido y todos los textos están en los siete JSON de idioma.

`npm test` pasa 76 pruebas. Los encuentros incluyen derrota de los 16 guardianes en Clásico y Experto con la geometría y condiciones originales, aislando fauna/peligros y colocando al personaje para comprobar cada apertura; no equivalen a recorrer las misiones. Se cubren requisitos del entorno, orientación, distancia, recuperación, pulsación mantenida, resonancia, 13 núcleos, reloj/checkpoint y migración del perfil.

`node tests/temporal-cycle-browser.mjs` pasa el flujo móvil de rugido por teclado, pausa, expiración, rebobinado, conservación de récords y recarga. Además carga los sprites regionales y comprueba un golpe válido en cada una de las 16 arenas. Capturas de agua, suelo, copas e hielo y reporte en `front/artifacts/encounters/`, sin excepciones de JavaScript. Faltan partidas humanas completas y balance en dispositivos físicos; no se ha generado un binario firmado de tienda.
