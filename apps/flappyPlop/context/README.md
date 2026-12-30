# Flappy Plop: World Tour

Juego original Phaser de vuelo lateral con partidas competitivas de 60 segundos y práctica sin ranking. Referencias de arquitectura: DinoRewind, MrOhLimpia y HammerRush. No modificar esas aplicaciones.

Estructura: `front/` React/Phaser/Capacitor con MVP; `backend/` NestJS/Socket.IO/PostgreSQL; `shared/` simulación autoritativa y catálogo compartidos; `context/sql/` instalación manual numerada. Para instalaciones existentes, `context/sql/004-match-duration.sql` actualiza la duración admitida a 60 segundos. Nunca ejecutar SQL ni modificar una base durante el desarrollo sin autorización concreta. No ejecutar Git.

Aplicar los skills senior-programmer y senior-tester del repositorio. Textos visibles exclusivamente en JSON es/en/pt/de/ja/zh/hi, fallback en. Overlays interactivos con SwipeableDrawer inferior de MUI. Icon de common-lib. Mantener SCSS expandido.

Documentos: 001-architecture.md, 002-backend.md, 003-frontend.md, 004-progress.md, 005-assets.md, 006-android.md y 007-rewarded-ads.md. El informe de progreso registra comprobaciones ejecutadas y límites de infraestructura.

La página pública, el aviso de privacidad, las instrucciones de eliminación y la instalación PWA están descritos en `003-frontend.md`. Los IDs, UMP, formato/emplazamiento del banner y comandos de build AdMob están en `007-rewarded-ads.md`. La configuración Nginx del VPS es el `config.txt` de la raíz del repositorio; `context/config.txt` mantiene los mismos bloques de Flappy Plop como referencia; publicar `front/dist/` bajo `/var/www/html/ar-sa.com.mx/8bitsmemories/apps/flappyPlop/front/dist/` y conservar `front/artifacts/browser/` en la ruta indicada para las capturas. El build de producción se versiona para que el VPS lo reciba mediante `git pull`; `.gitignore` sigue excluyendo `node_modules/` y `.env`. El backend se despliega por separado con `backend/scripts/deploy-vps.sh`; antes, completar las credenciales e IDs requeridos en `backend/.env` del VPS.

Estado al 24 de diciembre: juego local y servidor autoritativo implementados, con escenario fijo, joystick horizontal, aleteo, botón Comer, señoras regionales en bancas que lanzan semillas al suelo cada tres segundos y deposición vertical desde la cola. Diez aves, diez escenarios y once transeúntes. Duelo completo de dos clientes y ciclo de reconexión verificados en servidor aislado, sin conexión a PostgreSQL real. Android compila y genera APK de depuración; producción requiere configurar base compartida, IDs core, HTTPS, anuncios propios y firma de distribución.
