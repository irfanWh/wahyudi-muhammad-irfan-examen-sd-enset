#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
file=".env.security.local"
if [[ -e "$file" ]]; then
  echo "$file already exists; preserving existing credentials."
  exit 0
fi

umask 077
admin_pass="$(openssl rand -hex 24)"
internal_key="$(openssl rand -hex 32)"
printf 'KEYCLOAK_ADMIN_PASSWORD=%s\nMCP_SERVICE_KEY=%s\nKEYCLOAK_PORT=8090\nFRONTEND_PORT=5180\n' \
  "$admin_pass" "$internal_key" > "$file"
chmod 600 "$file"
echo "Private configuration generated in $file (Git-ignored; permissions 600)."
echo "Use Keycloak admin console at http://127.0.0.1:8090/admin/ to create demo users."
echo "Admin username: admin. Password is stored ONLY in $file; do not commit it."
