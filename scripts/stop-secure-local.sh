#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
if [[ ! -f .env.security.local ]]; then
  echo "Local security configuration absent; nothing to stop."
  exit 0
fi
docker compose --env-file .env.security.local -f compose.yaml -f compose.secure.yaml down --remove-orphans
echo "Containers stopped; data volumes and private secrets preserved."
