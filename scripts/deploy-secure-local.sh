#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
bash scripts/setup-security-local.sh

# Maven builds on the Mac, avoiding the documented Docker Desktop Maven Central timeout.
export JAVA_HOME="${JAVA_HOME:-$(/usr/libexec/java_home -v 21)}"
mvn -B -ntp -DskipTests package
mkdir -p docker/.runtime-dist
for module in beneficiary-service transfer-service chat-bot-service discovery-service gateway-service config-service; do
  cp "$module/target/$module-0.0.1-SNAPSHOT.jar" "docker/.runtime-dist/$module.jar"
done

files=(--env-file .env.security.local -f compose.yaml -f compose.secure.yaml -f compose.local.yaml)
docker compose "${files[@]}" config --quiet
docker compose "${files[@]}" build
docker compose "${files[@]}" up -d --no-build --wait --wait-timeout 600

echo "Nova Banking (Keycloak required): http://127.0.0.1:5180/"
echo "Keycloak admin console: http://127.0.0.1:8090/admin/"
python3 scripts/smoke_security.py
