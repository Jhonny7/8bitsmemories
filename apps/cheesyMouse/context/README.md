# Cheesy Mouse

Videojuego original de acertijos 2D para web y Capacitor. El ratón recoge todos los quesos y vuelve a su madriguera. Campaña de 30 niveles JSON independientes en seis mundos, intentos ilimitados, estrellas, guardado local, editor visual y solucionador exacto por pasos. Rompecabezas de cajas y placas desde el nivel 1, con límites de movimientos de cajas comprobados y mecanismos progresivos. Joystick izquierdo, A para jalar y B para saltar; ambos siempre visibles y habilitados según la misión. No hay opción de deshacer. Ubuntu local y presentación retro cálida en amarillo queso, naranja y chocolate. Reinicio y controles de un paso en configuración.

La aplicación funciona sin cuenta, API ni base de datos. El motor TypeScript compartido es determinista; el frontend usa React con separación Model–View–Presenter y renderizado Canvas 2D mediante spritesheets PNG originales animados. La partida ocupa la pantalla completa, sin barra lateral, cámara ni zoom. Cada casilla conserva su proporción.

## Lectura

1. [Arquitectura e invariantes](001-architecture.md).
2. [Backend y almacenamiento](002-backend.md).
3. [Frontend, ejecución y distribución](003-frontend.md).
4. [Estado y validaciones](004-progress.md).
5. [Crear niveles, esquema y conexiones](005-levels.md).
6. [Arte, spritesheets y animaciones](006-art.md).
7. [Dependencias y alcance de publicación](007-dependencies.md).
8. [Archivos y entregables](008-delivery.md).

## Inicio rápido

Desde `apps/cheesyMouse/front`:

```sh
npm ci
npm run dev
```

Abrir el puerto 5177. Para comprobar la versión de producción con soporte sin conexión:

```sh
npm run build
npm run preview
```

Abrir `http://127.0.0.1:4177`. La primera visita debe hacerse con conexión al servidor local; esperar al indicador de disponibilidad sin conexión. Android e iOS incluyen todos los recursos dentro del paquete.

## Verificación

```sh
npm test
npm run levels:verify
npm run test:browser
npm run format:check
npm run build
```

Las pruebas de navegador utilizan Google Chrome instalado. Los resultados y capturas se guardan dentro de `apps/cheesyMouse/artifacts/`. No se requieren variables de entorno, servicios externos ni credenciales. No ejecutar Git ni escrituras en bases externas. Todo el trabajo pertenece exclusivamente a esta aplicación.
