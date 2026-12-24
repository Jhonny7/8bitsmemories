# Arte y sonido

Herramientas utilizadas: ImageGen integrado para arte original y plugin Sound para audio original. Las aplicaciones de referencia se leen para arquitectura; sus personajes y grabaciones no se usan como recursos de Flappy Plop.

## Dirección artística confirmada

Todos los personajes deben ser cómicos: las diez especies de ave, los peatones, ciclistas y alimentadores. Ojos enormes, proporciones exageradas, muecas y reacciones teatrales. Se mantienen los rasgos de cada especie y la bolsa de semillas del alimentador. Humor amable, sin contenido gráfico ni caricaturas culturales ofensivas.

## Recursos integrados

- `front/public/art/birds.png`: atlas de 8 columnas y 10 filas, aleteo de las diez especies.
- `front/public/art/poses.png`: 8 columnas por 10 filas, poses de reposo, planeo, comida, deposición, aturdimiento, victoria, derrota y caída por especie.
- `front/public/art/npcs.png`: 8 columnas por 4 filas, turista, persona con paraguas, ciclista y alimentador. Ocho cuadros por personaje.
- `front/public/art/worlds.png`: diez fondos, 5 columnas por 2 filas; Ciudad de México, París, Países Bajos, Guiza, Roma, Londres, Tokio, Río, Sídney y Nueva York.
- `front/public/art/effects.png`: 8 columnas por 4 filas. Primera fila: ocho alimentos. Tercera fila: proyectil/impacto blanco caricaturesco. Última fila: farola, arbusto, columna, banca, fuente, linterna, autobús y nube. La segunda fila generada contiene un ave azul y no se debe utilizar como proyectil.
- `front/public/art/icon.png` y `front/resources/icon.png`: icono original de paloma y gota caricaturesca. Capacitor Assets genera densidades Android y splash a partir de este recurso.
- `front/public/art/feeding-women.png`: diez filas regionales de señoras sentadas en bancas y ocho cuadros de mano/bolsa/lanzamiento. Se corrigió mediante ImageGen el fondo blanco semitransparente de la primera generación; el archivo final tiene alfa cero entre personajes, verificado por píxeles.
- `front/public/art/pedestrians.png`: ocho peatones adicionales, ocho cuadros por personaje: señora, ejecutivo, corredora, skater, repartidor, anciano, turista y ciclista. Junto con tres diseños del atlas anterior forman once transeúntes, con velocidades y direcciones distintas.
- `front/public/art/trees.png`: ocho árboles en grilla 4x2: jacaranda, plátano, sauce, palmera datilera, pino, cocotero, cerezo y eucalipto, utilizados como primer plano fijo según escenario.
- Logo/splash renovados el 24 de diciembre: nueva ilustración original con título FLAPPY PLOP, subtítulo WORLD TOUR, paloma cómica y señoras alimentando aves. La fuente completa se conserva en `front/resources/brand-art.png`; el generador deriva splash centrados desde `resources/icon.png` para evitar recortar el texto al cambiar de orientación.
- `front/public/audio/manifest.json`: tiempos y archivos de efectos originales. Hay archivos independientes para las diez llamadas de ave, aleteo, impacto, cuenta regresiva, clic y desbloqueo; biblioteca de comida, digestión y deposición; música original de 50 s; y diez ambientes originales de 6 s, uno por escenario. Las fuentes WAV y continuaciones privadas se conservan en `front/artifacts/audio/`; los `.dat` están excluidos.
- Fuente VT323 con licencia OFL y fuente Material Icons tomadas del paquete de referencia y conservando la licencia disponible; iconos de interfaz mediante Icon de common-lib.

## Prompts de generación

Se usó el modo integrado de ImageGen, sin CLI ni claves API.

