# Backend NestJS y PostgreSQL

NestJS 11, TypeORM como conexión/consultas parametrizadas y PostgreSQL 17. Capas separadas de módulos, controladores, DTOs, autenticación, validación de dominio y servicios. Puerto de ejemplo 8114, prefijo `/api`; Swagger `/docs` únicamente fuera de producción. El arranque requiere PostgreSQL accesible, pero nunca crea tablas ni ejecuta migraciones. SQL de instalación: `sql/001-schema.sql`, `002-tables.sql`, `003-migrations.sql`, en ese orden. El siguiente cambio SQL debe usar 004. No se han ejecutado contra ninguna base.

## Contratos

| Método | Ruta | Entrada | Respuesta |
| --- | --- | --- | --- |
| GET | `/api/health` | Ninguna | `{data:{status:"ok"}}` |
| GET | `/api/auth/alias-availability` | Query `alias` | `{data:{valid,available}}` |
| POST | `/api/auth/register` | `{alias}` | HTTP 201, `{data:{player:{id,alias},token}}` |
| GET | `/api/auth/me` | Bearer | `{data:{player:{id,alias}}}` |
| DELETE | `/api/auth/account` | Bearer | `{data:{deleted:true}}` |
| GET | `/api/campaign/progress` | Bearer | `{data:{missions}}` |
| PUT | `/api/campaign/progress` | Bearer, `{missions}` | `{data:{missions}}` con el resultado combinado |

El alias acepta entre 3 y 20 caracteres ASCII, letras, números, `_`, `.` y `-`; se recortan espacios exteriores. Disponibilidad comprueba sin distinguir mayúsculas. El índice único sobre `LOWER(alias)` resuelve carreras; no basta la consulta preliminar.

La identidad es local al dispositivo: registrar un alias nuevo entrega un token aleatorio de 256 bits que debe conservarse localmente. El servidor almacena solamente SHA-256 del token. No existen contraseñas, acceso por alias existente ni recuperación de cuenta; perder el token requiere una identidad nueva. El token es una credencial Bearer y no tiene expiración automática. Requiere HTTPS en despliegue y almacenamiento seguro según plataforma. No registrar cabeceras Authorization, cuerpos de registro ni tokens en el proxy. Eliminar la cuenta borra físicamente identidad, hash y progreso juntos y permite reutilizar el alias. El cliente debe borrar su progreso local y evitar resincronizar la identidad eliminada.

`missions` es un objeto con claves canónicas `"1"` a `"116"`. Las claves históricas 1–100 se conservan; el cliente agrupa ese progreso por mundo y guarda los resultados de la campaña actual bajo 101–116 para evitar colisiones. Cada misión contiene cero a tres claves `adventure`, `classic`, `expert`. Cada resultado tiene exactamente `stars` (entero 0–3), `bestRemainingMs` (entero 0–3600000), `fossils` (hasta tres IDs canónicos `f1`, `f2`, `f3`) y `core` (booleano). No se permiten campos desconocidos. Los IDs de fósiles son locales a la misión. Los duplicados se normalizan. La validación rechaza arrays donde se requieren objetos, claves heredadas peligrosas, misiones fuera de campaña, campos faltantes y tipos incorrectos.

El PUT combina máximos de estrellas y tiempo restante, unión ordenada de fósiles y OR del núcleo. Dentro de una transacción bloquea la fila del jugador con `FOR UPDATE`, lee el último resultado y actualiza esa misma fila. Las peticiones paralelas conservan logros; los reintentos y el orden de llegada son idempotentes. GET no modifica la base. La comprobación bajo bloqueo impide recrear una identidad eliminada después de autenticar la petición. Los resultados vienen del cliente, no son puntuaciones verificadas para competición; no se implementa ranking.

