# Instrucciones para doctorTiempo

Antes de cambiar código, lee [context/README.md](context/README.md) y el documento específico del área. La guía del repositorio está en `../../AGENTS.md`; sus convenciones aplican aquí.

## Mapa de la aplicación

- `front/src/views/`: vistas y composición visual.
- `front/src/presenters/`: coordinación de estado y efectos.
- `front/src/services/`: acceso a API y persistencia local.
- `front/src/models/`: tipos y contratos de dominio.
- `front/src/context/`: estado compartido de React.
- `front/src/i18n/`: traducciones visibles para es, en, pt, de, ja, zh y hi.
- `backend/src/<dominio>/`: módulos NestJS; separar módulo, controlador, servicio y DTO cuando se agreguen contratos.
- `context/`: decisiones, contratos, variables y estado del proyecto.
- `context/sql/`: SQL numerado cuando se diseñe la base de datos. Actualmente no hay esquema.

## Decisiones actuales

- No hay base de datos, persistencia de dominio, autenticación ni cuentas remotas todavía.
- Capacitor usa el identificador `mx.com.ochobitsmemories.doctor.tiempo`.
- La selección de un proveedor de publicidad queda pendiente; el frontend solo contiene un espacio reservado.
- `.codex/skills` y `.opencode/skills` comparten los skills del repositorio. El mismo archivo `AGENTS.md` describe el mapa para ambos asistentes.
