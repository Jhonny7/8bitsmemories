# Estado y próximos pasos

## Estado inicial

- Estructura `backend/`, `front/` y `context/` creada en el patrón del repositorio.
- NestJS responde un contrato de salud y expone Swagger.
- Frontend consulta la API, incluye contexto de preferencias, traducciones para siete idiomas y un espacio reservado para anuncios.
- Capacitor tiene `appId` solicitado y plugins de teclado/splash screen configurados.
- No hay base de datos, entidades de salud, autenticación, cuentas, proveedor de publicidad ni proyectos nativos generados.

## Pendientes cuando exista historia

1. Definir los flujos de producto y los datos que realmente necesita cada uno.
2. Decidir almacenamiento, esquema y migraciones; registrar SQL enumerado solo entonces.
3. Definir cuenta/autenticación antes de conectar eliminación de cuenta.
4. Elegir proveedor publicitario y definir consentimiento y privacidad antes de cargar SDK.
5. Generar proyectos Android/iOS en el entorno apropiado y configurar iconos, firma, certificados y tiendas.

## Validación de esta base

Los 15 archivos JSON se parsearon correctamente y los enlaces de skills se resolvieron desde `.codex` y `.opencode`. Se intentaron los builds web y NestJS, pero faltan dependencias (`tsc` y `nest` no están instalados). `npm install` quedó sin salida y se canceló; repetir instalación/build en el entorno destino. No se ejecutaron pruebas, scripts, migraciones ni operaciones de base de datos. Tampoco se sincronizaron plataformas nativas porque Android/iOS aún deben generarse con Capacitor.
