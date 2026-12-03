#!/usr/bin/env python3
# -*- coding: utf-8 -*-
import sys, io
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
"""
Data Validation Script - Veridian IT Support Agent
Phase 1: Verify all data files are complete, valid, and consistent.
"""

import json
import os
import sys
from pathlib import Path

# ─── Paths ────────────────────────────────────────────────────────────────────
BASE_DIR = Path(__file__).parent.parent
DATA_DIR = BASE_DIR / "backend" / "app" / "data"

KB_PATH       = DATA_DIR / "knowledge_base.json"
REQUESTS_PATH = DATA_DIR / "employee_requests.json"
TICKETS_PATH  = DATA_DIR / "tickets.json"

# ─── Expected records ─────────────────────────────────────────────────────────
EXPECTED_KB_IDS = {
    "KB-01", "KB-02", "KB-03", "KB-04", "KB-05",
    "KB-06", "KB-07", "KB-08", "KB-09", "KB-10",
    "ASSET-01"
}

EXPECTED_REQUEST_IDS = {f"REQ-{str(i).zfill(2)}" for i in range(1, 16)}  # REQ-01 to REQ-15

REQUIRED_KB_FIELDS = {"id", "category", "title", "policy", "rules", "source", "keywords"}
REQUIRED_REQUEST_FIELDS = {"request_id", "employee_name", "employee_email", "date_opened",
                           "original_request", "current_status", "initial_action", "category", "linked_policy"}
REQUIRED_TICKET_FIELDS = {"ticket_id", "employee", "issue_summary", "status", "active", "linked_policy"}

VALID_STATUSES = {
    "Open", "Resolved", "In Progress", "Pending Security Review",
    "Pending Approval", "Pending Manager Approval", "Pending Finance",
    "Escalated", "Escalated to Security", "Approved", "Rejected"
}

VALID_DECISIONS = {
    "RESOLVE_DIRECTLY", "PROVIDE_INSTRUCTIONS", "REQUEST_MORE_INFORMATION",
    "ROUTE_TO_DEPARTMENT", "CREATE_TICKET", "ESCALATE_TO_HUMAN", "SECURITY_ESCALATION"
}

# ─── Helpers ──────────────────────────────────────────────────────────────────
passed = 0
failed = 0
warnings = 0

def ok(msg):
    global passed
    passed += 1
    print(f"  [PASS] {msg}")

def fail(msg):
    global failed
    failed += 1
    print(f"  [FAIL] {msg}")

def warn(msg):
    global warnings
    warnings += 1
    print(f"  [WARN] {msg}")

def section(title):
    print(f"\n{'─' * 60}")
    print(f"  {title}")
    print(f"{'─' * 60}")

def load_json(path, label):
    try:
        with open(path, "r", encoding="utf-8") as f:
            data = json.load(f)
        ok(f"{label} — valid JSON")
        return data
    except FileNotFoundError:
        fail(f"{label} — file not found at {path}")
        return None
    except json.JSONDecodeError as e:
        fail(f"{label} — invalid JSON: {e}")
        return None

# ─── Validation ───────────────────────────────────────────────────────────────

def validate_knowledge_base(kb):
    section("Knowledge Base Validation")
    if kb is None:
        fail("Cannot validate — file not loaded")
        return

    ok(f"Loaded {len(kb)} KB records")

    found_ids = set()
    for i, entry in enumerate(kb):
        # Required fields
        missing = REQUIRED_KB_FIELDS - entry.keys()
        if missing:
            fail(f"Entry {i} missing fields: {missing}")
        else:
            ok(f"{entry.get('id', f'entry[{i}]')} — all required fields present")

        entry_id = entry.get("id")
        if entry_id:
            found_ids.add(entry_id)

        # Policy must not be empty
        if not entry.get("policy", "").strip():
            fail(f"{entry_id} — policy text is empty")

        # Rules must be a non-empty list
        if not isinstance(entry.get("rules"), list) or len(entry.get("rules", [])) == 0:
            fail(f"{entry_id} — rules must be a non-empty list")

        # Keywords must be a list
        if not isinstance(entry.get("keywords"), list):
            fail(f"{entry_id} — keywords must be a list")

        # Source must be present
        if not entry.get("source", "").strip():
            fail(f"{entry_id} — source field is empty")

    # Check all expected IDs exist
    missing_ids = EXPECTED_KB_IDS - found_ids
    extra_ids = found_ids - EXPECTED_KB_IDS

    if missing_ids:
        fail(f"Missing KB IDs: {sorted(missing_ids)}")
    else:
        ok(f"All {len(EXPECTED_KB_IDS)} expected KB IDs present: {sorted(EXPECTED_KB_IDS)}")

    if extra_ids:
        warn(f"Unexpected extra KB IDs found: {sorted(extra_ids)}")


