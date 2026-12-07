#!/usr/bin/env python3
"""Provision private, random-password demo users in the local Keycloak realm.

Never prints account passwords or access tokens. For local exam demonstration only.
"""
import json
import os
import secrets
import stat
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CONFIG = ROOT / ".env.security.local"
OUTPUT = ROOT / ".env.security-demo.local"

def load(path):
    return dict(line.split("=", 1) for line in path.read_text().splitlines()
                if "=" in line and not line.startswith("#"))

def call(url, method="GET", payload=None, token=None, form=False):
    headers = {}
    if token:
        headers["Authorization"] = "Bearer " + token
    if payload is not None:
        if form:
            data = urllib.parse.urlencode(payload).encode()
            headers["Content-Type"] = "application/x-www-form-urlencoded"
        else:
            data = json.dumps(payload).encode()
            headers["Content-Type"] = "application/json"
    else:
        data = None
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    with urllib.request.urlopen(req, timeout=18) as resp:
        raw = resp.read()
        return json.loads(raw) if raw else None

def main():
    existing = load(OUTPUT) if OUTPUT.exists() else None
    cfg = load(CONFIG)
    base = "http://127.0.0.1:" + cfg.get("KEYCLOAK_PORT", "8090")
    token_url = base + "/realms/master/protocol/openid-connect/token"

    last_error = None
    for _ in range(45):
        try:
            token = call(token_url, "POST", {
                "client_id": "admin-cli",
                "grant_type": "password",
                "username": "admin",
                "password": cfg["KEYCLOAK_ADMIN_PASSWORD"],
            }, form=True)["access_token"]
            break
        except (urllib.error.URLError, KeyError) as exc:
            last_error = exc
            time.sleep(2)
    else:
        raise RuntimeError("Keycloak bootstrap admin unavailable; see container logs") from last_error

    admin = base + "/admin/realms/enset-banking"
    users = []
    for role in ("VIEWER", "OPERATOR"):
        username = existing[role + "_USERNAME"] if existing else "exam-" + role.lower() + "-" + secrets.token_hex(3)
        password = existing[role + "_PASSWORD"] if existing else secrets.token_urlsafe(22)
        profile = {
            "username": username, "firstName": "Demo", "lastName": role.title(),
            "email": username + "@example.test",
            "enabled": True, "emailVerified": True, "requiredActions": [],
        }
        if not existing:
            profile["credentials"] = [{"type": "password", "value": password, "temporary": False}]
            call(admin + "/users", "POST", profile, token=token)
        record = call(admin + "/users?" + urllib.parse.urlencode({"username": username, "exact": "true"}),
                      token=token)[0]
        if existing:
            call(admin + "/users/" + record["id"], "PUT", profile, token=token)
        realm_role = call(admin + "/roles/" + role, token=token)
        call(admin + "/users/" + record["id"] + "/role-mappings/realm",
             "POST", [realm_role], token=token)
        users.append((role, username, password))

    if existing:
        print("Existing demo profiles updated; passwords unchanged.")
        return

    lines = []
    for role, username, password in users:
        lines.append(f"{role}_USERNAME={username}")
        lines.append(f"{role}_PASSWORD={password}")
    flags = os.O_WRONLY | os.O_CREAT | os.O_EXCL
    fd = os.open(str(OUTPUT), flags, stat.S_IRUSR | stat.S_IWUSR)
    with os.fdopen(fd, "w") as stream:
        stream.write("\n".join(lines) + "\n")
    print("Two demo users created with roles VIEWER and OPERATOR.")
    print("Random passwords saved privately in .env.security-demo.local (mode 600).")

if __name__ == "__main__":
    main()
