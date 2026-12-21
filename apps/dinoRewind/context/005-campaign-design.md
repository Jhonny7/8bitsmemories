# Diseño de campaña y trazabilidad

La campaña tiene 16 misiones, una por escenario y época cronológica. La secuencia es Ediacárico, Cámbrico, Ordovícico, Silúrico, Devónico, Carbonífero, Pérmico, Triásico, Jurásico, Cretácico temprano, medio y tardío, Paleógeno, Neógeno, Cuaternario (escenario del Pleistoceno) y Holoceno. Las tres épocas añadidas son Ediacárico, Cretácico medio y Holoceno.

Cada JSON combina en orden las secciones espaciales de las misiones anteriores de esa época, prefija las identidades de entidades, conserva un máximo de tres fósiles y reúne los checkpoints a lo largo del recorrido. Los 13 guardianes existentes quedan al final de los mundos que ya los tenían. Ediacárico, Cretácico medio y Holoceno no asignan jefe. El reloj inicial es de 300 s, con tope de 360 s y medalla desde 60 s restantes. La duración de juego real requiere medición humana.

Los mundos nuevos reutilizan paletas de los escenarios ya ilustrados. Ediacárico, Cretácico medio y Holoceno no incluyen fauna jugable; sus regiones y edades se declaran en `data/worlds.json`. Ediacara Hills corresponde al Ediacárico; Castro Verde representa Iberia en el Cretácico medio; Star Carr corresponde al Holoceno. La revisión artística y paleontológica sigue pendiente.

## Modo Maker

El Maker guarda borradores solo en `localStorage`; no sincroniza ni modifica la campaña empaquetada. Se pueden ajustar el reloj y la longitud, añadir y quitar plataformas/checkpoints y exportar una misión JSON. El validador de catálogo rechaza datos inválidos al cargar/guardar. En la prueba se puede registrar un checkpoint bajo el jugador cuando está en suelo y saltar entre checkpoints. Las victorias de prueba no alteran el progreso.

## Progreso legado

Los resultados históricos de misiones 1–100 se agrupan por su mundo de origen al cargarse: 1–7, 8–14, 15–21, 22–28, 29–36, 37–44, 45–52, 53–60, 61–68, 69–76, 77–84, 85–92 y 93–100. Los nuevos resultados viven bajo IDs 101–116, conservando los datos remotos antiguos y evitando que el nuevo significado de misión 1–16 sobrescriba los IDs viejos.

## Validación y pendientes

El catálogo valida las 16 misiones, las edades, regiones, entidades, mecanismos, fósiles, coordenadas, reloj y jefes. Se ejecutó `npm run build` del frontend después del rediseño. No se ejecutaron pruebas unitarias ni partidas manuales en esta ronda. La suite se actualizó para 16 misiones, pero no se ejecutó; falta jugar las 16 misiones en las tres dificultades para verificar duración real, rutas, checkpoints y medallas.
