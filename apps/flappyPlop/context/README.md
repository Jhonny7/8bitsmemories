# Flappy Plop: World Tour

Juego original Phaser de vuelo lateral con partidas competitivas de 60 segundos y práctica sin ranking. Referencias de arquitectura: DinoRewind, MrOhLimpia y HammerRush. No modificar esas aplicaciones.

Estructura: `front/` React/Phaser/Capacitor con MVP; `backend/` NestJS/Socket.IO/PostgreSQL; `shared/` simulación autoritativa y catálogo compartidos; `context/sql/` instalación manual numerada. Para instalaciones existentes, `context/sql/004-match-duration.sql` actualiza la duración admitida a 60 segundos. Nunca ejecutar SQL ni modificar una base durante el desarrollo sin autorización concreta. No ejecutar Git.

Aplicar los skills senior-programmer y senior-tester del repositorio. Textos visibles exclusivamente en JSON es/en/pt/de/ja/zh/hi, fallback en. Overlays interactivos con SwipeableDrawer inferior de MUI. Icon de common-lib. Mantener SCSS expandido.

Documentos: 001-architecture.md, 002-backend.md, 003-frontend.md, 004-progress.md, 005-assets.md, 006-android.md y 007-rewarded-ads.md. El informe de progreso registra comprobaciones ejecutadas y límites de infraestructura.

Estado al 24 de diciembre: juego local y servidor autoritativo implementados, con escenario fijo, joystick horizontal, aleteo, botón Comer, señoras regionales en bancas que lanzan semillas al suelo cada tres segundos y deposición vertical desde la cola. Diez aves, diez escenarios y once transeúntes. Duelo completo de dos clientes y ciclo de reconexión verificados en servidor aislado, sin conexión a PostgreSQL real. Android compila y genera APK de depuración; producción requiere configurar base compartida, IDs core, HTTPS, anuncios propios y firma de distribución.
