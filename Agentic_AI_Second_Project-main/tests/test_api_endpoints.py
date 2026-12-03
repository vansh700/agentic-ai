#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
API Endpoints Automated Test Suite
Verifies all FastAPI routes for Veridian IT Support Agent:
- GET /
- GET /api/health
- GET /api/knowledge-base
- GET /api/knowledge-base/{id}
- GET /api/requests
- GET /api/requests/{id}
- GET /api/tickets
- GET /api/tickets/{id}
- POST /api/tickets
- GET /api/audit
- POST /api/chat (validation & error handling)
"""

import sys
from pathlib import Path

# Add backend directory to sys.path
sys.path.insert(0, str(Path(__file__).parent.parent / "backend"))

from fastapi.testclient import TestClient
from app.main import app
from app.data_store import store

passed = 0
failed = 0

def ok(msg):
    global passed
    passed += 1
    print(f"  [PASS] {msg}")

def fail(msg):
    global failed
    failed += 1
    print(f"  [FAIL] {msg}")

def section(title):
    print(f"\n{'=' * 60}\n  {title}\n{'=' * 60}")

def run_api_tests():
    section("Veridian IT Support Agent — API Test Suite")
    
    with TestClient(app) as client:
        # 1. Root & Health
        r = client.get("/")
        if r.status_code == 200 and "Veridian" in r.json().get("app", ""):
            ok("GET / — Root metadata returned correctly")
        else:
            fail(f"GET / failed: {r.status_code} {r.text}")

        r = client.get("/api/health")
        if r.status_code == 200 and r.json().get("status") == "ok":
            data = r.json()
            ok(f"GET /api/health — System healthy (KB: {data['data_loaded']['knowledge_base']}, Requests: {data['data_loaded']['employee_requests']}, Tickets: {data['data_loaded']['tickets']})")
        else:
            fail(f"GET /api/health failed: {r.status_code} {r.text}")

        # 2. Knowledge Base Endpoints
        r = client.get("/api/knowledge-base")
        if r.status_code == 200 and len(r.json()) == 11:
            ok("GET /api/knowledge-base — Returned all 11 KB policies")
        else:
            fail(f"GET /api/knowledge-base failed: {r.status_code}")

        r = client.get("/api/knowledge-base/KB-01")
        if r.status_code == 200 and r.json().get("id") == "KB-01":
            ok("GET /api/knowledge-base/KB-01 — Successfully fetched KB-01")
        else:
            fail(f"GET /api/knowledge-base/KB-01 failed: {r.status_code}")

        r = client.get("/api/knowledge-base/ASSET-01")
        if r.status_code == 200 and r.json().get("id") == "ASSET-01":
            ok("GET /api/knowledge-base/ASSET-01 — Successfully fetched ASSET-01")
        else:
            fail(f"GET /api/knowledge-base/ASSET-01 failed: {r.status_code}")

        r = client.get("/api/knowledge-base/INVALID-ID")
        if r.status_code == 404:
            ok("GET /api/knowledge-base/INVALID-ID — Handled 404 cleanly")
        else:
            fail(f"GET /api/knowledge-base/INVALID-ID expected 404, got {r.status_code}")

        # 3. Employee Requests Endpoints
        r = client.get("/api/requests")
        if r.status_code == 200 and len(r.json()) == 15:
            ok("GET /api/requests — Returned all 15 employee requests")
        else:
            fail(f"GET /api/requests failed: {r.status_code}")

        r = client.get("/api/requests/REQ-01")
        if r.status_code == 200 and r.json().get("employee_name") == "Aditi Sharma":
            ok("GET /api/requests/REQ-01 — Successfully fetched REQ-01 (Aditi Sharma)")
        else:
            fail(f"GET /api/requests/REQ-01 failed: {r.status_code}")

        r = client.get("/api/requests?status=Open")
        if r.status_code == 200 and len(r.json()) > 0:
            ok(f"GET /api/requests?status=Open — Filtered requests successfully ({len(r.json())} open)")
        else:
            fail(f"GET /api/requests?status=Open failed: {r.status_code}")

        # 4. Tickets Endpoints
        r = client.get("/api/tickets")
        if r.status_code == 200 and len(r.json()) >= 8:
            ok(f"GET /api/tickets — Returned tickets queue ({len(r.json())} total)")
        else:
            fail(f"GET /api/tickets failed: {r.status_code}")

        r = client.get("/api/tickets/TKT-001")
        if r.status_code == 200 and r.json().get("ticket_id") == "TKT-001":
            ok("GET /api/tickets/TKT-001 — Successfully fetched TKT-001")
        else:
            fail(f"GET /api/tickets/TKT-001 failed: {r.status_code}")

        # Test Ticket Creation
        ticket_payload = {
            "employee": "Test User",
            "employee_email": "test.user@veridian-corp.example",
            "issue_summary": "Test automated ticket creation",
            "category": "Password Reset",
            "description": "Testing ticket POST endpoint",
            "linked_policy": ["KB-01"],
            "assigned_team": "IT Support",
            "decision": "CREATE_TICKET",
            "escalated": False
        }
        r = client.post("/api/tickets", json=ticket_payload)
        if r.status_code == 201 and "TKT-" in r.json().get("ticket_id", ""):
            created_id = r.json()["ticket_id"]
            ok(f"POST /api/tickets — Successfully created test ticket ({created_id})")
        else:
            fail(f"POST /api/tickets failed: {r.status_code} {r.text}")

        # 5. Audit Log Endpoint
        r = client.get("/api/audit")
        if r.status_code == 200 and isinstance(r.json(), list):
            ok(f"GET /api/audit — Successfully fetched audit trail ({len(r.json())} entries)")
        else:
            fail(f"GET /api/audit failed: {r.status_code}")

        # 6. Chat Validation Endpoint
        r = client.post("/api/chat", json={"message": ""})
        if r.status_code == 422:
            ok("POST /api/chat — Empty message correctly rejected with 422 Unprocessable Entity")
        else:
            fail(f"POST /api/chat empty message expected 422, got {r.status_code}")

    print(f"\n{'=' * 60}")
    print(f"  API RESULTS: {passed} passed | {failed} failed")
    print(f"{'=' * 60}\n")
    return failed == 0

if __name__ == "__main__":
    success = run_api_tests()
    sys.exit(0 if success else 1)
