# Anuncios AdMob

La app Android usa el Application ID de pruebas de Google en variantes `debug` (`ca-app-pub-3940256099942544~3347511713`) y el Application ID de Flappy Plop en `release` (`ca-app-pub-3466598562541644~7755386723`). La propiedad Gradle `FLAPPY_ADMOB_APP_ID` permite sustituir el ID productivo al compilar release.

El menú muestra un banner AdMob adaptable (`BannerAdSize.ADAPTIVE_BANNER`, ancho completo disponible, anclado abajo al centro) con la unidad `ca-app-pub-3466598562541644/4154218918`. El banner se oculta al salir del menú y no se muestra durante la partida ni la cortinilla de marca. El menú reserva dinámicamente el alto reportado por el SDK para evitar que el anuncio cubra el pie de página. El build de tienda usa el ID de bloque de producción; el build de desarrollo usa la unidad de banner de prueba de Google (`ca-app-pub-3940256099942544/9214589741`).

El servicio compartido solicita consentimiento UMP antes de inicializar AdMob y lo reutilizan el banner y los anuncios recompensados. Cuando UMP indica que se requiere, Ajustes muestra un acceso a Opciones de privacidad para que el usuario vuelva a abrir el formulario y cambie sus elecciones; después se actualiza la solicitud del banner. El banner solo se solicita en plataformas nativas; la web no emula publicidad.

## Anuncios recompensados

El cliente nativo utiliza el plugin AdMob existente en HammerRush. La recompensa es una mejora permanente de un atributo de un ave desbloqueada. Las mejoras se aplican a futuras partidas, con límite de cinco niveles por atributo. La web no muestra un anuncio nativo ni entrega recompensas simuladas.

## Contratos

- `GET /api/rewards/config`, con Bearer: modo `unavailable`, `test` o `admob`, disponibilidad y `adUnitId` cuando corresponde.
- `POST /api/rewards/intents`, con Bearer, `{birdId,stat}`: crea un intento ligado al jugador, especie y atributo; devuelve `id`, `customData` y `adUnitId` para cargar el anuncio.
- `GET /api/rewards/admob/ssv`: callback del proveedor. No utiliza Bearer; valida la firma original y sus parámetros antes de conceder la mejora.
- `POST /api/rewards/test-complete`, con Bearer, `{intentId}`: exclusivamente modo de prueba habilitado fuera de producción. Está bloqueado en producción aunque exista la variable de pruebas.

El cliente pasa el ID del jugador como `ssv.userId` y el ID del intento como `ssv.customData` antes de mostrar el video. El callback local de video completado no concede el upgrade. Después del anuncio, se vuelve a consultar el perfil mientras llega el callback del servidor; un retraso no se presenta como una recompensa confirmada.

## Configuración de producción

Configurar `FLAPPY_ADMOB_ENABLED=true`, `FLAPPY_ADMOB_REWARDED_ID` con la unidad recompensada propia y `FLAPPY_ADMOB_REWARD_ITEM=bird_upgrade`. En AdMob, la unidad debe entregar cantidad **1**, nombre **bird_upgrade**, y apuntar al callback HTTPS público `/api/rewards/admob/ssv` bajo el prefijo de despliegue real. El Application ID nativo se configura con la propiedad Gradle `FLAPPY_ADMOB_APP_ID`; no confundir ese ID con el de la unidad de anuncio.

Sin configuración válida, el servidor responde `unavailable` y rechaza intentos. El modo de desarrollo requiere `FLAPPY_REWARD_TEST_MODE=true`, no representa un anuncio real y debe mostrarse claramente en la interfaz. El servidor de integración en memoria lo activa únicamente en su entorno aislado.

## Verificación y atomicidad

La implementación sigue el [protocolo oficial de callbacks SSV de AdMob](https://developers.google.com/admob/android/ssv). Conserva el contenido firmado de la query sin reordenar ni decodificar. Verifica con la implementación ECDSA/SHA-256 establecida de Node y las claves públicas del endpoint fijo de Google. Las claves se renuevan cada seis horas, con límite de refresco y timeout; una indisponibilidad rechaza la verificación. Se rechazan parámetros duplicados, firma desconocida, unidad no permitida, cantidad o nombre de recompensa incorrectos, identidad inválida y timestamp fuera de la ventana.

Solo el callback verificado proporciona el identificador de transacción del proveedor a `completeReward`. El repositorio bloquea el perfil y el intento, comprueba propietario, caducidad y nivel máximo y guarda la mejora con el evento en una transacción. El identificador del proveedor es único y el intento completado es idempotente. Un evento no puede premiar dos intentos diferentes.

Las pruebas locales utilizan claves efímeras de prueba y comprueban callbacks correctos, datos modificados, firmas faltantes, claves desconocidas, duplicados y parámetros de negocio incorrectos. No contactan AdMob ni una base de datos.

## Pendientes externos

La unidad de banner y el Application ID de release usan los IDs de producción proporcionados. Para las mejoras recompensadas aún faltan configurar una unidad propia, activar y probar el callback SSV en la consola de AdMob y servir el endpoint por HTTPS. El propietario debe configurar los mensajes UMP y completar las declaraciones de privacidad y Data safety de Play Console según las señales reales de AdMob y sus prácticas de datos. Falta validar consentimiento UMP y entrega de anuncios en dispositivo. El build local no acredita que una unidad real entregue un anuncio ni que Google llegue al callback desplegado. No hay credenciales ni servidor de producción configurados por este trabajo.


## Builds de prueba y publicación

`npm run android:nopen` genera el bundle `capacitor-test` y sincroniza Android para desarrollo: usa el App ID de prueba y unidades de banner/recompensa de prueba de Google. Para preparar el bundle de tienda, ejecutar `npm run android:release:nopen` antes de generar el AAB release; selecciona `.env.capacitor`, el Application ID y la unidad de banner productivos. No abrir anuncios productivos durante pruebas manuales; Google exige usar unidades de prueba durante desarrollo para evitar tráfico accidental. El AAB firmado y la ficha de tienda requieren el keystore y configuración de Play Console del propietario.

El banner adaptable se ancla abajo al centro y usa el ancho disponible de la pantalla. La pantalla nativa del menú reserva el alto reportado por el SDK en el borde inferior y desplaza su área desplazable arriba para que el banner quede debajo de las pestañas y el pie; se oculta en la intro y durante partidas. Este emplazamiento sigue el patrón anclado inferior y separado de controles de juego recomendado por la guía de banners.
