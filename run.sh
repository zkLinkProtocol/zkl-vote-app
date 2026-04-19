#!/usr/bin/env bash
# Bare-metal runner (no Docker). Builds the frontend once and serves it as
# static files. Use this when you can't / don't want to run Docker on the host.
#
# Usage:
#   PORT=3000 ./run.sh
# Env vars (see .env.example):
#   PORT                              default 3000
#   VITE_WALLETCONNECT_PROJECT_ID     optional
#   VITE_LAUNCH_AT                    optional, ISO-8601 UTC
set -euo pipefail

cd "$(dirname "$0")/frontend"

if [ -f ../.env ]; then
  set -a; . ../.env; set +a
fi

if [ ! -d node_modules ]; then
  echo "→ Installing frontend dependencies…"
  pnpm install --frozen-lockfile
fi

echo "→ Building production bundle…"
pnpm build

PORT="${PORT:-3000}"
echo "→ Serving dist/ on 0.0.0.0:${PORT}"
exec pnpm exec vite preview --host 0.0.0.0 --port "${PORT}" --strictPort
