#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

if [[ -z "${JAVA_HOME:-}" && "$(uname -s)" == "Darwin" ]]; then
  export JAVA_HOME="$(/usr/libexec/java_home -v 21)"
fi

mvn -B -ntp -DskipTests package
mkdir -p docker/.runtime-dist

for module in beneficiary-service transfer-service chat-bot-service discovery-service gateway-service config-service; do
  cp "$module/target/$module-0.0.1-SNAPSHOT.jar" "docker/.runtime-dist/$module.jar"
done

docker compose -f compose.yaml -f compose.local.yaml config --quiet
docker compose -f compose.yaml -f compose.local.yaml build
