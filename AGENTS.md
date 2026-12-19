# Guía de trabajo del repositorio

Estas reglas aplican a todas las aplicaciones dentro de `apps/`. Las reglas de un `AGENTS.md` más cercano a los archivos modificados complementan estas instrucciones cuando sean específicas de una aplicación.

## Estructura oficial de una aplicación

Cada aplicación debe seguir esta estructura:

```text
apps/<nombreDeApp>/
├── backend/
│   ├── scripts/       # solo si el backend es NestJS
│   └── ...
├── front/
│   ├── android/
│   ├── ios/
│   ├── public/
│   ├── src/
│   └── ...
└── context/
    ├── README.md
    ├── 001-architecture.md
    ├── 002-backend.md
    ├── 003-frontend.md
    ├── 004-progress.md
    └── sql/
        ├── 001-schema.sql
        ├── 002-tables.sql
        └── 003-migrations.sql
```

La carpeta oficial del frontend es `front/`. No crear `frontend/`.

## Contexto obligatorio por aplicación

Toda aplicación dentro de `apps/` debe tener una carpeta `context/`. `context/README.md` es el punto de entrada para cualquier desarrollador o IA.

Los documentos del contexto deben ser Markdown o texto plano, legibles sin herramientas especiales, y explicar como mínimo:

- propósito y alcance de la aplicación;
- arquitectura;
- backend y frontend;
- endpoints y contratos;
- base de datos y relaciones;
- variables de entorno sin secretos;
- decisiones técnicas;
- estado actual;
- pendientes y próximos pasos;
- comandos de instalación, build, pruebas y despliegue.

Todo SQL debe vivir dentro de `context/sql/`. Los archivos SQL deben estar enumerados y ejecutarse en orden. Las migraciones nuevas no deben reutilizar números existentes.

Cada cambio relevante debe actualizar el documento de contexto correspondiente. No guardar credenciales, tokens, contraseñas reales, certificados privados ni service accounts dentro de `context/`.

## Backend

Identifica el stack mediante `nest-cli.json`, `package.json` o `composer.json`.

### NestJS

- Mantener separadas las capas de módulos, controladores, servicios, DTOs y validaciones.
- Colocar los scripts operativos en `backend/scripts/`.
- Ejecutar el build, las pruebas y el lint definidos en el `package.json` del backend.

### PHP

- Conservar la arquitectura existente.
- No agregar `backend/scripts/` como convención obligatoria para backends PHP.
- Validar cada archivo PHP modificado con `php -l`.

## Frontend

Los frontends son aplicaciones Capacitor y deben seguir la estructura y los patrones de las demás aplicaciones del repositorio.

- Mantener `src`, `public`, `android`, `ios` y `resources` cuando correspondan.
- Reutilizar los servicios, componentes y patrones existentes antes de crear abstracciones nuevas.
- Validar con el build web y `npx cap sync` antes de compilar Android o iOS.
- Revisar el impacto de `cap sync` antes de modificar archivos nativos generados.
- No usar `hero-card` ni bloques hero/promocionales grandes como pantalla inicial. Preferir un encabezado simple con título, descripción breve y la acción principal en el contenido funcional.

## Forma de trabajo