1. Atlas de aves: diez filas en orden paloma, gorrión, tórtola, gaviota, pato, cuervo, loro, lechuza, halcón y águila; ocho cuadros de aleteo por fila; vista lateral derecha; pivote consistente; transparencia real; pixel art 16 bits. Edición final: convertir todas las especies en caricaturas chuscas, ojos saltones, picos y proporciones exageradas, manteniendo especies, grilla y transparencia.
2. Atlas de poses: conservar las diez caricaturas del atlas de aleteo; ocho columnas de estados diferenciados con expresiones exageradas; caras mareadas, mejillas infladas, festejo y caída cómica; transparencia y pivotes coherentes.
3. NPC: grilla 8x4; turista barrigón con cámara, persona alta con paraguas, ciclista de casco enorme y abuelo redondo alimentador con sombrero morado y bolsa de semillas; todos cómicos y animados; sin textos y con transparencia.
4. Mundos: grilla 5x2 con monumentos reconocibles y calle lateral; pixel art original, sin personas ni texto; paleta y atmósfera diferenciadas por ciudad.
5. Efectos: ocho alimentos, deposiciones e impactos blancos no gráficos, props de parques y ciudades; grilla 8x4, transparencia y contornos definidos. Se inspeccionó la imagen y se documentó la discrepancia de la segunda fila.
6. Icono: paloma gris de cuello esmeralda, ojos expresivos, alas abiertas y gota blanca pequeña; marco dorado, fondo azul petróleo; legible en tamaños de launcher.
7. Alimentadoras: grilla 8x10, señoras cómicas en bancas con bolsa de semillas; ropa cotidiana adecuada a cada uno de los diez lugares; ciclo de mano y lanzamiento. Edición posterior de extracción de fondo, conservando personajes, bancos y grilla, con alfa real en todos los espacios vacíos.
8. Peatones adicionales: grilla 8x8, ocho personajes civiles con cuerpos, atuendos, edades y tonos de piel variados, todos cómicos; walk/run/skate/cycle alineados. No se copiaron personajes de las referencias.
9. Árboles: grilla 4x2, ocho especies reconocibles, transparencia y tronco completo para enmarcar un escenario estático.
10. Nueva marca: logo FLAPPY PLOP / WORLD TOUR sobre cielo turquesa, paloma graciosa, dos señoras en bancas y semillas en el suelo; marco dorado y paleta arcade conservada. Uso en icono y splash, reemplazando el recurso anterior.

Sound generó una biblioteca seca de efectos y acciones de 40 s, quince efectos individuales de 2 s, diez ambientes de 6 s y una pista instrumental original de 50 s, ligera y humorística, con timbres retro. Se verificaron decodificación, duración, pico y RMS; se sustituyeron las llamadas de ave y señales cortas del atlas por archivos individuales para evitar cortes silenciosos entre segmentos. El entorno no permite escuchar la salida de audio: la revisión auditiva y la precisión de separación de algunas señales de comida/digestión/deposición requieren comprobación manual; no deben darse por verificadas por medir niveles.

`npm run assets:audio` exporta las grabaciones existentes a WAV mono de 24 kHz, nivela efectos y ambientes y aplica una entrada/salida de 10 ms. No sintetiza música ni sonidos nuevos. El script utiliza Python 3.12 con `audioop`; Python 3.13 requiere migrar esa dependencia antes de regenerar. Los originales permanecen sin modificar y `sources.json` conserva la correspondencia. El audio público ocupa aproximadamente 8,4 MB frente al tamaño mayor de las grabaciones estéreo originales. Solo el ambiente seleccionado debe reproducirse.

Los atlas de personajes tienen filas y separaciones irregulares, incluso dibujos que se tocan. Dividir sus dimensiones entre ocho columnas y diez filas provoca recortes y fragmentos vecinos. Desde la revisión visual, `front/tools/character-geometry.mjs` identifica componentes conectados, registra máscaras exactas y pivotes, descarta dibujos unidos y reutiliza el cuadro completo más cercano cuando una columna no se puede aislar. Cada especie conserva entre seis y ocho cuadros distintos de aleteo, presentados en ocho pasos. No se reconstruyen ni redibujan píxeles. `npm run assets:geometry` genera `src/game/data/character-frames.json`; no modifica ningún PNG. Los efectos, árboles y mundos conservan el registro por grilla.

El render mantiene proporción original de cada personaje y normaliza por altura visible, con pies/pivotes coherentes entre cuadros. Las alimentadoras cambian cuadros por el tiempo autoritativo de tres segundos, no mediante un bucle independiente. Las semillas se dibujan en su posición física, sin marcador flotante, bobbing ni rotación al estar en el suelo. Los árboles, bancos y fondos no se desplazan. Las deposiciones no giran ni cambian su coordenada horizontal al caer. Los cinco atlas aislados están disponibles para inspección en `front/artifacts/browser/sprites/`.

## Generación nativa reproducible

Desde `front/`: `npm run assets:native`. Android ya debe existir (`npx cap add android`). El comando usa `resources/icon.png` y genera el icono adaptativo y los splash en densidades y orientaciones. Después ejecutar `npm run android:nopen` para compilar web y sincronizar Capacitor. Los cambios a recursos nativos se revisan antes de regenerar.
