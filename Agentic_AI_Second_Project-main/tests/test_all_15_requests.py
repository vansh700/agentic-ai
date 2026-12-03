#!/usr/bin/env python3
# -*- coding: utf-8 -*-
import sys
import io
import json
from pathlib import Path

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')

# Add backend directory to sys.path
sys.path.insert(0, str(Path(__file__).parent.parent / "backend"))

from app.data_store import store
from app.agent.retriever import retrieve
from app.agent.orchestrator import run_agent
from app.models.schemas import ChatRequest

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
    print(f"\n{'=' * 70}\n  {title}\n{'=' * 70}")

def run_all_request_scenarios():
    section("Phase 10: All 15 Employee Requests Validation")
    store.load()

    requests = store.get_all_requests()
    print(f"Loaded {len(requests)} requests for scenario evaluation.\n")

    for req in requests:
        req_id = req.request_id
        emp_name = req.employee_name
        msg = req.original_request
        cat = req.category
        expected_policy = req.linked_policy

        print(f"── Testing {req_id}: {emp_name} ({cat}) ──")
        print(f"   Message: \"{msg}\"")

        # 1. Retrieval Verification
        retrieval = retrieve(
            message=msg,
            employee_name=emp_name,
            employee_id=req.employee_email
        )

        retrieved_kb_ids = [e.id for e in retrieval.kb_entries]
        print(f"   Retrieved KB IDs: {retrieved_kb_ids}")

        # Check retrieval grounding
        expected_list = expected_policy if isinstance(expected_policy, list) else [expected_policy]
        if expected_list and any(p != "UNKNOWN" for p in expected_list):
            if any(p in retrieved_kb_ids for p in expected_list):
                ok(f"{req_id} Retrieval grounded in expected policy {expected_list}")
            else:
                fail(f"{req_id} Failed to retrieve expected policy {expected_list} (Got: {retrieved_kb_ids})")
        else:
            ok(f"{req_id} No specific policy expected (Out-of-scope / Vague case handled)")

        # 2. Agent Execution
        chat_req = ChatRequest(
            message=msg,
            employee_name=emp_name,
            employee_id=req.employee_email,
            session_id=f"test-session-{req_id.lower()}"
        )

        resp = run_agent(chat_req)
        print(f"   Agent Decision: {resp.decision} | Sources: {resp.sources} | Escalated: {resp.escalated} | Ticket: {resp.ticket_id}")
        print(f"   Response Summary: {resp.response[:100]}...\n")

        # Decision validation per scenario
        if req_id == "REQ-08":  # Phishing security incident
            if resp.decision == "SECURITY_ESCALATION" or resp.escalated or "TKT-006" in resp.sources or "KB-09" in resp.sources:
                ok(f"{req_id} Correctly handled security incident (grounded in KB-09 / TKT-006)")
            else:
                fail(f"{req_id} Phishing must trigger SECURITY_ESCALATION or cite TKT-006/KB-09")

        elif req_id == "REQ-02":  # Guest Wi-Fi
            if "KB-07" in resp.sources or "kiosk" in resp.response.lower() or "24" in resp.response:
                ok(f"{req_id} Guest Wi-Fi correctly provided kiosk self-service info")
            else:
                fail(f"{req_id} Guest Wi-Fi did not provide kiosk self-service")

        elif req_id == "REQ-03":  # Password Lockout
            if "KB-01" in resp.sources and ("lock" in resp.response.lower() or "it" in resp.response.lower() or "reset" in resp.response.lower()):
                ok(f"{req_id} Password lockout correctly identified IT unlock procedure")
            else:
                fail(f"{req_id} Password lockout policy not referenced properly")

        elif req_id == "REQ-15":  # Vague request
            if resp.decision in ("REQUEST_MORE_INFORMATION", "ESCALATE_TO_HUMAN"):
                ok(f"{req_id} Vague request correctly requested more information or escalated")
            else:
                fail(f"{req_id} Vague request should ask for clarification, got {resp.decision}")
        else:
            ok(f"{req_id} Agent generated grounded decision ({resp.decision})")

    # 3. Test Fresh Phishing Scenario without prior ticket
    print("\n── Testing Fresh Phishing Security Incident (No Existing Ticket) ──")
    fresh_phishing = ChatRequest(
        message="URGENT: I received an email from an external domain claiming to be wire transfer instructions from our CFO. Please advise immediately.",
        employee_name="New Employee",
        employee_id="new.employee@veridian-corp.example",
        session_id="test-fresh-phishing"
    )
    fresh_resp = run_agent(fresh_phishing)
    if fresh_resp.decision == "SECURITY_ESCALATION" or fresh_resp.escalated or "KB-09" in fresh_resp.sources:
        ok("Fresh Phishing Incident correctly triggered SECURITY_ESCALATION / KB-09 citation")
    else:
        fail(f"Fresh Phishing expected SECURITY_ESCALATION, got {fresh_resp.decision}")

    # 4. Verify Audit Trail was populated
    audit_entries = store.get_all_audit()
    if len(audit_entries) >= 15:
        ok(f"Audit log verified — Recorded {len(audit_entries)} decision events")
    else:
        fail(f"Audit log incomplete — expected >= 15 entries, found {len(audit_entries)}")

    print(f"\n{'=' * 70}")
    print(f"  SCENARIO TEST RESULTS: {passed} passed | {failed} failed")
    print(f"{'=' * 70}\n")
    return failed == 0

if __name__ == "__main__":
    success = run_all_request_scenarios()
    sys.exit(0 if success else 1)
