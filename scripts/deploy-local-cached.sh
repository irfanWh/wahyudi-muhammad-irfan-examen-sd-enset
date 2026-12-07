#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

bash scripts/build-local-images.sh
docker compose -f compose.yaml up -d --no-build --wait --wait-timeout 600
address="http://$(docker compose -f compose.yaml port frontend 8080)"
SMOKE_BASE_URL="$address" python3 scripts/smoke_compose.py
echo "Application ready at $address"
