set -eu
cd "$(dirname "$0")/.."
npm ci --no-audit --no-fund
npm run lint
npm run build
NODE_ENV=production pm2 startOrRestart ecosystem.config.cjs --update-env
