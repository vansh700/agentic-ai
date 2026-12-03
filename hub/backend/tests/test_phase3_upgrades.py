"""Phase 3 verification tests: Agent 1 upgrades, Agent 2 fallback fixes, persistence, and isolation."""
from __future__ import annotations

import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

HUB_BACKEND_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(HUB_BACKEND_DIR))


@pytest.fixture()
def hub_client(tmp_path, monkeypatch):
    exp_db = str(tmp_path / "phase3_expenses.db")
    it_db = str(tmp_path / "phase3_veridian.db")
    monkeypatch.setenv("EXPENSE_DB_PATH", exp_db)
    monkeypatch.setenv("DB_PATH", exp_db)
    monkeypatch.setenv("VERIDIAN_RUNTIME_DB_PATH", it_db)
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    monkeypatch.delenv("LLM_API_KEY", raising=False)
    monkeypatch.delenv("ANTHROPIC_API_KEY", raising=False)

    from app.main import app

    with TestClient(app) as client:
        yield client


def test_expense_sample_scenarios_and_human_review(hub_client: TestClient):
    # 1. Clean sample receipt
    clean_res = hub_client.post(
        "/api/expense/parse-receipt",
        data={"employeeId": "emp_p3_1", "departmentId": "dept_eng", "sampleType": "clean"},
        files={"image": ("clean.png", b"demo", "image/png")},
    )
    assert clean_res.status_code == 200
    c_json = clean_res.json()
    assert c_json["isMock"] is True
    assert c_json["extractionSource"] == "mock_demo"
    assert c_json["approval"]["recommendation"] == "AUTO_APPROVE"

    # 2. Problematic sample receipt ($85 + Wine -> REJECT)
    prob_res = hub_client.post(
        "/api/expense/parse-receipt",
        data={"employeeId": "emp_p3_2", "departmentId": "dept_sales", "sampleType": "problematic"},
        files={"image": ("prob.png", b"demo", "image/png")},
    )
    assert prob_res.status_code == 200
    p_json = prob_res.json()
    assert p_json["approval"]["recommendation"] == "REJECT"
    assert p_json["compliance"]["status"] == "REJECTED"
    prob_id = p_json["receiptId"]
    assert prob_id != c_json["receiptId"]

    # 3. Human review overrides status while preserving original_approval
    rev_res = hub_client.post(
        f"/api/expense/receipts/{prob_id}/review",
        json={"action": "APPROVE", "reviewer": "CFO Demo", "notes": "Executive dinner approved"},
    )
    assert rev_res.status_code == 200
    r_json = rev_res.json()
    assert r_json["status"] == "APPROVED"
    assert r_json["recommendation"] == "HUMAN_APPROVED"
    assert r_json["parsed_response"]["original_approval"]["recommendation"] == "REJECT"
    assert r_json["parsed_response"]["human_review"]["reviewer"] == "CFO Demo"

    # 4. Expense audit log and policies endpoints
    aud = hub_client.get("/api/expense/audit")
    assert aud.status_code == 200
    actions = [a["action"] for a in aud.json()]
    assert "HUMAN_REVIEW" in actions
    assert "PARSE_RECEIPT" in actions

    pol = hub_client.get("/api/expense/policies")
    assert pol.status_code == 200
    assert pol.json()["isDemoPolicy"] is True
    assert pol.json()["dailyMealLimit"] == 50.0


def test_expense_file_validation_and_pdf_handling(hub_client: TestClient):
    # Unsupported extension -> 400
    bad_ext = hub_client.post(
        "/api/expense/parse-receipt",
        data={"employeeId": "emp_val", "departmentId": "dept_ops"},
        files={"image": ("notes.txt", b"hello", "text/plain")},
    )
    assert bad_ext.status_code == 400

    # Corrupt PDF -> 400
    bad_pdf = hub_client.post(
        "/api/expense/parse-receipt",
        data={"employeeId": "emp_val", "departmentId": "dept_ops"},
        files={"image": ("receipt.pdf", b"not-a-pdf", "application/pdf")},
    )
    assert bad_pdf.status_code == 400

    # Valid PDF header -> 200 (Demo Fallback when no API key)
    good_pdf = hub_client.post(
        "/api/expense/parse-receipt",
        data={"employeeId": "emp_val", "departmentId": "dept_ops"},
        files={"image": ("receipt.pdf", b"%PDF-1.4\n%sample", "application/pdf")},
    )
    assert good_pdf.status_code == 200
    assert good_pdf.json()["isMock"] is True


def test_it_fallback_grounding_ticket_update_and_persistence(hub_client: TestClient):
    # 1. Karan Mehta password lockout -> KB-01 + ticket created
    lockout = hub_client.post(
        "/api/it/chat",
        json={
            "message": "I tried my password six times and now I am locked out.",
            "employee_name": "Karan Mehta",
            "employee_id": "karan.mehta@veridian-corp.example",
        },
    )
    assert lockout.status_code == 200
    l_json = lockout.json()
    assert "KB-01" in l_json["sources"]
    assert l_json["ticket_created"] is True
    created_tkt = l_json["ticket_id"]

    # 2. Fresh phishing -> SECURITY_ESCALATION + KB-09
    phish = hub_client.post(
        "/api/it/chat",
        json={
            "message": "Suspicious email from CEO asking for urgent wire transfer.",
            "employee_name": "New Hire",
            "employee_id": "newhire@veridian-corp.example",
        },
    )
    assert phish.status_code == 200
    assert phish.json()["decision"] == "SECURITY_ESCALATION"
    assert "KB-09" in phish.json()["sources"]

    # 3. Guest Wi-Fi -> KB-07 (not shadowed by KB-02)
    wifi = hub_client.post(
        "/api/it/chat",
        json={
            "message": "I have a client visiting today and need guest Wi-Fi access.",
            "employee_name": "Rohan Patel",
        },
    )
    assert wifi.status_code == 200
    assert "KB-07" in wifi.json()["sources"]

    # 4. Update created ticket status via PATCH
    patch = hub_client.patch(
        f"/api/it/tickets/{created_tkt}",
        json={"status": "Resolved", "notes": "Identity verified and account unlocked."},
    )
    assert patch.status_code == 200
    assert patch.json()["status"] == "Resolved"
    assert patch.json()["active"] is False

    # 5. Simulate restart by reloading store from veridian_runtime.db
    from app.loader import import_veridian

    store = import_veridian("data_store").store
    store.load()
    reloaded = store.get_ticket_by_id(created_tkt)
    assert reloaded is not None
    assert reloaded.status == "Resolved"
    assert len(store.get_all_audit()) >= 3