Los errores devuelven `{error:{code}}` sin datos internos ni textos para mostrar directamente. Códigos: `ALIAS_INVALID`, `ALIAS_ALREADY_EXISTS`, `TOKEN_INVALID`, `PROGRESS_INVALID`, `VALIDATION_FAILED`, `PAYLOAD_TOO_LARGE`, `NOT_FOUND`, `FORBIDDEN`, `INTERNAL_ERROR`. Los clientes traducen estos códigos en sus JSON. Un DTO inválido puede generar `VALIDATION_FAILED` antes de llegar a validación de servicio. Límite de cuerpo JSON: 128 KB. No existe endpoint de catálogo: el catálogo JSON de 16 misiones se distribuye con el frontend, evitando dos fuentes de datos.

Las respuestas incluyen `Cache-Control: no-store` para impedir cachear tokens y progreso privado.

## Persistencia

Esquema `dino_rewind`, tabla `players`: UUID generado por Node, alias público, hash único de token, progreso JSONB y timestamps UTC. Una sola fila por identidad mantiene eliminación y sincronización atómicas. Los índices son únicos para alias normalizado y hash. Las restricciones SQL cubren formato de alias/hash y objeto JSON; la forma completa del progreso se valida en la capa de dominio. Todas las consultas usan parámetros. `synchronize` y `migrationsRun` están desactivados. No hay seeds ni scripts automáticos que escriban en una base.

## Entorno y comandos

Copiar `backend/.env.example` a una configuración local excluida de control de versiones. `DATABASE_URL` es obligatorio; el ejemplo usa marcadores, no credenciales. `DATABASE_SSL=true` activa TLS con validación del certificado. `PORT` por defecto 8114. `ALLOWED_ORIGINS` contiene orígenes exactos separados por comas; por ejemplo localhost web, `http://localhost` para Android y `capacitor://localhost` para iOS. Sin lista no se habilita CORS; `*` impide arrancar. `NODE_ENV=production` deshabilita Swagger. Configurar el dominio real web en producción.

Desde `backend/`: `npm install`, `npm run lint`, `npm test`, `npm run build`; `npm run dev` para desarrollo o `npm run start:prod` después de compilar. Usar Node 22 o superior. El script `lint` comprueba tipos estrictos sin emitir archivos. Los tests son unitarios, sin conexiones ni operaciones reales de base; comprueban validación, convergencia de merge, orden de bloqueo/transacción con dobles de prueba, errores de identidad, hashes de token y configuración CORS.

`docker-compose.yml` en la raíz de la app define PostgreSQL local ligado a 127.0.0.1 con volumen persistente y requiere `POSTGRES_PASSWORD` externo. No monta SQL ni ejecuta migraciones automáticamente. No se ha levantado ese contenedor. Antes de ejecutar cualquier inicialización, crear tablas o aplicar SQL, obtener autorización para el objetivo y la base concretos. Los comandos de arranque de backend requieren que la base esté preparada.

## Despliegue y pendientes manuales

Preparar una base y un usuario de aplicación con permisos mínimos, autorizar y aplicar los tres SQL en orden, configurar conexión/TLS, allowlist CORS y HTTPS; compilar y ejecutar `start:prod` detrás del proxy. Añadir límites de peticiones de registro y verificación de alias en el proxy y limitar tamaño de cabeceras/cuerpo. El health indica que el proceso arrancó; el arranque inicial espera conexión a PostgreSQL, pero el endpoint no comprueba disponibilidad posterior de la base. Respaldos y retención quedan a cargo del operador. Las pruebas reales de concurrencia contra PostgreSQL, conectividad, persistencia entre reinicios y despliegue requieren un destino autorizado y no se han ejecutado.

## Evidencia de validación local

Node 22.15.0. Compilación Nest y comprobación de tipos estrictos ejecutadas correctamente. `npm test`: 49 pruebas, cinco suites, todas correctas. Para estas validaciones se reutilizaron temporalmente, mediante un enlace local retirado al terminar, dependencias ya instaladas del backend de referencia MrOhLimpia; no se modificó esa aplicación. El entorno RTK dejó `npm run lint` sin salida; `rtk bypass npm run lint` ejecutó el script y terminó correctamente. No se conectó ninguna base, ni se levantó Docker ni servidor HTTP real. No se generó lockfile porque no se instalaron dependencias nuevas.
