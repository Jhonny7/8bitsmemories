# Formato y creación de niveles

## Agregar un nivel

1. Abrir el estudio, crear o duplicar un nivel y asignar un ID único.
2. Elegir dimensiones entre 5 y 15, mundo y tema. Pintar terreno, ratón, madriguera y objetos. Eliminar o mover con las herramientas correspondientes.
3. Seleccionar entidades para editar ID, color, conexiones, estado inicial y rutas. Los IDs se muestran debajo del tablero.
4. Validar y buscar la ruta óptima. `impossible` demuestra imposibilidad; `indeterminate` no demuestra nada y exige reducir complejidad o analizar fuera del worker con mayor límite.
5. Probar y observar la solución. Exportar JSON: el editor exige una solución demostrada y escribe los umbrales de estrellas.
6. Guardar el archivo en `front/public/levels/`, añadir una entrada a `index.json` y enlazar `nextLevel` desde el nivel anterior. Añadir las traducciones a los JSON de idiomas. No se modifica el motor. `rules.allowJump: true` habilita saltos en ese mapa; si se omite conserva el comportamiento clásico. `rules.allowPull: true` habilita jalar cajas. A y B siempre se muestran aunque la habilidad esté deshabilitada. `allowUndo` se conserva por compatibilidad de formato, pero el juego nunca permite deshacer.

El catálogo no tiene un límite de treinta niveles. El último nivel de campaña usa `nextLevel: null`; para continuar la campaña se cambia esa propiedad a 31. El ID no depende de su posición en el archivo.

## Coordenadas y capas

Origen `(0,0)` arriba a la izquierda. X aumenta hacia la derecha; Y, hacia abajo. `terrain` tiene exactamente `height` filas de `width` caracteres. La posición inicial y la madriguera son campos únicos, no símbolos duplicados dentro del terreno.

| Símbolo | Terreno |
| --- | --- |
| `#` | Obstáculo sólido. |
| `.` | Suelo normal. |
| `f` | Suelo que se rompe cuando el ratón sale. |
| `i` | Hielo que mantiene el desplazamiento. |
| `~` | Vacío/agua; requiere puente activo. |
| `^`, `v`, `<`, `>` | Desplazamiento forzado. |

Los objetos se declaran solo en `entities`. Puede combinarse un queso con hielo o una caja con placa. Hay una capa de superficie (`plate`, `switch`, `trap`, `bridge`, `portal`) y otra de objetos sólidos/recolectables; dos objetos de la misma capa no pueden compartir coordenadas. No se duplican entidades mediante un segundo diccionario de símbolos.

## Entidades

Cada entidad tiene `id`, `type`, `x`, `y`. Los tipos son `cheese`, `box`, `key`, `door`, `trap`, `switch`, `plate`, `gate`, `bridge`, `portal`, `cat`.

- `key` y `door` requieren `color`: `red`, `blue`, `green`, `yellow`. Cada puerta consume una llave del mismo color una sola vez.
- `switch` y `plate` requieren `targets`, una lista de IDs de compuertas, puentes o trampas. Varias entradas se combinan con OR. La salida es su estado inicial XOR alimentación: una trampa inicialmente activa se desactiva con un interruptor activo.
- `switch`, `gate`, `bridge` y `trap` admiten `active`. Las trampas son activas por defecto; los demás mecanismos son inactivos por defecto. El interruptor cambia cada vez que se entra a su casilla.
- `bridge` debe colocarse sobre `~`. Una placa necesita al ratón o una caja encima. Si un puente pierde energía mientras el ratón está sobre él, se produce derrota.
- `portal.target` enlaza otro portal. Para dos direcciones, enlazar ambos. Un portal sin destino debe recibir una conexión y representa una llegada unidireccional.
- `cat.route` contiene puntos adyacentes, comienza en las coordenadas del gato y debe cerrar un circuito adyacente. Puede repetir casillas para rutas de ida y vuelta. Avanza un índice por acción válida; obstáculos o cajas pueden detenerlo.

## Puntuación y pruebas

`optimalMoves` y `twoStarMoves` deben ser ambos números o ambos `null`. Los nombres de campos se conservan por compatibilidad, pero ambos umbrales miden pasos por casilla, incluyendo hielo y flechas y dos pasos por salto manual, y excluyendo el salto de portal. El solver usa Dijkstra con ese coste. Tres estrellas corresponden al óptimo demostrado; dos a `ceil(optimalMoves * 1.45)` y una a cualquier solución más larga.

`npm run levels:verify` valida, vuelve a resolver y reproduce todas las soluciones sin alterar archivos. Para certificar contenido modificado se utiliza `node --import tsx tools/verify-levels.ts --certify`, que escribe umbrales y `solutions.json` únicamente si se resuelven los niveles. No es una operación de base de datos.

`tools/author-levels.py` es una herramienta editorial para regenerar los treinta JSON originales. No se ejecuta en el juego ni para añadir el nivel 31. Volver a ejecutarla reemplaza los niveles originales y borra su puntuación; no utilizarla para editar una campaña ya personalizada.

## Validación

El esquema formal comprueba campos y tipos. `validateLevel` añade dimensiones concordantes, límites, unicidad de IDs, capas, seguridad inicial, correspondencias de llaves, enlaces, rutas y accesibilidad geométrica mediante suelo y portales. La existencia de solución y el óptimo se comprueban por separado con el motor y el solver: no se confunde accesibilidad geométrica con solvencia.

## Campaña de rompecabezas, revisión 4

Se mantienen las salas, posiciones, quesos y mecanismos de los treinta mapas de la revisión 3. Se habilita jalar con A en todos ellos para permitir recuperar cajas pegadas a paredes cuando haya espacio para retroceder. B sigue habilitado en quince mapas, y ambos botones están siempre visibles. No hay deshacer.

Los récords se vuelven a certificar porque los jalones pueden acortar las soluciones. `solutions.json` admite acciones `pull:up/down/left/right`; `optimalMoves` sigue midiendo pasos reales, no pulsaciones ni movimientos de caja. El guardado distingue la campaña 4 y conserva preferencias, estrellas y desbloqueos.

`shared/box-puzzle.ts` calcula `boxMoveLowerBound` con empujes y jalones según las reglas de la misión. `puzzle-metrics.json` almacena `minimumBoxMoves`, `boxMoves`, `turns` y `seed`; no se conservan mínimos de solo empujes como si siguieran siendo válidos. El solver completo demuestra por separado los mínimos de pasos y reproduce cada solución.

`tools/author-campaign.ts` sigue siendo una herramienta editorial que reemplaza JSON; no se ejecuta en el juego ni debe utilizarse sobre mapas personalizados. `tools/verify-levels.ts --certify` actualiza umbrales, soluciones y métricas. `tools/update-campaign-locales.py`, ejecutado al final de `tools/translations.py`, mantiene las instrucciones de A/B en los siete idiomas.
