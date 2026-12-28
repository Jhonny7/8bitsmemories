# Backend

El MVP de Cheesy Mouse funciona enteramente en el dispositivo. No necesita proceso backend, API, cuentas ni base de datos. El catálogo y los niveles se distribuyen como JSON estáticos en `../front/public/levels/`.

Los contratos y la persistencia están documentados en `../context/002-backend.md`. El motor compartido no depende del navegador y puede reutilizarse si una versión futura necesita validar contenido en un servidor. No se incluyen endpoints simulados ni una infraestructura innecesaria para jugar sin conexión.
