# Estado y validaciones

## Revisión 4: jalar con A y controles permanentes

A permite jalar cajas mediante un movimiento real de retroceso. Un toque jala la caja hacia la que se apuntó; mantener A y mover el joystick alejándose de ella encadena jalones hasta soltar o encontrar un obstáculo. X o Mayús habilitan el mismo modo con flechas o WASD. Cada jalón suma un paso y resuelve mecanismos y enemigos como una jugada nueva. No restaura inventario, posiciones anteriores ni contadores; no hay deshacer.

A y B se muestran siempre en la derecha del joystick. Cada botón aparece deshabilitado cuando su misión no permite la habilidad. Los treinta mapas actuales habilitan jalar; quince habilitan saltar. Los tableros y objetos se conservan. `rules.allowPull` es opcional y los archivos importados antiguos conservan su comportamiento si no lo incluyen. El editor habilita jalar en sus mapas nuevos.

Los treinta mínimos de pasos y soluciones se recertificaron con los jalones. Las métricas de cajas ahora usan desplazamientos individuales por empuje o jalón (`minimumBoxMoves`, `boxMoves`), sin mezclar los antiguos mínimos de solo empujes. El guardado usa `campaign: 4`, conserva preferencias, estrellas y desbloqueos y archiva los récords anteriores.

## Verificaciones finales

| Comando o comprobación | Resultado |
| --- | --- |
| `npm test` | 56 aprobadas, cero fallidas. Incluye jalones en cuatro direcciones, recuperación de esquinas, bloqueo, placas, puentes, peligros, hielo y solvencia. |
| `node --import tsx tools/verify-levels.ts --certify` | Treinta soluciones óptimas certificadas y reproducidas. |
| `npm run test:browser` | 20 aprobadas, cero fallidas. Treinta niveles jugados y noventa estrellas persistidas; recuperación con A, jalado multitáctil sostenido, X, Mayús+WASD y A/B deshabilitados visibles. |
| Chrome: regresiones | Salto B, pausa, ausencia de deshacer, preferencias, editor, fuentes locales, tamaños de pantalla, audio y modo offline aprobados. |
| `npm run build` | TypeScript y Vite aprobados. |
| `npm run format:check` | Aprobado. |
| Herramientas y traducciones | Sintaxis Python y claves de A/B presentes en los siete idiomas comprobadas. |
| `npx cap sync` | Android, iOS y web sincronizados. |
| Gradle `assembleDebug`, Java 21 | APK de depuración actualizado en `artifacts/CheesyMouse-debug.apk`. |
| Comparación de distribución | Los 108 archivos de `dist` coinciden con ZIP, APK y ambas copias nativas. |

No quedan fallos observados en las validaciones finales. Persisten las advertencias previas de Vite por el chunk de `common-lib` y de Gradle por `flatDir`; no se añadieron dependencias.

El resumen está en `artifacts/validation-summary.json`, el informe de Chrome en `artifacts/playwright-report/` y el listado de archivos en [008-delivery.md](008-delivery.md). Las capturas `controls-ab-mobile.png`, `controls-ab-jump-mobile.png` y `pull-recovery-mobile.png` muestran los controles y la recuperación de la caja.

## Distribución y pendientes

El APK Android y el ZIP web corresponden a esta revisión. El proyecto iOS está sincronizado, pero no se recompiló su binario. No se ejecutaron pruebas físicas ni firma de distribución o publicación en tiendas. No hay cuentas, servidores, credenciales o migraciones de base de datos nuevos.