- Leer primero `apps/<app>/context/README.md` y cualquier `context/AGENTS.md` relacionado.
- Para cambios de código, aplicar las instrucciones de `.codex/skills/senior-programmer/SKILL.md`.
- Para pruebas, revisiones o auditorías, aplicar las instrucciones de `.codex/skills/senior-tester/SKILL.md`.
- Estos skills son exclusivos de este repositorio; no asumir que sus reglas aplican fuera de él.
- No ejecutar scripts, migraciones, seeds ni operaciones de escritura contra bases de datos salvo que el usuario lo solicite explícitamente para un objetivo concreto.
- Las consultas a bases de datos deben ser de solo lectura. No ejecutar `INSERT`, `UPDATE`, `DELETE`, `TRUNCATE`, `DROP`, `ALTER`, `CREATE` ni equivalentes sin autorización explícita.
- No ejecutar operaciones de Git salvo que el usuario las solicite abiertamente. Esto incluye consultas de estado, historial, ramas, diff, commits, merges, push, pull y acciones de recuperación.
- Trabajar únicamente dentro de la aplicación solicitada.
- Preservar cambios existentes y no sobrescribir trabajo ajeno.
- Colocar cada comportamiento en la capa responsable y evitar duplicar lógica.
- No versionar `.env`, credenciales, tokens, certificados privados ni service accounts.
- Registrar en el contexto los cambios de arquitectura, migraciones, APIs y pendientes.
- Ejecutar la validación mínima suficiente para cada área modificada.

## Internacionalización y preferencias de usuario

- Ninguna aplicación puede incluir textos visibles de interfaz, mensajes de error, estados, etiquetas accesibles, títulos, placeholders, textos alternativos o contenido de catálogos directamente en el código.
- Todo texto visible debe vivir en archivos JSON de traducción por idioma y consumirse mediante el servicio de internacionalización de la aplicación.
- Como regla base, las aplicaciones deben contemplar español (es), inglés (en), portugués (pt), alemán (de), japonés (ja), chino (zh) e hindi (hi).
- El idioma inicial se debe detectar desde el dispositivo o navegador. Si no existe coincidencia soportada, se debe usar en como fallback.
- El perfil de usuario debe ofrecer cambio de idioma, tamaño de fuente y eliminación de cuenta, con estados de carga, confirmación, error y resultado.
- El tamaño de fuente debe aplicarse de forma global y conservarse al reiniciar la aplicación. El idioma elegido también debe persistirse y restaurarse.
- Los datos de dominio localizados deben almacenar claves de traducción, no frases hardcodeadas.
- Todos los modales, diálogos, hojas de detalle y overlays interactivos deben implementarse con `SwipeableDrawer` de Material UI, anclado abajo y abriéndose de abajo hacia arriba. No crear modales centrados con backdrop propio ni sustituirlos por otra clase visual.

## Validación de entrega

- Reportar los archivos modificados.
- Reportar las pruebas, builds y validaciones ejecutadas.
- Separar errores preexistentes de errores introducidos.
- Documentar pendientes manuales relacionados con cuentas, servidores, certificados o tiendas.

## Adiciones
- NO SE USA lucide-react, se usa <Icon/> de common lib
---
description: Reglas críticas de autenticación móvil con Firebase y Safari/iOS
alwaysApply: true
---

## ⚠️ Reglas de Autenticación Móvil (Firebase + iOS/Safari)

Si se está desarrollando para web móvil (PWA o usando ngrok) o Capacitor, aplicar ESTRICTAMENTE estas reglas para evitar el "efecto rebote" al Login:

1. **PROHIBIDO usar `signInWithRedirect` en iOS.** Safari borra las cookies de terceros (ITP) al cambiar de dominio (Google -> App), lo que hace que Firebase pierda la sesión al regresar y expulse al usuario al Login.
2. **Usar SIEMPRE `signInWithPopup`.** Es el único método seguro y confiable para Safari.
3. **NO ejecutar funciones síncronas pesadas (como `LoadingService.show()`, `setState` bloqueantes o `preventDefault`) antes de disparar `signInWithPopup`.** Safari detecta que la ventana emergente no se abrió en el milisegundo exacto del clic y la bloquea silenciosamente. La llamada a Firebase debe ser lo primero que ocurra en el `onClick`.
4. **AuthProvider limpio:** El `AuthProvider` solo debe escuchar `onAuthChange`. No necesita manejar `getRedirectResult` si usamos popups.

**Síntoma del error:** El popup de Google se abre, inicias sesión, se cierra, pero la app te regresa al Login sin mostrar errores.
