"""Phase 4 hardening tests: invalid inputs, API failures, duplicates, persistence, and cross-agent isolation."""
from __future__ import annotations

import io
import sys
from pathlib import Path

from PIL import Image
import pytest
from fastapi.testclient import TestClient

HUB_BACKEND_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(HUB_BACKEND_DIR))


def _make_png_bytes() -> bytes:
    buf = io.BytesIO()
    Image.new("RGB", (24, 24), color=(240, 240, 240)).save(buf, format="PNG")
    return buf.getvalue()


@pytest.fixture()
def isolated_client(tmp_path, monkeypatch):
    exp_db = str(tmp_path / "p4_expenses.db")
    it_db = str(tmp_path / "p4_veridian.db")
    monkeypatch.setenv("EXPENSE_DB_PATH", exp_db)
    monkeypatch.setenv("DB_PATH", exp_db)
    monkeypatch.setenv("VERIDIAN_RUNTIME_DB_PATH", it_db)
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    monkeypatch.delenv("LLM_API_KEY", raising=False)
    monkeypatch.delenv("ANTHROPIC_API_KEY", raising=False)

    from app.main import app

    with TestClient(app) as client:
        yield client


def test_invalid_inputs_across_both_agents(isolated_client: TestClient):
    # Agent 1: empty file -> 400
    r_empty = isolated_client.post(
        "/api/expense/parse-receipt",
        data={"employeeId": "emp_1", "departmentId": "dept_eng"},
        files={"image": ("empty.png", b"", "image/png")},
    )
    assert r_empty.status_code == 400

    # Agent 1: oversized (>10MB) -> 413
    r_big = isolated_client.post(
        "/api/expense/parse-receipt",
        data={"employeeId": "emp_1", "departmentId": "dept_eng"},
        files={"image": ("huge.png", b"A" * (10 * 1024 * 1024 + 10), "image/png")},
    )
    assert r_big.status_code == 413

    # Agent 1: corrupt image bytes -> 400
    r_corrupt = isolated_client.post(
        "/api/expense/parse-receipt",
        data={"employeeId": "emp_1", "departmentId": "dept_eng"},
        files={"image": ("corrupt.jpg", b"not-a-real-jpeg", "image/jpeg")},
    )
    assert r_corrupt.status_code == 400

    # Agent 1: invalid review action -> 422; unknown receipt -> 404
    r_not_found = isolated_client.get("/api/expense/receipts/rcpt_missing_999")
    assert r_not_found.status_code == 404

    # Create one valid receipt then test bad review action
    r_ok = isolated_client.post(
        "/api/expense/parse-receipt",
        data={"employeeId": "emp_1", "departmentId": "dept_eng", "sampleType": "clean"},
        files={"image": ("clean.png", _make_png_bytes(), "image/png")},
    )
    rid = r_ok.json()["receiptId"]
    r_bad_rev = isolated_client.post(
        f"/api/expense/receipts/{rid}/review",
        json={"action": "INVALID_ACTION", "reviewer": "Tester"},
    )
    assert r_bad_rev.status_code == 422

    # Agent 2: empty chat -> 422, missing ticket -> 404, empty status patch -> 422
    assert isolated_client.post("/api/it/chat", json={"message": "   "}).status_code == 422
    assert isolated_client.get("/api/it/tickets/TKT-999").status_code == 404
    assert isolated_client.patch("/api/it/tickets/TKT-001", json={"status": "  "}).status_code == 422


def test_api_failure_resilience_and_no_secret_exposure(isolated_client: TestClient, monkeypatch):
    # Simulate an invalid/failing API key configured in environment
    fake_secret = "AIzaSy_FAKE_SECRET_KEY_DO_NOT_LEAK"
    monkeypatch.setenv("GEMINI_API_KEY", fake_secret)
    monkeypatch.setenv("LLM_API_KEY", fake_secret)

    from app.loader import import_veridian
    from app.services import expense_service

    veridian_config = import_veridian("config")
    monkeypatch.setattr(veridian_config.settings, "llm_api_key", fake_secret)

    def _boom(*args, **kwargs):
        raise RuntimeError("Simulated upstream LLM outage")

    monkeypatch.setattr(expense_service, "_extract_with_gemini", _boom)
    veridian_orch = import_veridian("agent.orchestrator")
    monkeypatch.setattr(veridian_orch, "_call_llm", _boom)

    # Agent 1 should fall back transparently with isMock=True and explain why
    exp_res = isolated_client.post(
        "/api/expense/parse-receipt",
        data={"employeeId": "emp_outage", "departmentId": "dept_ops"},
        files={"image": ("valid.png", _make_png_bytes(), "image/png")},
    )
    assert exp_res.status_code == 200
    exp_body = exp_res.json()
    assert exp_body["isMock"] is True
    assert exp_body["extractionSource"] == "mock_demo"
    assert "Demo Fallback" in exp_body["extractionNote"]

    # Agent 2 should fall back to deterministic policy engine
    it_res = isolated_client.post(
        "/api/it/chat",
        json={"message": "How do I set up guest Wi-Fi for a client?", "employee_name": "Rohan Patel"},
    )
    assert it_res.status_code == 200
    assert "KB-07" in it_res.json()["sources"]

    # Ensure secret never leaks in health or audit endpoints
    health_txt = isolated_client.get("/api/platform/health").text
    audit_txt = isolated_client.get("/api/platform/audit").text
    assert fake_secret not in health_txt
    assert fake_secret not in audit_txt