def validate_employee_requests(requests):
    section("Employee Requests Validation")
    if requests is None:
        fail("Cannot validate — file not loaded")
        return

    ok(f"Loaded {len(requests)} employee request records")

    found_ids = set()
    for i, req in enumerate(requests):
        missing = REQUIRED_REQUEST_FIELDS - req.keys()
        if missing:
            fail(f"Request {i} missing fields: {missing}")
        else:
            ok(f"{req.get('request_id', f'req[{i}]')} — all required fields present")

        req_id = req.get("request_id")
        if req_id:
            found_ids.add(req_id)

        # Status check
        status = req.get("current_status", "")
        if status not in VALID_STATUSES:
            warn(f"{req_id} — unrecognised status: '{status}'")

        # Original request must not be empty
        if not req.get("original_request", "").strip():
            fail(f"{req_id} — original_request is empty")

        # Employee name must be present
        if not req.get("employee_name", "").strip():
            fail(f"{req_id} — employee_name is empty")

        # Email must contain @
        email = req.get("employee_email", "")
        if "@" not in email:
            fail(f"{req_id} — invalid email format: '{email}'")

        # linked_policy must be a list
        if not isinstance(req.get("linked_policy"), list):
            fail(f"{req_id} — linked_policy must be a list (can be empty [])")

    # Check all expected request IDs exist
    missing_ids = EXPECTED_REQUEST_IDS - found_ids
    extra_ids = found_ids - EXPECTED_REQUEST_IDS

    if missing_ids:
        fail(f"Missing Request IDs: {sorted(missing_ids)}")
    else:
        ok(f"All {len(EXPECTED_REQUEST_IDS)} expected request IDs present: {sorted(EXPECTED_REQUEST_IDS)}")

    if extra_ids:
        warn(f"Unexpected extra request IDs: {sorted(extra_ids)}")


def validate_tickets(tickets):
    section("Ticket Queue Validation")
    if tickets is None:
        fail("Cannot validate — file not loaded")
        return

    ok(f"Loaded {len(tickets)} ticket records")

    ticket_ids = set()
    active_count = 0
    closed_count = 0

    for i, ticket in enumerate(tickets):
        missing = REQUIRED_TICKET_FIELDS - ticket.keys()
        if missing:
            fail(f"Ticket {i} missing fields: {missing}")
        else:
            ok(f"{ticket.get('ticket_id', f'ticket[{i}]')} — all required fields present")

        ticket_id = ticket.get("ticket_id")

        # Duplicate ticket IDs
        if ticket_id in ticket_ids:
            fail(f"Duplicate ticket_id: {ticket_id}")
        elif ticket_id:
            ticket_ids.add(ticket_id)

        # Active flag must be bool
        if not isinstance(ticket.get("active"), bool):
            fail(f"{ticket_id} — 'active' must be a boolean")

        if ticket.get("active"):
            active_count += 1
        else:
            closed_count += 1

        # Status check
        status = ticket.get("status", "")
        if status not in VALID_STATUSES:
            warn(f"{ticket_id} — unrecognised status: '{status}'")

        # decision check (optional field)
        decision = ticket.get("decision")
        if decision and decision not in VALID_DECISIONS:
            warn(f"{ticket_id} — unrecognised decision: '{decision}'")

    ok(f"Active tickets: {active_count}")
    ok(f"Closed/historical tickets: {closed_count}")


def validate_cross_references(kb, requests, tickets):
    section("Cross-Reference Validation")
    if any(x is None for x in [kb, requests, tickets]):
        fail("Cannot cross-validate — one or more files not loaded")
        return

    kb_ids = {entry["id"] for entry in kb if "id" in entry}
    request_ids = {req["request_id"] for req in requests if "request_id" in req}

    # Check that all linked_policy references in requests are valid KB IDs
    for req in requests:
        for policy_id in req.get("linked_policy", []):
            if policy_id not in kb_ids:
                fail(f"{req['request_id']} references unknown policy ID: '{policy_id}'")

    ok("All employee request linked_policy references are valid KB IDs")

    # Check that all ticket linked_policy references are valid KB IDs
    for ticket in tickets:
        for policy_id in ticket.get("linked_policy", []):
            if policy_id not in kb_ids:
                fail(f"{ticket['ticket_id']} references unknown policy ID: '{policy_id}'")

    ok("All ticket linked_policy references are valid KB IDs")

    # Check ticket request_ids reference known requests
    for ticket in tickets:
        req_id = ticket.get("request_id")
        if req_id and req_id not in request_ids:
            warn(f"Ticket {ticket['ticket_id']} references unknown request_id: '{req_id}'")

    ok("Ticket request_id cross-references verified")


def validate_security_requirements():
    section("Security Requirements Check")
    project_root = BASE_DIR

    gitignore_path = project_root / ".gitignore"
    env_example_path = project_root / ".env.example"
    env_path = project_root / ".env"

    if gitignore_path.exists():
        content = gitignore_path.read_text()
        if ".env" in content:
            ok(".gitignore exists and contains .env")
        else:
            fail(".gitignore exists but does not include .env")
    else:
        warn(".gitignore not found — create it before committing to GitHub")

    if env_example_path.exists():
        ok(".env.example exists")
    else:
        warn(".env.example not found — create it to document required environment variables")

    if env_path.exists():
        warn(".env file exists — ensure it is NOT committed to GitHub")


# ─── Main ─────────────────────────────────────────────────────────────────────

def main():
    print("\n" + "=" * 60)
    print("  Veridian IT Support Agent — Data Validation")
    print("  Phase 1 Check")
    print("=" * 60)

    kb       = load_json(KB_PATH, "knowledge_base.json")
    requests = load_json(REQUESTS_PATH, "employee_requests.json")
    tickets  = load_json(TICKETS_PATH, "tickets.json")

    validate_knowledge_base(kb)
    validate_employee_requests(requests)
    validate_tickets(tickets)
    validate_cross_references(kb, requests, tickets)
    validate_security_requirements()

    print("\n" + "=" * 60)
    print(f"  RESULTS: {passed} passed | {failed} failed | {warnings} warnings")
    print("=" * 60)

    if failed > 0:
        print("\n  [FAIL] Validation FAILED. Fix the errors above before proceeding to Phase 2.\n")
        sys.exit(1)
    elif warnings > 0:
        print("\n  [WARN] Validation passed with warnings. Review warnings above.\n")
        sys.exit(0)
    else:
        print("\n  [PASS] All validation checks passed. Ready for Phase 2.\n")
        sys.exit(0)


if __name__ == "__main__":
    main()
