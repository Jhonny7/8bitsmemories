#!/usr/bin/env bash
set -Eeuo pipefail

APP_ROOT="${FLAPPY_PLOP_APP_ROOT:-/var/www/html/ar-sa.com.mx/8bitsmemories}"
BACKEND_DIR="$APP_ROOT/apps/flappyPlop/backend"
PM2_NAME="flappy-plop-backend"

log() {
  printf '[flappy-plop-deploy] %s\n' "$1"
}

fail() {
  printf '[flappy-plop-deploy] ERROR: %s\n' "$1" >&2
  exit 1
}

for command_name in npm node pm2 curl awk; do
  command -v "$command_name" >/dev/null 2>&1 || fail "$command_name no está instalado."
done

node -e 'process.exit(Number(process.versions.node.split(".")[0]) >= 22 ? 0 : 1)' \
  || fail "Flappy Plop requiere Node.js 22 o superior."
[[ -d "$BACKEND_DIR" ]] || fail "No existe el backend: $BACKEND_DIR"
[[ -s "$BACKEND_DIR/.env" ]] || fail "Falta $BACKEND_DIR/.env; configura los valores productivos requeridos."
[[ -f "$BACKEND_DIR/package.json" && -f "$BACKEND_DIR/package-lock.json" ]] \
  || fail "Falta package.json o package-lock.json del backend."

cd "$BACKEND_DIR"

read_env() {
  awk -F= -v name="$1" '$1 == name { sub(/^[^=]*=/, ""); print; exit }' .env
}

NODE_ENV_VALUE="$(read_env NODE_ENV)"
PORT_VALUE="$(read_env PORT)"
DATABASE_URL_VALUE="$(read_env DATABASE_URL)"
DATABASE_SSL_VALUE="$(read_env DATABASE_SSL)"
COMPANY_ID_VALUE="$(read_env FLAPPY_CORE_COMPANY_ID)"
USER_TYPE_ID_VALUE="$(read_env FLAPPY_CORE_USER_TYPE_ID)"
ALLOWED_ORIGINS_VALUE="$(read_env ALLOWED_ORIGINS)"

[[ "$NODE_ENV_VALUE" == "production" ]] || fail "NODE_ENV debe ser production."
[[ "$PORT_VALUE" =~ ^[0-9]{1,5}$ ]] && (( PORT_VALUE >= 1 && PORT_VALUE <= 65535 )) \
  || fail "PORT debe ser un entero entre 1 y 65535."
[[ -n "$DATABASE_URL_VALUE" ]] || fail "DATABASE_URL no está configurada en backend/.env."
case "$DATABASE_URL_VALUE" in
  *USER*|*PASSWORD*|*HOST*|*replace_me*|*REPLACE_ME*) fail "DATABASE_URL todavía contiene valores de ejemplo." ;;
esac
[[ "$DATABASE_SSL_VALUE" == "true" ]] || fail "DATABASE_SSL debe ser true para producción."
[[ "$COMPANY_ID_VALUE" =~ ^[1-9][0-9]*$ ]] || fail "FLAPPY_CORE_COMPANY_ID debe ser el ID numérico válido de core.users."
[[ "$USER_TYPE_ID_VALUE" =~ ^[1-9][0-9]*$ ]] || fail "FLAPPY_CORE_USER_TYPE_ID debe ser el ID numérico válido de core.users."
[[ -n "$ALLOWED_ORIGINS_VALUE" ]] || fail "ALLOWED_ORIGINS no puede estar vacío."
case ",$ALLOWED_ORIGINS_VALUE," in
  *,\*,*) fail "ALLOWED_ORIGINS no puede contener el comodín *." ;;
  *,https://ar-sa.com.mx,*) ;;
  *) fail "ALLOWED_ORIGINS debe incluir https://ar-sa.com.mx, que sirve el front público." ;;
esac

export NODE_ENV=production PORT="$PORT_VALUE"

log "Instalando dependencias desde package-lock.json..."
npm ci --include=dev --no-audit --no-fund

log "Validando y compilando el backend..."
npm run lint
npm run build
[[ -s "$BACKEND_DIR/dist/backend/src/main.js" ]] || fail "La compilación no generó dist/backend/src/main.js."

log "Retirando dependencias de desarrollo..."
npm prune --omit=dev --no-audit --no-fund

duplicate_names="$(pm2 jlist | node -e '
let raw = "";
process.stdin.on("data", chunk => raw += chunk);
process.stdin.on("end", () => {
  const [wanted, port, backend] = process.argv.slice(1);
  for (const app of JSON.parse(raw || "[]")) {
    const env = app.pm2_env || {};
    const sameBackend = env.pm_cwd === backend || env.pm_exec_path === backend + "/dist/backend/src/main.js";
    if (app.name !== wanted && (String(env.PORT || "") === port || sameBackend)) process.stdout.write(app.name + "\n");
  }
});
' "$PM2_NAME" "$PORT_VALUE" "$BACKEND_DIR")" || fail "No se pudo consultar PM2."
[[ -z "$duplicate_names" ]] || fail "Otro proceso PM2 usa este backend o el puerto $PORT_VALUE: $duplicate_names"

log "Iniciando o recargando PM2: $PM2_NAME"
pm2 startOrRestart ecosystem.config.cjs --only "$PM2_NAME" --update-env
pm2 save

log "Verificando GET http://127.0.0.1:$PORT_VALUE/api/health..."
for attempt in {1..30}; do
  status="$(curl --silent --output /dev/null --write-out '%{http_code}' \
    --connect-timeout 2 --max-time 5 \
    "http://127.0.0.1:$PORT_VALUE/api/health" || true)"
  if [[ "$status" == "200" ]]; then
    log "Health respondió HTTP 200. Despliegue terminado correctamente."
    exit 0
  fi
  sleep 1
done

pm2 status
pm2 logs "$PM2_NAME" --lines 50 --nostream || true
fail "El health del backend no respondió HTTP 200. Revisa PostgreSQL y los logs de PM2."
