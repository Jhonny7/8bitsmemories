# Anuncios AdMob

La app Android configura el Application ID de Flappy Plop `ca-app-pub-3466598562541644~7755386723`. Si no se pasa `FLAPPY_ADMOB_APP_ID` como propiedad Gradle, `android/app/build.gradle` utiliza ese ID de producción.

El menú muestra un banner AdMob estándar (`BannerAdSize.BANNER`, anclado abajo al centro) con la unidad `ca-app-pub-3466598562541644/4154218918`. El banner se oculta al salir del menú y no se muestra durante la partida ni la cortinilla de marca. El menú reserva espacio inferior para evitar que el anuncio cubra el pie de página. No se habilita modo de prueba.

El servicio compartido solicita consentimiento UMP antes de inicializar AdMob y lo reutilizan el banner y los anuncios recompensados. El banner solo se solicita en plataformas nativas; la web no emula publicidad.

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

El banner de inicio y su Application ID ya usan los IDs de producción proporcionados. Para las mejoras recompensadas aún faltan configurar una unidad propia, activar y probar el callback SSV en la consola de AdMob y servir el endpoint por HTTPS. También falta validar consentimiento UMP, entrega de banners/video y vibración en dispositivo. El build local no acredita que una unidad real entregue un anuncio ni que Google llegue al callback desplegado. No hay credenciales ni servidor de producción configurados por este trabajo.
