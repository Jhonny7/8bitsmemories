# Doctor Tiempo

Aplicación móvil/web para construir una experiencia de salud por etapas. Esta entrega crea el esqueleto técnico y la documentación; no define todavía historias clínicas, usuarios, modelo de salud ni almacenamiento.

## Mapa rápido

- `front/`: React, TypeScript, Vite, Material UI e integración Capacitor.
- `backend/`: NestJS, validación global, CORS explícito y Swagger.
- `context/`: contratos, decisiones y pendientes.
- `front/src/context/`: estado compartido del frontend (preferencias locales).
- `.codex/skills/` y `.opencode/skills/`: acceso al mismo conjunto de skills del repositorio.

## Inicio local

Backend:

```sh
cd backend
cp .env.example .env
npm install
npm run dev
```

Frontend, en otra terminal:

```sh
cd front
cp .env.example .env
npm install
npm run dev
```

La API escucha en `http://localhost:8120`, con el endpoint `GET /api/health` y Swagger en `/docs`. Vite sirve el frontend en `http://localhost:5173`.

## Build y Capacitor

Desde `front/`:

```sh
npm run build
npm run cap:add:android
npm run cap:add:ios
npx cap sync
```

Los comandos `cap:add:*` se ejecutan una vez para generar los proyectos nativos. Después se puede usar `npm run android:nopen` o `npm run ios:nopen` para compilar la web y sincronizar una plataforma. Android Studio y Xcode se necesitan para compilar y firmar sus aplicaciones.

## Base de datos

No existe conexión a base de datos, ORM, esquema, migración ni seed. `context/sql/` queda vacío hasta que se definan historias y entidades. No se deben inventar tablas o ejecutar SQL por adelantado.

## Configuración

- Backend: `PORT`, `ALLOWED_ORIGINS`; plantilla en `backend/.env.example`.
- Frontend: `VITE_API_URL`; plantilla en `front/.env.example`.
- Capacitor: `appId`/`appName` en `front/capacitor.config.ts`; teclado y splash screen configurados.
- Publicidad: `front/src/components/AdSlot.tsx` reserva un espacio. El SDK, proveedor, identificadores, consentimiento y política de privacidad quedan por definir.

## Documentos

- [001-architecture.md](001-architecture.md): capas e invariantes.
- [002-backend.md](002-backend.md): módulos, endpoint y entorno.
- [003-frontend.md](003-frontend.md): UI, preferencias, i18n, Capacitor y publicidad.
- [004-progress.md](004-progress.md): estado y pasos siguientes.
