# Android

Proyecto generado con Capacitor 7 en `front/android/`. Application ID `mx.com.ochobitsmemories.flappy.plop`; nombre Flappy Plop; SDK mínimo 23, compilación y destino 35, Java 21. Los comandos conservan el patrón de DinoRewind:

El proyecto `front/android/` se conserva y puede versionarse junto con FlappyPlop. El `.gitignore` raíz exceptúa esta carpeta; cachés Gradle, `local.properties` y directorios `build/` permanecen excluidos.

```sh
cd apps/flappyPlop/front
npm install
npm run build:capacitor
npx cap sync android
npm run android:nopen
```

`build:capacitor` usa `front/.env.capacitor`, con base local `/` y URLs HTTPS completas del backend VPS, y activa los IDs productivos de AdMob. `android:nopen` usa el modo `capacitor-test` y unidades de prueba para desarrollo; `android:release:nopen` genera y sincroniza el bundle productivo antes de preparar el AAB de tienda. `npm run android` además abre Android Studio. Para regenerar iconos y splash, ejecutar `npm run assets:native` antes de sincronizar. Los recursos generados existen para densidades y orientaciones Android.

Compilar APK de depuración desde `front/android/`, con Android SDK y Java 21 configurados:

```sh
./gradlew --no-daemon assembleDebug
```

El APK se genera en `front/android/app/build/outputs/apk/debug/app-debug.apk`. La existencia de este comando no acredita su ejecución; consultar la evidencia en 004-progress.md.

## Barras y teclado

`MainActivity` controla una sola vez los insets del sistema, navegación, recortes de pantalla e IME, consumiéndolos para evitar duplicar márgenes en WebView. La vista se dibuja de borde a borde; `StatusBar` conserva iconos claros sobre fondo azul petróleo. La actividad aplica el margen útil real al contenido, por lo que ningún control debe quedar detrás de las barras. Se deshabilita el ajuste de márgenes adicional de Capacitor y el workaround de redimensionado fullscreen de Keyboard para evitar dos propietarios del mismo espacio.

El dispositivo se mantiene bloqueado en portrait durante toda la app. Al entrar al juego se oculta el teclado y la barra de estado; CSS rota el área del juego y el canvas a landscape sin girar el dispositivo. Al regresar al menú se restaura la barra. Las vistas web respetan safe areas y los formularios viven en drawers desplazables. La barra de navegación y los recortes siguen protegidos durante el juego.

SplashScreen se oculta después de inicializar los plugins nativos. Android 12+ utiliza el icono de launcher sobre el color del juego durante el arranque. No se conserva la copia de seguridad automática de Android porque contiene la credencial anónima del dispositivo.

## API y producción

La API relativa `/api` funciona con el proxy de Vite en desarrollo web. Una app nativa necesita compilar con `VITE_API_URL` y `VITE_SOCKET_URL` apuntando al servidor HTTPS real; `localhost` dentro del teléfono no es el equipo del desarrollador. Configurar `VITE_SOCKET_PATH` si Nginx publica los sockets bajo otra ruta. Autorizar el origen nativo en el backend. No configurar `server.url` para distribuir una web remota como sustituto de los assets compilados.

El build debug usa el Application ID oficial de pruebas de AdMob. El build release usa el Application ID de Flappy Plop, salvo que se configure la propiedad Gradle `FLAPPY_ADMOB_APP_ID`. `npm run android:nopen` sincroniza bundle y unidades de anuncios de prueba; `npm run android:release:nopen` sincroniza el bundle e IDs productivos antes de generar la versión de tienda. No añadir credenciales ni archivos de claves a `context/`. La validación de recompensas debe permanecer cerrada cuando el proveedor no esté configurado.

Pendientes externos: firma de release con keystore privado del propietario, ficha y políticas de Google Play, Application ID/ads definitivos, consentimiento UMP según configuración del proveedor, servidor HTTPS y comprobación física de teclado, barras, sonido, vibración y multitouch. No se deben inferir resultados en teléfono a partir de una compilación web o de Gradle.
