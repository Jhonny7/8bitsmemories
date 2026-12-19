# Backend

## Stack y carpetas

NestJS 11 con TypeScript estricto. `src/main.ts` configura prefijo, CORS, `ValidationPipe`, apagado ordenado y Swagger. `src/app.module.ts` carga configuración y dominios. `src/health/` contiene módulo, controlador y servicio del endpoint base. Los scripts operativos van en `backend/scripts/`.

No se incluye TypeORM, driver SQL ni proveedor de datos: la historia aún no define modelo ni base de datos.

## Contrato disponible

`GET /api/health`

Respuesta `200`:

```json
{
  "status": "ok",
  "service": "doctor-tiempo-api"
}
```

Swagger está en `/docs`. No hay autenticación ni endpoints de dominio.

## Configuración y comandos

Copiar `.env.example` a `.env`. `PORT` tiene valor predeterminado 8120. `ALLOWED_ORIGINS` acepta orígenes separados por comas; la plantilla incluye Vite local y los orígenes locales de Capacitor. Si la lista está vacía, el backend bloquea solicitudes cross-origin. En producción, declarar solo los orígenes usados por el despliegue.

```sh
npm install
npm run dev
npm run build
```

## Próximos pasos

Definir historias/entidades antes de seleccionar almacenamiento. Al agregar dominios, usar módulo/controlador/servicio y DTOs validados; documentar contratos y migraciones en `context/`.
