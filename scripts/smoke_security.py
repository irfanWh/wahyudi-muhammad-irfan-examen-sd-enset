#!/usr/bin/env python3
"""Fail-closed anonymous access checks; never reads, logs or stores credentials."""
import json
import os
import urllib.error
import urllib.request

base = os.environ.get("SECURE_BASE_URL", "http://127.0.0.1:5180")
def request(path, method="GET", body=None, headers=None):
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(base + path, data=data, method=method,
                                 headers={"Content-Type": "application/json", **(headers or {})})
    try:
        with urllib.request.urlopen(req, timeout=12) as response:
            return response.status
    except urllib.error.HTTPError as error:
        return error.code

cases = [
    ("GET", "/queries/beneficiaries", None, 401),
    ("GET", "/queries/transfers", None, 401),
    ("GET", "/api/chat/tools", None, 401),
    ("POST", "/commands/beneficiaries",
     {"firstName": "Blocked", "lastName": "Anonymous", "rib": "123456789012345678901234", "personType": "PHYSICAL"}, 401),
    ("POST", "/api/chat", {"message": "List beneficiaries"}, 401),
]
for method, path, body, expected in cases:
    actual = request(path, method, body)
    assert actual == expected, f"{method} {path}: expected {expected}; received {actual}"
    print(f"PASS anonymous {method} {path} → {actual}", flush=True)
print("SECURITY_ANONYMOUS_SMOKE_SUCCESS", flush=True)
