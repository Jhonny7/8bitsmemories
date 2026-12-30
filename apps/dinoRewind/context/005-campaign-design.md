# Diseño de campaña y trazabilidad

La campaña conserva 16 misiones/épocas y los 13 guardianes originales con núcleo. Ediacárico, Cretácico medio y Holoceno añaden Kimberella, Spinosaurus y oso pardo como guardianes de paso sin núcleo adicional: 16 jefes y 13 fragmentos narrativos. El rediseño del 30 de diciembre de 2026 mantiene coordenadas, fauna, mecanismos, lianas, agua y puntos de control explícitos en los JSON de `front/src/game/data/`.

## Longitud, dificultad y checkpoints

Todas las rutas superan 210 segundos de desplazamiento incluso con una estimación optimista de velocidad, dash, energía disponible, lianas, transporte por plataformas móviles y tolerancias de checkpoint/portal. La prueba no necesita sumar espera artificial, combate ni puzles para alcanzar el mínimo de 3:30. El reloj inicial/tope es 420 s; Aventura y Experto conservan sus multiplicadores. Los relojes opcionales dan margen para detours y guardianes.

Las misiones tienen 10–13 checkpoints, separados como máximo por unos 30 segundos de desplazamiento directo. Se colocan sobre apoyo estable o en refugios acuáticos respirables. Al perder se puede recuperar el último punto mientras quede tiempo; las persecuciones se recolocan detrás del punto y se retiran los proyectiles activos. El reloj y las entidades ya recogidas/derrotadas conservan su estado. Cada ruta tiene un checkpoint seguro inmediatamente antes del disparador de su guardián; las acuáticas incluyen aire y apoyo en ese refugio.

| Mundo | Época | Ancho en px | Enemigos | Checkpoints |
| --- | --- | ---: | ---: | ---: |
| 1 | Ediacárico | 25,412 | 197 | 11 |
| 2 | Cámbrico | 26,042 | 215 | 11 |
| 3 | Ordovícico | 26,507 | 215 | 11 |
| 4 | Silúrico | 26,432 | 238 | 10 |
| 5 | Devónico | 26,162 | 230 | 10 |
| 6 | Carbonífero | 48,000 | 310 | 13 |
| 7 | Pérmico | 48,000 | 333 | 13 |
| 8 | Triásico | 48,000 | 332 | 13 |
| 9 | Jurásico | 48,000 | 333 | 13 |
| 10 | Cretácico temprano | 48,000 | 309 | 13 |
| 11 | Cretácico medio | 48,000 | 311 | 13 |
| 12 | Cretácico tardío | 48,000 | 334 | 13 |
| 13 | Paleógeno | 48,000 | 314 | 13 |
| 14 | Neógeno | 48,000 | 338 | 13 |
| 15 | Cuaternario | 48,000 | 309 | 13 |
| 16 | Holoceno | 48,000 | 312 | 13 |

Cada época conserva al menos diez especies compatibles. La presión aumenta mediante patrullas, saltadores, mordidas/coletazos, proyectiles, pinchos, gases, géiseres, plataformas móviles y derrumbables, puertas e interruptores. Los fósiles `f1`, `f2`, `f3` requieren desvíos. La progresión evita pasillos de miles de píxeles sin encuentros.

## Mundos acuáticos

Las cinco primeras épocas tienen agua desde Y=-24 hasta el fondo y un techo de roca: subir al borde superior no recupera aire. Dos obstáculos alternos por tramo obligan a cambiar de profundidad antes de alcanzar la cámara siguiente. Las cámaras pasan de 64 a 46 px de ancho y el margen de llegada se reduce progresivamente; las corrientes son contrarias o neutras.

`breathing.capacity` (10,5–11 s) y `breathing.refillRate` (8–6 por segundo) están configurados en cada misión. La recarga exige colocar la cabeza dentro del bolsillo, y el HUD usa el máximo real de esa misión. Slow ayuda a leer fauna y proyectiles; no evita consumir oxígeno. Bubble sigue disponible en el motor/Maker, pero no forma parte del conjunto de poderes de esta ruta.

La prueba `aquatic-route.test.ts` recorre todas las cámaras usando la simulación real en las tres dificultades, con fauna, peligros y combate desactivados para aislar navegación/respiración. Resultados: Ediacárico 307,2 s y 2,50 s mínimos de aire; Cámbrico 325,7 s/1,83 s; Ordovícico 342,1 s/1,73 s; Silúrico 363,2 s/1,50 s; Devónico 379,6 s/1,27 s. Estas cifras no representan una partida humana completa ni incluyen el tiempo del guardián.

## Tierra y lianas

Las once rutas terrestres tienen 56 tramos más la arena final, repartiendo combate, raíces, ríos, precisión, interruptores, persecuciones y plataformas. El suelo ya no permite rodear todos los obstáculos: los huecos se cruzan mediante saltos, plataformas o lianas.

Las lianas tienen amenazas que cruzan su arco y su zona de aterrizaje. Meganeura, Archaeopteryx, Quetzalcoatlus y Argentavis vuelan donde el catálogo ya tiene esas especies. En las otras épocas, enemigos sobre perchas, saltadores y proyectiles presionan el trayecto aéreo, sin convertir fauna terrestre en aves ficticias. Las zonas seguras separan cada grupo exigente.

## Modo Maker

El Maker guarda borradores en `localStorage` y no modifica la campaña empaquetada. Mantiene las coordenadas completas, permite editar terreno, fauna, agua, aire, lianas y checkpoints y exporta la misión JSON. El validador rechaza valores de respiración o geometría inválidos. Las victorias de prueba no alteran el progreso.

## Progreso legado

Los resultados históricos de misiones 1–100 se agrupan por mundo: 1–7, 8–14, 15–21, 22–28, 29–36, 37–44, 45–52, 53–60, 61–68, 69–76, 77–84, 85–92 y 93–100. Los resultados actuales usan IDs101–116. No se borran récords existentes al instalar el rediseño.

## Validación y pendientes

`npm test` pasa 76 pruebas: catálogo, especies, traducciones, geometría y acceso a fósiles/interruptores/checkpoints, movimiento, daño, jefes, oxígeno, recuperación de persecución, mínimo de 210 s y reproducción de música, rugido, 16 guardianes y ciclo global. Las pruebas antiguas de puntuación se ajustaron para comprobar estrellas por intento, sin sumar fósiles de partidas distintas; también se retiraron supuestos sobre índices de entidades que ya no aplicaban al rediseño.

`tests/campaign-browser.mjs` valida los siete MP3 y el render de cuatro ambientes con sus sprites reales. Evidencia en `front/artifacts/campaign/`. La comprobación estática de tierra incluye el salto mantenido y el alcance de las lianas; no sustituye una partida humana con combate. Falta calibrar dificultad, guardianes, confort auditivo y rendimiento en dispositivos físicos con jugadores.

## Escape de la anomalía y guardianes

Chrono reúne los 13 núcleos de la especificación mientras huye de la anomalía. El ciclo global dura 72 minutos activos, se persiste localmente y no se recarga al reintentar ni recoger relojes. Al agotarse puede rebobinarse conservando logros. Las 16 arenas requieren vencer al guardián con rugido durante su recuperación, desde una posición adecuada al agua, suelo, copas o hielo; los interruptores crean resonancia sin quitar vida. Contrato, mapa de entornos y evidencia de navegador en `006-boss-combat.md`.
