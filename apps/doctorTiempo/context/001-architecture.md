# Arquitectura

## Propósito y alcance

Doctor Tiempo es una aplicación móvil/web para una futura experiencia de salud. El esqueleto no presupone el tipo de servicio médico, sus datos ni flujos clínicos; esas decisiones esperan la historia del producto.

## Componentes

- `front/` sirve la interfaz React con Vite y puede empaquetarse con Capacitor.
- `front/src/views/` muestra estado; `presenters/` coordina efectos; `services/` contiene acceso a API/persistencia; `models/` declara tipos y contratos; `context/` comparte preferencias.
- `backend/` implementa NestJS. Los módulos delimitan dominios futuros y separan controladores de servicios.
- `context/` es documentación operativa para personas y agentes.

## Invariantes actuales

- La base de datos y cualquier almacenamiento de dominio están ausentes por diseño.
- La API no acepta orígenes CORS salvo los declarados en `ALLOWED_ORIGINS`.
- Los valores de configuración local no contienen secretos en los archivos de ejemplo.
- Los textos visibles viven en catálogos JSON es/en/pt/de/ja/zh/hi. El idioma del dispositivo se detecta al inicio y el fallback es inglés.
- El idioma y tamaño de texto elegidos se guardan localmente y se restauran al abrir la app.
- El espacio de publicidad no conecta SDK, rastreadores ni redes hasta elegir proveedor y definir consentimiento.
- El identificador Capacitor es `mx.com.ochobitsmemories.doctor.tiempo`.

## API y datos

El único contrato disponible es `GET /api/health`, que devuelve el estado del proceso. No representa disponibilidad de dependencias ni acceso a datos. No hay entidades o relaciones de base de datos.

## Variables de entorno

Backend: `PORT` (8120 por defecto), `ALLOWED_ORIGINS` (lista separada por comas; en desarrollo local se incluyen los hosts de Vite).

Frontend: `VITE_API_URL` (por defecto `http://localhost:8120/api`). No colocar secretos en variables `VITE_*`, ya que se exponen al cliente.
