# Estado y validaciones

## Revisión 3: colocación de cajas e identidad de queso

La campaña de treinta mapas se reconstruyó como rompecabezas de dos cajas sobre dos placas desde el nivel 1. Las compuertas en serie requieren conservar ambas posiciones y los accesos para empujar. El primer mapa tiene un límite inferior demostrado de catorce empujes; las pruebas comprueban que una secuencia corta de decisiones incorrectas puede bloquearlo. Los demás mapas exigen como mínimo entre diez y quince empujes incluso al ignorar las reglas adicionales.

La progresión introduce interruptores, quince mapas con salto, suelo frágil en el tercer mundo, hielo en los posteriores, patrullas y portales. Se certifica cada solución con el motor real y se registra el mínimo de empujes, los empujes de la solución, los cambios de dirección y la semilla en `front/public/levels/puzzle-metrics.json`. Las estrellas siguen midiendo pasos efectivos. La dificultad no se define por longitud de recorrido.

La interfaz tiene una identidad retro propia en amarillo queso, naranja y chocolate: paredes de queso, suelo oscuro, encabezado amarillo, contadores crema y pomo de joystick con agujeros. Se conserva Ubuntu local. El tablero vertical completo aprovecha la pantalla móvil, con joystick a la izquierda y B a la derecha en los mapas habilitados. Reinicio, ayuda y avance de un paso siguen en configuración. No hay deshacer jugadas.

El guardado usa `campaign: 3`. Se conservan preferencias, desbloqueos y estrellas; los récords de los mapas anteriores se archivan para no compararlos con los nuevos. No hay cuentas, API ni base de datos.

## Verificaciones

Ejecutadas sobre los archivos definitivos el 28 de diciembre de 2026:

| Comando o comprobación | Resultado |
| --- | --- |
| `npm test` | 49 aprobadas, cero fallidas. Incluye campaña, límites de empujes y bloqueos iniciales. |
| `node --import tsx tools/verify-levels.ts --certify` | Treinta soluciones óptimas certificadas y reproducidas; métricas y umbrales actualizados. |
| `npm run test:browser` | 18 aprobadas, cero fallidas. Los treinta mapas completados por la interfaz, desbloqueo secuencial y noventa estrellas persistidas. |
| Chrome: controles y regresiones | Ubuntu local, B, dos contactos simultáneos, teclado, pausa, ausencia de deshacer, configuración, editor y reacciones de los cuatro peligros aprobados. |
| Chrome: presentación y modo offline | Tablero completo en móvil pequeño, horizontal y escritorio, texto grande, sprites, treinta WAV y recarga sin conexión aprobados. |
| `npm run build` | TypeScript y Vite aprobados. |
| `npm run format:check` | Aprobado. |
| Herramientas y traducciones | Python y recursos de los siete idiomas comprobados. |
| `npx cap sync` | Android, iOS y web sincronizados; CocoaPods completado. |
| Gradle `assembleDebug`, Java 21 | APK de depuración compilado y actualizado en `artifacts/CheesyMouse-debug.apk`. |
| Comparación de distribución | Los 108 archivos web coinciden byte a byte con el ZIP, ambas copias nativas y el contenido web del APK. |

El resumen actual está en `artifacts/validation-summary.json` y el informe de Chrome en `artifacts/playwright-report/`. Las capturas `cheese-opening-mobile.png` y `cheese-campaign-mobile.png` muestran el primer mapa y el nivel con salto. El listado de archivos modificados se encuentra en [008-delivery.md](008-delivery.md).

Las primeras ejecuciones detectaron dos supuestos antiguos en las pruebas: un movimiento inicial fijo para medir animación y el punto de partida heredado para los escenarios de peligro. Los datos de prueba se independizaron de la campaña; las suites completas finales quedaron aprobadas. No quedan errores introducidos observados en las validaciones ejecutadas.

Las primeras pruebas de contenido también detectaron combinaciones de terreno frágil que superaban el presupuesto del solucionador en mundos avanzados. El terreno frágil queda concentrado en el tercer mundo, y las soluciones definitivas de los treinta mapas fueron certificadas sin resultados indeterminados. El worker mantiene cancelación y doce segundos de límite; admite hasta 180 000 estados.

## Distribución y pendientes

El ZIP web está en `artifacts/CheesyMouse-web.zip`. Los 108 archivos de `front/dist` coinciden byte a byte con el ZIP y los recursos sincronizados de Android/iOS. Las capturas finales y el informe de navegador se guardan dentro de `artifacts/`.

Persiste la advertencia previa de Vite por el chunk de `common-lib`, aproximadamente 579 KB. No se añadieron dependencias. La auditoría histórica de dependencias se mantiene documentada en `007-dependencies.md`; no se volvió a ejecutar como parte de este cambio.

El APK Android de depuración sí corresponde a esta revisión. No se recompiló el binario de simulador iOS; el proyecto iOS queda sincronizado y listo para compilar. No se realizaron pruebas en dispositivos físicos ni firma de distribución o publicación en tiendas. Para distribuir se requieren las cuentas y certificados del propietario. No hay servidores, credenciales o migraciones que configurar para jugar localmente.
