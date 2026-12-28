# Arquitectura

## Responsabilidades

| Ubicación | Responsabilidad |
| --- | --- |
| `shared/types.ts` | Contratos de niveles, entidades, estados, eventos y catálogo. |
| `shared/engine.ts` | Transición pura de un estado a otro y cálculo de estrellas. |
| `shared/validation.ts` | Validación estructural, semántica y accesibilidad geométrica. |
| `shared/level.schema.json` | Esquema JSON formal del formato v1. |
| `shared/solver.ts` | Dijkstra con cola de prioridad, costes por casilla y certificación del mínimo. |
| `front/src/models` | Carga del catálogo y niveles, preferencias y persistencia. |
| `front/src/presenters` | Navegación, coordinación de turnos, controles y audio. |
| `front/src/views` | Interfaces, accesibilidad y eventos de presentación. |
| `front/src/rendering` | Atlas, clips, dibujo Canvas y animaciones de presentación. |
| `front/src/editor` | Presenter y vista del editor; comparten exactamente el motor del juego. |
| `front/src/services/solver.worker.ts` | Solucionador en un hilo separado. |
| `front/public/levels` | Catálogo, 30 archivos independientes y soluciones certificadas. |

No se crean interfaces de red ni servicios abstractos para funcionalidades futuras. La persistencia tiene un pequeño puerto de almacenamiento que permite pruebas y mantiene las reglas fuera de la vista. Una futura sincronización puede almacenar el mismo contrato versionado sin cambiar las transiciones del motor.

## Invariantes

- Cada entrada efectiva a una casilla cuenta un paso, incluidos hielo y flechas. Un salto manual cruza dos casillas y suma dos pasos en una acción. El salto entre portales no suma; entrar al portal sí. El campo interno `moves` conserva su nombre por compatibilidad con el formato.
- Una acción bloqueada conserva el estado, contador e índices de gatos.
- Los estados de entrada nunca se modifican. No existe historial de jugadas ni operación de deshacer, tampoco para niveles importados que conserven `allowUndo: true`. El historial del editor solo modifica el diseño del mapa.
- El renderizado recibe instantáneas y eventos. Ningún fotograma cambia una regla o posición lógica.
- El ratón solo se mueve en cuatro direcciones. `rules.allowJump` habilita saltar exactamente una casilla intermedia: no se atraviesan paredes, cajas, puertas ni compuertas; aterrizar aplica recolección, mecanismos, peligros y movimientos forzados. La casilla intermedia no activa ni recoge nada. No se empuja una caja al aterrizar. Las cajas avanzan como máximo una casilla por acción y no se pueden arrastrar ni empujar en cadena.
- No hay relojes, vidas, energía ni movimientos enemigos mientras el jugador piensa.
- La victoria exige cero quesos pendientes y estar en la salida al finalizar la acción. Un peligro tiene prioridad sobre la victoria.
- El tablero se ajusta al espacio disponible con una sola escala uniforme y sin cámara.

## Orden del turno

1. Comprobar terreno, mecanismos, puertas y posibilidad de empuje.
2. Mover caja cuando corresponda, consumir una llave si se cruza una puerta, romper el suelo frágil abandonado y mover al ratón.
3. Recoger quesos y llaves, alternar interruptores, recalcular placas y comprobar peligros.
4. Resolver portales y movimientos forzados. Las conexiones de portal se visitan una vez por acción; una repetición de estado forzado termina como bucle y derrota que requiere reiniciar.
5. Avanzar un paso cada ruta de gato. Los gatos no abren puertas con las llaves del jugador.
6. Comprobar peligros y victoria; producir instantáneas de animación sin modificar el estado de entrada.

## Solucionador

Dijkstra utiliza `move(..., false)` para evitar crear fotogramas durante la búsqueda. La clave de estado contiene todo lo que afecta futuras transiciones, excluyendo contador de movimientos y orientación visual. Cada arista equivale a una acción con coste igual a las casillas recorridas. El primer triunfo extraído de la cola de prioridad demuestra el mínimo de pasos; `SolveResult.steps` contiene ese coste y `solution.length` cuenta acciones. `Action` conserva las direcciones simples y agrega `jump:up`, `jump:down`, `jump:left` y `jump:right`; el solver solo explora estas últimas cuando el nivel lo permite.

Resultados: `solved`, `impossible` solo tras agotar todos los estados, o `indeterminate` al alcanzar tiempo/memoria. El worker usa 180 000 estados y 12 segundos. La verificación de campaña admite 180 000 estados y 25 segundos por nivel. Cancelar termina el worker y conserva el nivel.

## Seguridad del contenido

Los JSON importados no se ejecutan. Se limitan tamaño, dimensiones, entidades, identificadores, coordenadas y rutas. El catálogo solo admite nombres de archivos JSON locales, sin rutas arbitrarias. Los errores se convierten a claves de traducción y se presentan sin cerrar la aplicación. Los niveles importados pierden umbrales de puntuación no demostrados; el editor recalcula el óptimo antes de exportar.

## Entrada y secuencia audiovisual

`SequentialMovement` mantiene las direcciones por fuente: teclado y puntero de joystick. La última fuente activa guía el siguiente paso. Espera a que termine la transición y su reacción; soltar detiene los pasos siguientes y una pared no suma. No se solapan intentos al cancelar y volver a mantener. `JoystickPresenter` controla captura, zona muerta de 6 px, radio de 44 px y dirección cardinal dominante. El componente conserva la geometría y gesto del joystick de dinoRewind.

Los gatos avanzan una vez por acción solicitada válida, aunque esa acción recorra varias casillas automáticas. El salto también avanza los gatos una sola vez. La animación de contacto y el arco visual del salto no añaden turnos. La hoja de pausa espera el paso en curso y cancela la repetición. Las reacciones de derrota terminan antes de mostrar el resultado.

## Entrada de salto y preferencias

B o espacio mantenido permite elegir la dirección de salto sin dar un paso previo. Un toque de B salta hacia la última dirección apuntada, incluso si el intento de caminar quedó bloqueado por un hueco. El joystick y B admiten punteros independientes. Se admite un salto pendiente durante la animación actual; pausa, reinicio, cancelación global y pérdida de foco eliminan la entrada pendiente. `SequentialMovement` consulta `singleStep` para terminar después de un intento cuando esa preferencia está activa.

El guardado conserva `version: 2` y utiliza `campaign: 3`. Al leer una campaña anterior conserva estrellas, desbloqueos, preferencias y estadísticas; los récords se archivan en `previousCampaignSteps` y el récord del mapa nuevo comienza como `bestSteps: null`. No se confunden mínimos de mapas distintos. `singleStep` ausente se restaura como `false`.

## Análisis editorial de cajas

`shared/box-puzzle.ts` calcula por BFS el mínimo de empujes para cubrir las placas. Colapsa los desplazamientos libres del ratón en regiones alcanzables e ignora puertas, trampas, hielo y suelo frágil; también permite los enlaces de portales. Es un límite inferior del trabajo de colocación, independiente del número de pasos. No sustituye la certificación del motor completo ni calcula estrellas. Las pruebas verifican mínimos conocidos, esquinas sin salida y errores irreversibles durante los primeros empujes del nivel 1.
