#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."

export NODE_ENV=test
export PORT=3100
export WEB_ORIGIN=http://127.0.0.1:5174

export POSTGRES_HOST=127.0.0.1
export POSTGRES_PORT=55432
export POSTGRES_USER=rideops_e2e
export POSTGRES_DB=rideops_e2e

POSTGRES_PASSWORD="$(node -e \
  "process.stdout.write(require('node:crypto').randomBytes(32).toString('hex'))")"
export POSTGRES_PASSWORD

DEMO_PASSWORD="$(node -e \
  "process.stdout.write('Aa1!' + require('node:crypto').randomBytes(5).toString('hex'))")"
export DEMO_PASSWORD

export RIDEOPS_E2E=1

if [[ "${GITHUB_ACTIONS:-}" == "true" ]]; then
  printf '::add-mask::%s\n' "$POSTGRES_PASSWORD"
  printf '::add-mask::%s\n' "$DEMO_PASSWORD"
fi

project_name="rideops-e2e-$(node -e \
  "process.stdout.write(require('node:crypto').randomUUID())")"

compose=(
  docker compose
  --env-file /dev/null
  --project-name "$project_name"
  --file compose.e2e.yaml
)

cleanup() {
  local result=$?

  trap - EXIT INT TERM

  if ! "${compose[@]}" down --volumes --remove-orphans; then
    printf 'Failed to clean up test project: %s\n' "$project_name" >&2
    if [[ "$result" -eq 0 ]]; then
      result=1
    fi
  fi

  exit "$result"
}

trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

"${compose[@]}" up -d --wait

npm run build --workspace=@rideops/shared
npm run build --workspace=apps/api

npm exec --workspace=apps/api -- \
  prisma migrate deploy --config prisma.config.ts

npm run db:seed --workspace=apps/api

npm run test:integration --workspace=apps/api

npm run test:browser --workspace=apps/web