def test_duplicate_detection_bulk_mixed_and_measured_analytics(isolated_client: TestClient):
    png = _make_png_bytes()

    # First submission -> AUTO_APPROVE
    r1 = isolated_client.post(
        "/api/expense/parse-receipt",
        data={"employeeId": "emp_dup", "departmentId": "dept_sales"},
        files={"image": ("r1.png", png, "image/png")},
    )
    assert r1.status_code == 200
    assert r1.json()["approval"]["recommendation"] == "AUTO_APPROVE"

    # Second identical submission -> duplicate_transaction -> NEEDS_REVIEW
    r2 = isolated_client.post(
        "/api/expense/parse-receipt",
        data={"employeeId": "emp_dup", "departmentId": "dept_sales"},
        files={"image": ("r2.png", png, "image/png")},
    )
    assert r2.status_code == 200
    j2 = r2.json()
    assert j2["approval"]["recommendation"] == "NEEDS_REVIEW"
    assert any(a["type"] == "duplicate_transaction" for a in j2["compliance"]["anomalies"])

    # Mixed 3-receipt bulk batch
    bulk = isolated_client.post(
        "/api/expense/receipts/bulk",
        data={"employeeId": "emp_bulk_p4", "departmentId": "dept_eng", "sampleMode": "mixed"},
        files=[
            ("receipts", ("b1.png", png, "image/png")),
            ("receipts", ("b2.png", png, "image/png")),
            ("receipts", ("b3.png", png, "image/png")),
        ],
    )
    assert bulk.status_code == 200
    b_json = bulk.json()
    assert b_json["processed"] == 3
    assert b_json["approved"] == 1
    assert b_json["flagged"] == 2

    # Measured processing time appears in analytics (never hardcoded "2 min")
    dash = isolated_client.get("/api/expense/analytics/dashboard")
    assert dash.status_code == 200
    summary = dash.json()["summary"]
    assert summary["totalReceipts"] == 5
    assert "ms (measured)" in summary["averageApprovalTime"]


def test_cross_agent_data_isolation(isolated_client: TestClient):
    # Baseline counts
    ov_before = isolated_client.get("/api/platform/overview").json()
    assert ov_before["expense"]["totalReceipts"] == 0
    it_tickets_before = ov_before["it_support"]["totalTickets"]
    it_audit_before = ov_before["it_support"]["auditEventsCount"]

    # Action on Agent 1 only
    isolated_client.post(
        "/api/expense/parse-receipt",
        data={"employeeId": "emp_iso", "departmentId": "dept_fin", "sampleType": "problematic"},
        files={"image": ("p.png", _make_png_bytes(), "image/png")},
    )
    ov_after_exp = isolated_client.get("/api/platform/overview").json()
    assert ov_after_exp["expense"]["totalReceipts"] == 1
    assert ov_after_exp["it_support"]["totalTickets"] == it_tickets_before
    assert ov_after_exp["it_support"]["auditEventsCount"] == it_audit_before

    # Action on Agent 2 only (triggers ticket creation)
    isolated_client.post(
        "/api/it/chat",
        json={
            "message": "I tried my password six times and I am locked out.",
            "employee_name": "Karan Mehta",
        },
    )
    ov_after_it = isolated_client.get("/api/platform/overview").json()
    assert ov_after_it["expense"]["totalReceipts"] == 1
    assert ov_after_it["it_support"]["totalTickets"] == it_tickets_before + 1
    assert ov_after_it["it_support"]["auditEventsCount"] == it_audit_before + 1
