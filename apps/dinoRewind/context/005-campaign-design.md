# Diseño de campaña y trazabilidad

Las 100 misiones conservan los identificadores, nombres españoles, objetivos y distribución del GDD. Cada archivo de mundo contiene coordenadas completas: no se crean niveles en tiempo de ejecución. `worlds.json` declara los 13 mundos y sus paletas. Los textos visibles se consumen mediante claves en `game/locales/`.

## Criterios físicos

Suelo a 240, inicio del jugador en (60,228), plataformas de salto con ascensos de 28–36 px; ninguna escalera exige más de 43 px. Los saltos sobre huecos tienen apoyos intermedios de 100 px y separación inferior a 120 px. Plataformas móviles oscilan 12 px verticales. Noventa misiones cortan el suelo base para exigir saltos o apoyos; las ramas de exploración conservan atajos donde el objetivo los requiere. La misión 55 permite la ruta inferior con depredador antes de la cornisa final. Las cuevas dejan al menos 24 px de altura libre en los apoyos de fósiles e interruptores. Las plataformas que se desmoronan dan 1,1 s antes de ceder. Corrientes máximas horizontales de 42 px/s frente a velocidad de nado de 130. Cada misión tiene fósiles `f1`, `f2`, `f3`, relojes y energía. Los puentes de las misiones 48 y 66 son necesarios para cerrar huecos y aparecen después de sus interruptores. Los checkpoints se colocan sobre segmentos sólidos de suelo, fuera de los huecos. Los portales se sitúan en suelo seguro; las compuertas requieren interruptores accesibles antes de cruzarlas.

Los valores de reloj son hipótesis iniciales dentro de 45–150 s y requieren pruebas humanas. La misión 55 conserva los 90 s y la medalla con 20 s restantes del GDD. No se afirma balance final por tener validación de datos.

## Lenguaje de composición

Cada secuencia siguiente tiene puntos de inicio y longitudes propios. Los arrecifes y crestas forman ascensos y descensos; canales y pozas cambian profundidad/corriente y ofrecen bolsas de aire; islas, troncos y huecos recortan el suelo y exigen apoyos; cuevas y arcos añaden techos con rutas inferiores y escalones; copas y raíces abren ramas opcionales de altura; cerraduras enlazan interruptores y compuertas; manadas son fauna no agresiva con pasos elevados. Caídas, gas, lava, hielo, barro, viento, marea y persecuciones se combinan según cada objetivo. La misión 59 usa placas de presión activadas por Chrono: el contrato no implementa pesos móviles. Los nidos son zonas de paso, no objetivos atacables.

## Paleontología y ficción

Chrono es un viajero ficticio. Cada mundo usa una región y una edad puntuales, indicadas en los JSON; las especies nativas no cruzan sus intervalos de mundo. Burgess Shale 508 Ma; Anticosti hirnantiense 444,5 Ma; Ludlow 423 Ma; Cleveland Shale 360 Ma; Montceau 305 Ma; Sokolki 255 Ma; Chinle 215 Ma; Morrison 150 Ma; Yellow Cat 125 Ma; Hell Creek 66,1 Ma; Geiseltal 47 Ma; Collón Curá 15 Ma; Rancho La Brea 0,02 Ma. Los esquemas de ataque son ficción arcade. El paisaje glacial/cuaternario y las anomalías no pretenden reconstruir el clima exacto de La Brea; requieren revisión científica y artística antes de producción. Gastornis y Kelenken son aves; Smilodon es mamífero. No hay dinosaurios no avianos nativos en Paleozoico ni Cenozoico.

Los 13 núcleos pertenecen a los jefes 7,14,21,28,36,44,52,60,68,76,84,92,99. Cada arena dispone de tres mecanismos independientes y apoyos elevados; activarlos permite resolver el encuentro sin combate obligatorio. La misión 100 es la fuga posterior a Smilodon y el cierre de la anomalía.

## Composición por misión

