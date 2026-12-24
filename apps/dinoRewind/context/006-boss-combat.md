# Combate de jefes

La vida base de cada jefe se define en los JSON de misión y aumenta de 10 a 17 puntos a lo largo de la campaña. Las coordenadas y recorridos de las misiones se conservan. El renderer usa los cuatro cuadros regionales de cada especie, preparación/ataque/recuperación, oscilación y flash de daño; movimiento reducido omite oscilación/ciclo decorativo. El diálogo de encuentro pausa el reloj al entrar a la arena.

El combate conserva posiciones, vida base, periodo y arena de cada misión JSON. Se inicia al alcanzar `arenaStart - 110`; su reloj comienza en cero y no depende del tiempo que tomó recorrer la misión. Esto garantiza una entrada de reposo y un aviso antes del primer ataque.

Cada ciclo alterna aproximación, aviso, ataque y recuperación. El aviso dura al menos 0,65 s, fija la dirección del ataque y no persigue al jugador durante la preparación. La recuperación dura al menos 0,85 s y permite contraatacar. La aproximación respeta los límites de la arena. Smilodon e Inostrancevia saltan durante el ataque; ya no se teletransportan entre extremos. Utahraptor y Allosaurus mantienen saltos mayores; especies acuáticas mantienen su movimiento propio. Las ondas usan la altura de suelo de la misión.

Vida máxima: `ceil(vida JSON * 0,85)` en Aventura, sin multiplicador en Clásico, `ceil(vida JSON * 1,25)` en Experto. Mordida quita 1 punto y coletazo 1,25 durante recuperación. Un ataque mantenido solo cuenta una vez y el jefe tiene 0,5 s de invulnerabilidad entre golpes. Bajo la mitad de vida aumenta 15 % su velocidad de ataque; los avisos y las ventanas de recuperación se conservan.

Los mecanismos de la arena reducen un máximo combinado de 40 % de la vida inicial. Cada interruptor solo puede dañar una vez, incluso si no es persistente. Son apoyo al combate y no sustituyen la pelea. Los daños al jugador siguen quitando un corazón, con los márgenes de invulnerabilidad existentes y los escudos.

Contrato de presentación: `BossState.phaseProgress` indica avance 0–1 en su fase actual; `hurt` indica segundos de respuesta a un impacto (0,2 s). El renderer puede animar preparación, ataque y retroceso sin modificar la simulación. `active` pasa a verdadero en la entrada de arena y permite pausar para un diálogo previo.

Validación: las cuatro pruebas enfocadas de entrada segura, dirección avisada, salud por dificultad, resistencia a mantener ataque, mecanismos de apoyo y las trece especies de jefe pasaron. `npm test` ejecutó 56 pruebas, 54 correctas. Fallaron dos comprobaciones preexistentes de estrellas en `tests/catalog.test.ts` (`completion awards stars...` y `cloud and local progress merge...`, esperado 2/real 1); esas pruebas solo usan el modelo de progreso y no la simulación de combate.
