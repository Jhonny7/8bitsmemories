# Backend y persistencia

## Operación local

Este MVP no requiere servidor de aplicación, NestJS, PHP, cuenta, Firebase ni base de datos. La carpeta `backend/` documenta esta decisión. El servidor de Vite solo distribuye los archivos durante el desarrollo; en producción basta alojamiento estático con HTTPS para habilitar el service worker.

No hay endpoints de escritura ni migraciones. No se ejecutaron scripts, seeds ni consultas contra bases externas.

## Contratos de lectura

| Recurso estático | Contrato |
| --- | --- |
| `levels/index.json` | Array ordenado de `{ id, nameKey, descriptionKey, world, file }`. |
| `levels/level_XXX.json` | Nivel v1 validado por el esquema y el validador semántico. |
| `levels/solutions.json` | Soluciones certificadas, número óptimo y estados explorados por nivel. |
| `art/sprites/*.png` | Atlas originales locales; no hay dependencia de CDN. |
| `audio/*.wav` | Seis pistas ambientales; el banco activo de efectos está en `audio/feedback/*.wav` (24 clips y `index.json`). |

Las rutas se resuelven respecto a `BASE_URL`, permitiendo distribución bajo un subdirectorio. Las traducciones se incluyen en el bundle y no requieren solicitudes remotas.

## Guardado v2 y migración

`cheesy-mouse.save.v1` en `localStorage` contiene `version`, `settings`, `results`, `unlocked`, `lastLevel` y `statistics`. El contenido usa `version: 2`, manteniendo los nombres de las dos claves locales. Cada resultado conserva las mejores estrellas y `bestSteps`. Los archivos v1 se migran conservando desbloqueos, preferencias, intentos y victorias: `bestMoves` pasa a `previousBestMoves`, `bestSteps` empieza en `null` y las acciones acumuladas se guardan como `statistics.previousMoves`. El total nuevo usa `statistics.steps`; no mezcla medidas distintas. La preferencia `dpad` se convierte a `joystick`. Repetir un nivel nunca empeora el récord.

`cheesy-mouse.backup.v1` conserva el último guardado válido antes de sobrescribir el principal. Se valida el contenido al restaurarlo. Si el principal es inválido, se intenta la copia; si el navegador impide almacenar datos, se mantiene la sesión en memoria y se muestra advertencia. No se declara éxito persistente ante un error de almacenamiento.

Idioma, tamaño de fuente global, controles, volumen, vibración, efectos y velocidad de animación se conservan. Borrar progreso requiere confirmación y conserva preferencias. No hay cuentas que eliminar; esta acción borra los datos locales del jugador y reemplaza también la copia anterior.

El historial de deshacer pertenece al intento en curso; no se promete reanudar un intento parcial tras cerrar. Al volver se conserva el último nivel y los récords.

## Sin conexión

El build crea `sw.js` con lista completa de recursos y una versión derivada de su contenido. La instalación precarga recursos, niveles, sonidos, fuentes y atlas antes de activar la caché. Una actualización retira las cachés anteriores. Capacitor sirve los mismos archivos desde el paquete nativo; no necesita service worker.
