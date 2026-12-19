# Frontend

## Stack y capas

React 19, TypeScript, Vite, Material UI e i18next. `views/` renderiza la página y el drawer de preferencias; `presenters/` consulta el estado de salud; `services/` valida respuesta HTTP y persiste preferencias; `models/` declara los tipos; `context/` comparte preferencias.

## Textos y preferencias

Los textos visibles se encuentran en `front/src/i18n/{es,en,pt,de,ja,zh,hi}.json`. El idioma del navegador se detecta entre los idiomas soportados y se usa inglés como fallback. El drawer inferior permite cambiar idioma y tamaño de fuente; ambos se conservan en `localStorage`. La eliminación de cuenta muestra confirmación, estado en curso y el error de función pendiente porque no hay sistema de cuentas. Todas las hojas interactivas usan `SwipeableDrawer` anclado abajo.

## Capacitor

`front/capacitor.config.ts` define el identificador `mx.com.ochobitsmemories.doctor.tiempo`, ajuste del teclado para redimensionar el body y splash screen con auto ocultado, sin spinner, en fondo claro. Android/iOS aún no se generaron; usar `npm run cap:add:android` o `npm run cap:add:ios` tras instalar las dependencias, y luego sincronizar con `npx cap sync`.

## API y publicidad

`services/api.ts` llama `VITE_API_URL/health` y comprueba la respuesta. El valor inicial apunta al backend local. `components/AdSlot.tsx` reserva una zona adaptable que no carga anuncios. Elegir red, consentimiento, identificadores de prueba/producción y reglas de privacidad antes de conectar un SDK.

## Comandos

```sh
npm install
npm run dev
npm run build
npx cap sync
```
