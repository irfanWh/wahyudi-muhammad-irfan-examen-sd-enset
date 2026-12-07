#!/usr/bin/env python3
"""Read-only smoke checks for the containerized banking POC."""
import json
import os
import time
import urllib.error
import urllib.request

BASE = os.getenv("SMOKE_BASE_URL", "http://127.0.0.1:5173")

def get(path):
    with urllib.request.urlopen(BASE + path, timeout=12) as response:
        data = response.read().decode()
        return response.status, data

def poll(path, check, label):
    deadline = time.monotonic() + 150
    last = "No response"
    while time.monotonic() < deadline:
        try:
            status, body = get(path)
            last = f"HTTP {status}: {body[:100]}"
            if status == 200 and check(body):
                print(f"PASS: {label}", flush=True)
                return
        except (urllib.error.URLError, TimeoutError) as err:
            last = str(err)
        time.sleep(2)
    raise RuntimeError(f"FAILED {label}: {last}")

def main():
    poll("/", lambda html: "Nova Bank" in html, "NGINX serves React")
    poll("/queries/beneficiaries", lambda x: isinstance(json.loads(x), list),
         "Gateway routes beneficiary queries")
    poll("/queries/transfers", lambda x: isinstance(json.loads(x), list),
         "Gateway routes transfer queries")
    expected = {"list_beneficiaries", "get_beneficiary_by_id",
                "list_transfers", "get_transfer_by_id", "list_transfers_by_status"}
    poll("/api/chat/tools", lambda x: set(json.loads(x)) == expected,
         "Chatbot discovers exactly five read-only MCP tools")
    print("COMPOSE_SMOKE_SUCCESS", flush=True)

if __name__ == "__main__":
    main()
