# Estado y validaciones

## Revisión 3: colocación de cajas e identidad de queso

La campaña de treinta mapas se reconstruyó como rompecabezas de dos cajas sobre dos placas desde el nivel 1. Las compuertas en serie requieren conservar ambas posiciones y los accesos para empujar. El primer mapa tiene un límite inferior demostrado de catorce empujes; las pruebas comprueban que una secuencia corta de decisiones incorrectas puede bloquearlo. Los demás mapas exigen como mínimo entre diez y quince empujes incluso al ignorar las reglas adicionales.

La progresión introduce interruptores, quince mapas con salto, suelo frágil en el tercer mundo, hielo en los posteriores, patrullas y portales. Se certifica cada solución con el motor real y se registra el mínimo de empujes, los empujes de la solución, los cambios de dirección y la semilla en `front/public/levels/puzzle-metrics.json`. Las estrellas siguen midiendo pasos efectivos. La dificultad no se define por longitud de recorrido.

La interfaz tiene una identidad retro propia en amarillo queso, naranja y chocolate: paredes de queso, suelo oscuro, encabezado amarillo, contadores crema y pomo de joystick con agujeros. Se conserva Ubuntu local. El tablero vertical completo aprovecha la pantalla móvil, con joystick a la izquierda y B a la derecha en los mapas habilitados. Reinicio, ayuda y avance de un paso siguen en configuración. No hay deshacer jugadas.

El guardado usa `campaign: 3`. Se conservan preferencias, desbloqueos y estrellas; los récords de los mapas anteriores se archivan para no compararlos con los nuevos. No hay cuentas, API ni base de datos.

## Verificaciones

La certificación exacta de los treinta mapas, el build web, TypeScript, el formato, la sintaxis Python, las siete traducciones y `npx cap sync` se completaron. Los resultados finales de las suites completas se registran en `artifacts/validation-summary.json` al terminar.

La primera ejecución de las pruebas unitarias detectó una suposición antigua en la prueba de tiempos: esperaba que el primer paso a la derecha fuera válido en el nivel 1. Se independizó el dato de prueba de la geometría de campaña. La prueba enfocada de renderizado pasó; se volvió a ejecutar la suite completa.

Las primeras pruebas de contenido también detectaron combinaciones de terreno frágil que superaban el presupuesto del solucionador en mundos avanzados. El terreno frágil queda concentrado en el tercer mundo, y las soluciones definitivas de los treinta mapas fueron certificadas sin resultados indeterminados. El worker mantiene cancelación y doce segundos de límite; admite hasta 180 000 estados.

## Distribución y pendientes

El ZIP web está en `artifacts/CheesyMouse-web.zip`. Los 108 archivos de `front/dist` coinciden byte a byte con el ZIP y los recursos sincronizados de Android/iOS. Las capturas finales y el informe de navegador se guardan dentro de `artifacts/`.

Persiste la advertencia previa de Vite por el chunk de `common-lib`, aproximadamente 579 KB. No se añadieron dependencias. La auditoría histórica de dependencias se mantiene documentada en `007-dependencies.md`; no se volvió a ejecutar como parte de este cambio.

No se recompilaron APK ni binarios de simulador iOS, y los binarios históricos no representan esta revisión. No se realizaron pruebas en dispositivos físicos ni firma o publicación en tiendas. Estas operaciones requieren una compilación nativa posterior y, para distribuir, las cuentas y certificados del propietario. No hay servidores, credenciales o migraciones que configurar para jugar localmente.
