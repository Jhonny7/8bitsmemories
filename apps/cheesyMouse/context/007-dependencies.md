# Dependencias y alcance de publicación

## Auditoría ejecutada

Se ejecutó `npm audit --omit=dev --json`. El resultado informa cuatro alertas en dependencias de producción: una alta y tres moderadas. Proceden de `i18next`, `react-router`, `react-router-dom` y la propagación a `common-lib`.

La base entregada ya dependía de `common-lib` 1.1.74 e `i18next` 25. Las dependencias declaradas no se cambiaron a versiones mayores para ocultar alertas ni se modificó la librería compartida fuera de esta aplicación.

| Dependencia | Hallazgo del registro | Alcance observado |
| --- | --- | --- |
| `i18next < 26.3.4` | Extensión profunda de objetos heredados puede causar DoS, GHSA-6jcc-5g8w-32mx. | Los recursos de traducción del juego son JSON locales compilados; los niveles importados no aportan recursos de traducción. |
| `react-router < 7.18.3` | ReDoS en coincidencia de rutas y avisos de redirecciones/hidratación SSR. | La navegación del juego se gestiona en el presenter; la aplicación no implementa SSR ni recibe rutas de navegación de niveles. La dependencia llega mediante la librería común. |
| `react-router-dom`, `common-lib` | Propagación de los avisos anteriores. | Se utiliza `Icon` de la librería común conforme a las reglas del repositorio. |

Las pruebas funcionales no equivalen a demostrar ausencia de vulnerabilidades. Antes de una publicación pública conviene actualizar y verificar la librería compartida con versiones compatibles y corregidas de sus dependencias. Esa actualización requiere trabajo en el propietario de la librería; no se modificaron otras aplicaciones del repositorio.

## Tamaño y builds

El build separa React, las hojas de Material UI, la librería común y el código del juego. El código de entrada del juego ronda 150 KB minificados, 35 KB gzip. La librería común añade un chunk de unos 579 KB, 182 KB gzip, que produce una advertencia de tamaño de Vite. No es un fallo de compilación.

Los atlas originales y el audio se incluyen localmente y se precargan para jugar sin conexión. No se depende de CDN. La primera preparación sin conexión descarga todos los recursos; su indicador aparece al finalizar la instalación de la caché.

Android utiliza los avisos habituales de `flatDir` de Capacitor. Xcode advierte que la fase de CocoaPods sin salidas declaradas se ejecuta en cada build. Se registran como advertencias del empaquetado nativo, no como pruebas fallidas del motor.

## Pendientes externos

La publicación en tiendas, firma de distribución y prueba en dispositivos físicos requieren los equipos y cuentas del propietario. Se entregan compilaciones de depuración y simulador, sin afirmar que sean binarios ya firmados para tiendas.