| ID | Misión | Secuencia espacial (inicio + longitud) |
|---|---|---|
| 001 | La grieta azul | beach@180+400 > reef@580+580 > shelf@1160+620 |
| 002 | Mar de trilobites | pools@180+520 > islands@700+630 > bowl@1330+710 |
| 003 | Corriente inversa | channelL@180+620 > reef@800+570 > channelR@1370+720 |
| 004 | Arrecife de burbujas | reef@180+700 > cave@880+550 > air@1430+710 |
| 005 | Caverna de caparazones | cave@180+560 > locks2@740+760 > shelf@1500+610 |
| 006 | La gran marea | crumble@180+620 > islands@800+580 > tide@1380+650 |
| 007 | Anomalocaris | reef@180+600 > islands@780+510 |
| 008 | Bajo el mar antiguo | reef@180+550 > ledges@730+610 > arch@1340+680 |
| 009 | Espirales profundas | bowl@180+620 > cave@800+680 > spiral@1480+590 |
| 010 | Tormenta de arena marina | silt@180+650 > arch@830+520 > channelL@1350+750 |
| 011 | Canales cruzados | channelL@180+550 > channelR@730+620 > channelL@1350+700 > channelR@2050+490 |
| 012 | El arrecife perdido | ledges@180+580 > locks3@760+890 > reef@1650+550 |
| 013 | Glaciación | tide@180+650 > crumble@830+580 > islands@1410+760 |
| 014 | Cefalópodo gigante | arch@180+540 > cave@720+650 |
| 015 | La primera orilla | pools@180+560 > beach@740+630 > pools@1370+680 |
| 016 | El litoral fracturado | crumble@180+680 > islands@860+570 > crumble@1430+620 |
| 017 | Pinzas en la niebla | mist@180+590 > bowl@770+710 > arch@1480+620 |
| 018 | El jardín diminuto | garden@180+620 > shelf@800+660 > steps@1460+550 |
| 019 | Túnel del estuario | tide@180+690 > cave@870+660 > locks1@1530+550 |
| 020 | Fuga de la costa | islands@180+570 > tide@750+730 > crumble@1480+650 |
| 021 | Pterygotus | bowl@180+660 > steps@840+560 |
| 022 | El mundo de los peces | reef@180+640 > ridge@820+560 > shelf@1380+700 |
| 023 | Mandíbulas de piedra | channelR@180+710 > bowl@890+550 > cave@1440+710 |
| 024 | Cauce ancestral | pools@180+610 > ridge@790+610 > channelL@1400+680 |
| 025 | Fósil en la grieta | shelf@180+550 > arch@730+660 > ridge@1390+760 |
| 026 | Tierra firme | bowl@180+640 > steps@820+580 > beach@1400+610 |
| 027 | Corriente final | channelR@180+580 > tide@760+720 > islands@1480+660 |
| 028 | Dunkleosteus | ridge@180+620 > reef@800+580 |
| 029 | Bosques gigantes | canopy@180+630 > logs@810+650 > shelf@1460+600 |
| 030 | Pantano de raíces | mud@180+580 > roots@760+670 > islands@1430+710 |
| 031 | Alas primitivas | canopy@180+700 > garden@880+550 > ridge@1430+660 |
| 032 | Troncos flotantes | logs@180+620 > islands@800+740 > channelL@1540+560 |
| 033 | Lluvia de esporas | mist@180+570 > roots@750+710 > canopy@1460+670 |
| 034 | Reloj entre helechos | locks2@180+710 > canopy@890+610 > clocks@1500+680 |
| 035 | El bosque que cae | crumble@180+630 > canopy@810+680 > fall@1490+670 |
| 036 | Arthropleura | roots@180+650 > canopy@830+600 |
| 037 | Pangea ardiente | hot@180+620 > ridge@800+650 > shade@1450+700 |
| 038 | Cañón rojo | gap@180+710 > ridge@890+600 > gap@1490+650 |
| 039 | Refugio de sinápsidos | burrows@180+670 > shade@850+580 > ridge@1430+710 |
| 040 | La presa de sal | locks2@180+740 > channelR@920+650 > arch@1570+600 |
| 041 | Tormenta seca | shade@180+620 > silt@800+710 > cave@1510+610 |
| 042 | Falla volcánica | gas@180+700 > hot@880+610 > ridge@1490+670 |
| 043 | El gran morir | fall@180+610 > gas@790+720 > crumble@1510+680 |
| 044 | Inostrancevia | shade@180+650 > ridge@830+610 |
| 045 | Pangea despierta | dunes@180+660 > pools@840+570 > ridge@1410+730 |
| 046 | Huellas nuevas | tracks@180+660 > burrows@840+650 > garden@1490+620 |
| 047 | Sol implacable | hot@180+660 > shade@840+710 > hot@1550+580 |
| 048 | Río estacional | locks1@180+610 > bridge@790+790 > tide@1580+680 |
| 049 | Sombra de arcosaurio | arch@180+700 > burrows@880+600 > ridge@1480+680 |
| 050 | Grieta de lava | lava@180+640 > steps@820+620 > lava@1440+710 |
| 051 | La última sequía | crumble@180+700 > gap@880+590 > silt@1470+730 |
| 052 | Postosuchus | arch@180+630 > dunes@810+650 |
| 053 | Bosque de gigantes | tracks@180+620 > canopy@800+690 > roots@1490+650 |
| 054 | Colas del camino | herd@180+750 > shelf@930+590 > tracks@1520+670 |
| 055 | Puente de helechos | safe-entry@0+300 > two-upper-ledges@400+300 > predator-shortcut@850+380 > fern-fork@1240+280 > final-fossil-cornice@1800+450 |
| 056 | Cascada de niebla | waterfall@180+650 > ledges@830+640 > pools@1470+680 |
| 057 | Cañón de ecos | cave@180+640 > fall@820+650 > arch@1470+690 |
| 058 | Rastro del cazador | roots@180+650 > gap@830+710 > canopy@1540+720 |
| 059 | El nido perdido | locks3@180+800 > roots@980+600 > canopy@1580+610 |
| 060 | Allosaurus | canopy@180+690 > fall@870+620 |
| 061 | Primavera antigua | garden@180+630 > pools@810+660 > shelf@1470+700 |
| 062 | Manada en fuga | moving@180+740 > herd@920+600 > moving@1520+650 |
| 063 | Lodo traicionero | mud@180+690 > ridge@870+620 > mud@1490+690 |
| 064 | Garras veloces | burrows@180+610 > ridge@790+740 > arch@1530+680 |
| 065 | Fósiles cruzados | ridge@180+650 > gap@830+730 > shelf@1560+680 |
| 066 | Puente quebrado | moving@180+680 > crumble@860+720 > bridge@1580+640 |
| 067 | Emboscada en la ribera | pools@180+680 > gap@860+700 > burrows@1560+670 |
| 068 | Utahraptor | steps@180+640 > moving@820+690 |
| 069 | De vuelta a casa | beach@180+650 > tracks@830+680 > garden@1510+650 |
| 070 | Llanura de cuernos | herd@180+800 > ridge@980+610 > herd@1590+660 |
| 071 | Río del delta | mud@180+630 > logs@810+720 > channelR@1530+690 |
| 072 | Cielo inquieto | fall@180+660 > ridge@840+650 > shade@1490+710 |
| 073 | La primera roca | fall@180+720 > crumble@900+610 > lava@1510+720 |
| 074 | Refugio en ruinas | locks3@180+790 > cave@970+610 > ridge@1580+650 |
| 075 | Carrera de la extinción | crumble@180+730 > fall@910+700 > gap@1610+670 |
| 076 | Tyrannosaurus rex | shade@180+640 > fall@820+700 |
| 077 | Después del polvo | silt@180+600 > garden@780+700 > tracks@1480+680 |
| 078 | Bosque renacido | canopy@180+710 > pools@890+650 > roots@1540+680 |
| 079 | Huellas pequeñas | burrows@180+650 > tracks@830+700 > shelf@1530+660 |
| 080 | El lago silencioso | islands@180+740 > channelR@920+620 > logs@1540+720 |
| 081 | Ave territorial | nest@180+730 > arch@910+640 > garden@1550+680 |
| 082 | Franjas de lluvia | waterfall@180+690 > shade@870+650 > mud@1520+730 |
| 083 | La memoria del mundo | locks3@180+860 > shelf@1040+640 > canopy@1680+600 |
| 084 | Gastornis | nest@180+720 > arch@900+650 |
| 085 | Pastizales abiertos | dunes@180+700 > gap@880+740 > ridge@1620+650 |
| 086 | El río de polvo | crumble@180+750 > silt@930+650 > gap@1580+700 |
| 087 | Huellas de mamíferos | herd@180+720 > tracks@900+680 > burrows@1580+680 |
| 088 | Llanura en llamas | fire@180+740 > shade@920+700 > ridge@1620+650 |
| 089 | Pico entre sombras | burrows@180+730 > nest@910+680 > arch@1590+670 |
| 090 | Cañón del viento | wind@180+760 > gap@940+700 > ridge@1640+660 |
| 091 | La piedra incompleta | shelf@180+680 > locks2@860+810 > ridge@1670+670 |
| 092 | Kelenken | wind@180+680 > nest@860+720 |
| 093 | La gran helada | ice@180+700 > ridge@880+650 > ice@1530+720 |
| 094 | Pasos de mamut | herd@180+750 > gap@930+690 > ice@1620+670 |
| 095 | Cueva de escarcha | cave@180+700 > locks2@880+820 > ice@1700+620 |
| 096 | Avalancha | fall@180+730 > ice@910+700 > crumble@1610+710 |
| 097 | Último refugio | shelf@180+700 > cave@880+690 > ridge@1570+720 |
| 098 | Puerta de las eras | locks3@180+830 > moving@1010+700 > tide@1710+650 |
| 099 | Smilodon | cave@180+700 > ice@880+720 |
| 100 | El último segundo | locks3@180+840 > crumble@1020+760 > gap@1780+740 > fall@2520+560 |

## Validación y pendientes

El catálogo verifica formas, rangos, enums, claves, relaciones, coordenadas, relojes, fósiles, interruptores y presencia de los trece jefes antes de tipar los datos. Las pruebas cubren integridad, distribución, variedad geométrica, accesibilidad estática de coleccionables, progresión independiente por dificultad y unión idempotente del progreso. Evidencia ejecutada: 8/8 pruebas de `front/tests/catalog.test.ts` pasan mediante Vite 6.4.3 SSR y Node; TypeScript estricto del catálogo pasa sin diagnósticos. Se verificó además que los apoyos de fósiles e interruptores no quedan incrustados en techos sólidos. Estos controles no sustituyen partidas humanas ni certifican rutas ante enemigos, fases de peligros o dispositivos táctiles. Quedan pendientes pruebas de diversión, tiempos de primer intento, medallas con tres fósiles, todos los jefes en las tres dificultades y revisión paleontológica especializada.
