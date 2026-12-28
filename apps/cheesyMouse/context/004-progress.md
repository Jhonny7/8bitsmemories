# Estado y validaciones

## Implementado

- Motor determinista con cajas, llaves, puertas, trampas, suelo frágil, hielo, flechas, interruptores, placas, puentes, portales y gatos.
- Treinta niveles JSON independientes, seis mundos y soluciones certificadas mediante Dijkstra por pasos efectivos.
- Joystick arrastrable con el gesto y las dimensiones de dinoRewind: mantener avanza, centrar o soltar detiene, cambiar de eje guía el paso siguiente. Flechas y WASD también admiten mantener.
- Movimiento secuencial sin intentos solapados. Cada casilla recorrida cuenta un paso, incluidos hielo y flechas; los saltos de portal no suman. Las paredes no incrementan el contador.
- Animaciones al contacto para trampa, captura por gato, caída y bucle, antes de abrir la derrota. Frágiles y mecanismos animan sus texturas/fotogramas.
- Banco nuevo de 24 efectos de Sound: pasos alternos, chillidos del ratón, objetos, mecanismos y peligros. Las seis músicas anteriores se conservan.
- Guardado v2 con migración de v1: conserva estrellas, niveles, preferencias e historial de acciones antiguo sin mezclarlo con récords y estadísticas nuevos de pasos.
- Deshacer por acción completa, reinicio, pausa, victoria, derrota, estrellas y desbloqueo secuencial.
- Editor con capas, conexiones, rutas, historial, importación/exportación JSON, validación, solver cancelable y reproducción visual.
- Personajes e ítems en spritesheets PNG originales. Tablero completo con escala uniforme y sin cámara.
- Distribución web sin conexión y recursos sincronizados con Capacitor Android/iOS.

## Verificación de esta actualización

Ejecutada el 28 de diciembre de 2026:

| Comando o comprobación | Resultado |
| --- | --- |
| `npm test` | 41 pruebas aprobadas, cero fallidas. Motor, costes del solver, persistencia/migración, concurrencia de entrada, joystick y animación. |
| `node --import tsx tools/verify-levels.ts --certify` | 30 niveles recertificados por pasos; reproducción ganadora con el coste exacto. |
| `npm run levels:verify` | 30 niveles aprobados sin modificar archivos. |
| `npm run test:browser -- --timeout=45000` | 14 pruebas aprobadas, cero fallidas. Campaña completa y 90 estrellas persistidas; joystick sostenido, giro, centro, liberación, pared, teclado sostenido, pausa y pérdida de foco. |
| Reacciones de peligros en Chrome | Trampa, gato, caída y bucle permanecen visibles antes del resultado; se comprueba la reproducción del clip correspondiente y del susto del ratón. |
| Audio y modo sin conexión | 30 WAV decodificados (6 músicas y 24 efectos); todos los efectos tienen señal y no saturan. Recarga, niveles y solver funcionan sin conexión. |
| Diseño y regresiones | Tablero completo en móvil, móvil pequeño, horizontal y escritorio; texto grande; sprites animados; ajustes, editor, deshacer, reinicio y recuperación de derrota. |
| `npm run build` | TypeScript y Vite aprobados. |
| `npm run format:check` | Aprobado. |
| Herramientas y traducciones | Sintaxis Python válida; textos de pasos y joystick presentes en los siete idiomas. |
| `npx cap sync` | Android, iOS y web sincronizados. |
| Gradle `assembleDebug`, Java 21 | Compilación Android aprobada y APK actualizado. |
| Xcode Debug, iOS Simulator, `CODE_SIGNING_ALLOWED=NO` | Compilación de simulador aprobada. |
| Comparación final de paquetes | Los 104 recursos web coinciden byte a byte con el ZIP, el APK y la aplicación iOS compilada. |

La primera ejecución ampliada descubrió un dato incorrecto en la preparación de una prueba: buscaba «Continuar» sin registrar un nivel completado. Se corrigió el guardado de prueba y la suite completa final pasó. No quedan fallos funcionales observados en los flujos ejecutados.

El resumen y los hashes están en `artifacts/validation-summary.json`; el informe completo de Chrome está en `artifacts/playwright-report/`. Las capturas `reaction-{trap,cat,fall,loop}.png` muestran las reacciones antes del resultado.

## Advertencias preexistentes y alcance manual

Vite conserva la advertencia por el tamaño del chunk de `common-lib`; Gradle informa del repositorio `flatDir` y Xcode de la fase de CocoaPods sin salidas declaradas. No impiden las compilaciones. La auditoría de dependencias previa informa de una alerta alta y tres moderadas: ver [007-dependencies.md](007-dependencies.md). Esta actualización no cambia dependencias compartidas ni otras aplicaciones.

No hay servicios, cuentas, bases ni credenciales pendientes para jugar localmente. No se ejecutó la aplicación en un dispositivo físico. Firma de distribución, publicación en tiendas y pruebas físicas requieren equipos/cuentas del propietario.

Español e inglés están completos. Los otros cinco idiomas incluyen los textos nuevos de pasos y joystick, y conservan el fallback inglés previo para herramientas especializadas del editor.

## Entregables

- `artifacts/CheesyMouse-debug.apk`: APK Android de depuración actualizado.
- `artifacts/CheesyMouse-web.zip`: distribución web actualizada, lista para servir por HTTP/HTTPS.
- `artifacts/ios-build/Build/Products/Debug-iphonesimulator/App.app`: aplicación actualizada para simulador.
- `artifacts/game-sprites-desktop.png` y `game-sprites-mobile.png`: capturas de la partida con joystick.
- [008-delivery.md](008-delivery.md): inventario de archivos y cambios de esta actualización.
