# Flappy Plop: World Tour

Arcade de vuelo y puntería con personajes cómicos, Phaser, React, NestJS, Socket.IO, PostgreSQL y Capacitor Android.

El punto de entrada técnico es [context/README.md](context/README.md). La app conserva `backend/`, `front/` y `context/` como DinoRewind; las aplicaciones de referencia no se modifican.

Desde `front/`: `npm install`, `npm run dev`, `npm test`, `npm run build`, `npm run android:nopen`. Para abrir Android Studio: `npm run android`. El proyecto Android está en `front/android/`.

Desde `backend/`: `npm install`, `npm run lint`, `npm test`, `npm run build`, `npm run dev`. Para producción, completa `backend/.env` y ejecuta `bash scripts/deploy-vps.sh` desde ese mismo directorio en el VPS; consulta `context/002-backend.md`. Los SQL de `context/sql/` se revisan y aplican manualmente a una base autorizada; el deploy no ejecuta migraciones.

Los resultados comprobados, limitaciones y pendientes de producción se documentan en `context/004-progress.md`. No interpretar la disponibilidad de un adaptador, un recurso generado o un proyecto nativo como una prueba de despliegue o de funcionamiento en dispositivo.
