# Frontend y distribución

## Tecnologías

React 19, TypeScript, Vite 6, Canvas 2D y Capacitor 7. Material UI `SwipeableDrawer` anclado abajo se utiliza para pausa, resultados, ayuda, configuración y confirmaciones. Los iconos de interfaz usan `Icon` de `common-lib` con fuente local. Los personajes y objetos del juego usan atlas PNG, no esos iconos.

El juego no muestra barra lateral ni herramientas del editor durante la partida. La interfaz tiene encabezado de nivel, contadores, tablero completo, explicación breve y controles separados del escenario. El editor se abre en una pantalla independiente.

## Ejecución

Requiere Node 22 o compatible y npm. Desde `front/`, ejecutar `npm ci` y `npm run dev`. El puerto configurado es 5177. `npm run build` genera `dist/`; `npm run preview` sirve producción en el puerto 4177. El editor está disponible desde la navegación y no requiere otro proceso.

Para alojar, distribuir el contenido de `dist/` por HTTPS. No abrir `index.html` como `file://`. No se requieren variables de entorno; `.env.example` no contiene secretos y no hace falta configurar API.

## Controles

- Flechas o WASD, joystick arrastrable como dinoRewind y deslizamiento horizontal/vertical.
- Mantener el teclado o el joystick encadena pasos al terminar cada animación; volver al centro o soltar detiene la secuencia. No hay diagonales. Cada casilla recorrida suma un paso, incluidas las automáticas.
- A permite jalar, y X o Mayús lo activan en teclado. B o espacio salta en los niveles habilitados; mantener B y elegir dirección permite apuntar sin caminar antes. Escape abre pausa. Z y retroceso no restauran jugadas.
- Los controles se detienen al perder foco, cancelar un gesto o abrir una hoja.
- Gatos y mecanismos solo avanzan con acciones lógicas válidas.

## Preferencias y accesibilidad

Español e inglés contienen la interfaz, los 30 nombres e indicaciones completos. Se incluyen recursos para portugués, alemán, japonés, chino e hindi con interfaz principal traducida y fallback inglés para cadenas especializadas. El idioma del dispositivo se detecta al iniciar y se utiliza inglés si no está soportado. Todas las cadenas visibles pertenecen a JSON; el motor solo almacena claves.

La configuración de partida contiene reinicio, ayuda y avance de un paso por gesto. No hay herramientas secundarias debajo del tablero: joystick a la izquierda y botones A/B siempre visibles a la derecha, también en horizontal. Los botones deshabilitados indican las habilidades que la misión no permite. La configuración permite idioma, tamaño global de texto, sonido, volúmenes separados, vibración opcional, reducción de efectos, duración de animación y controles. Las llaves y puertas se distinguen por color y por símbolos: rombo rojo, círculo azul, triángulo verde y cuadrado amarillo. Las imágenes del tablero tienen descripción accesible y el estado lógico se anuncia en una región viva. El editor ofrece casillas como botones accesibles al teclado.

## Android

Java 21 y Android SDK 35 o superior. Los proyectos están en `front/android` y `front/ios`.

```sh
npm run build:capacitor
npx cap sync android
cd android
./gradlew assembleDebug --no-daemon --console=plain
```

Seleccionar Java 21 mediante la configuración local del equipo si otra versión está predeterminada. El APK está en `android/app/build/outputs/apk/debug/app-debug.apk`. Es de depuración; publicar requiere configuración y clave de firma del propietario.

## iOS

Requiere macOS, Xcode y CocoaPods.

```sh
npm run build:capacitor
npx cap sync ios
cd ios/App
xcodebuild -workspace App.xcworkspace -scheme App -configuration Debug -sdk iphonesimulator -destination 'generic/platform=iOS Simulator' CODE_SIGNING_ALLOWED=NO build
```

La compilación de simulador no necesita certificado. Distribuir en dispositivo o App Store requiere cuenta de Apple, equipo y firma del propietario. No se instaló la aplicación en dispositivos físicos ni se publicó en tiendas.

Antes de compilar, revisar `cap sync`: copia `dist`, actualiza referencias a los tres plugins nativos y las dependencias del proyecto. No modificar fuentes nativas generadas para implementar reglas del juego.

## Audio y herramientas editoriales

El primer gesto desbloquea `AudioContext` y precarga el banco `audio/feedback/`. Los pasos alternan dos clips; quesos y derrotas incorporan chillidos del ratón. Cada ítem, mecanismo y peligro tiene su evento y sonido. Los volúmenes de música y efectos siguen independientes; pausa y silencio detienen fuentes activas.

## PWA y distribución web

Vite publica bajo `/cheesy-mouse/`. `public/manifest.webmanifest`, el service worker generado en build y los iconos de `public/art/` habilitan la instalación y el modo sin conexión. `public/publicidad.html` es la entrada publicitaria localizada a siete idiomas; todos sus enlaces de acción dicen “Jugar”. El botón de instalación de la app usa `beforeinstallprompt` y ofrece instrucciones para Safari/iOS.

El build publicable está en `front/dist/` y se conserva en Git mediante excepciones específicas del `.gitignore` raíz. `config.txt` sirve la página publicitaria, el manifiesto, el service worker y los recursos desde esa carpeta; ambos repositorios mantienen una copia idéntica para el VPS.

Los efectos originales nuevos proceden de Sound (`audiogen:generate-audio`). `tools/prepare-feedback-audio.py <wav-principal> <wav-adiciones>` recorta los dos originales preservados en `artifacts/audio/feedback-v2/` y `feedback-additions/`, exporta 24 WAV mono a 24 kHz y registra duración, pico y RMS en `public/audio/feedback/index.json`. No se sintetiza música nueva. `tools/translations.py` aplica al final `update-feedback-locales.py`, evitando perder los textos de pasos y joystick al regenerar idiomas.

## Presentación retro

Toda la tipografía de interfaz usa Ubuntu regular y negrita local (`public/fonts/Ubuntu-*.ttf`, licencia `UFL-Ubuntu.txt`), incluida la tipografía del tema MUI y el editor. Los glifos de iconos mantienen su fuente técnica Material Icons. La identidad de cheesyMouse usa fondo chocolate, encabezados amarillo queso, contadores crema, acentos naranja y marcos de píxel. El terreno separa bloques de queso con huecos cuadrados y suelo marrón oscuro; hielo, huecos y grietas tienen marcas propias. El joystick tiene un pomo amarillo con agujeros de queso. Los personajes y objetos conservan los atlas originales. No hay CDN ni nueva dependencia.
