"""Phase 2 smoke tests for the Unified Enterprise AI Operations Hub gateway."""
from __future__ import annotations

import io
import sys
from pathlib import Path

from PIL import Image
import pytest
from fastapi.testclient import TestClient

HUB_BACKEND_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(HUB_BACKEND_DIR))


@pytest.fixture()
def gateway_client(tmp_path, monkeypatch):
    db_file = str(tmp_path / "test_hub_expenses.db")
    monkeypatch.setenv("EXPENSE_DB_PATH", db_file)
    monkeypatch.setenv("DB_PATH", db_file)

    from app.main import app

    with TestClient(app) as client:
        yield client


def test_platform_health_and_overview(gateway_client: TestClient):
    res = gateway_client.get("/api/platform/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"
    assert "expense" in body["agents"]
    assert "it_support" in body["agents"]
    assert body["agents"]["it_support"]["data_loaded"]["knowledge_base"] == 11

    ov = gateway_client.get("/api/platform/overview")
    assert ov.status_code == 200
    ov_data = ov.json()
    assert "expense" in ov_data
    assert "it_support" in ov_data


def test_expense_agent_gateway_routes(gateway_client: TestClient):
    h = gateway_client.get("/api/expense/health")
    assert h.status_code == 200
    assert h.json()["status"] == "ok"

    buf = io.BytesIO()
    Image.new("RGB", (20, 20), color=(255, 255, 255)).save(buf, format="PNG")
    files = {"image": ("sample.png", buf.getvalue(), "image/png")}
    data = {"employeeId": "emp_hub_1", "departmentId": "dept_eng"}
    parsed = gateway_client.post("/api/expense/parse-receipt", data=data, files=files)
    assert parsed.status_code == 200
    j = parsed.json()
    assert j["extraction"]["vendor"] == "Chipotle"
    assert "isMock" in j
    assert "paymentDisclaimer" in j

    dash = gateway_client.get("/api/expense/analytics/dashboard")
    assert dash.status_code == 200
    assert dash.json()["summary"]["totalReceipts"] >= 1


def test_it_support_agent_gateway_routes(gateway_client: TestClient):
    h = gateway_client.get("/api/it/health")
    assert h.status_code == 200
    assert h.json()["data_loaded"]["knowledge_base"] == 11

    kb = gateway_client.get("/api/it/knowledge-base")
    assert kb.status_code == 200
    assert len(kb.json()) == 11

    tickets = gateway_client.get("/api/it/tickets")
    assert tickets.status_code == 200
    assert len(tickets.json()) >= 8

    chat = gateway_client.post(
        "/api/it/chat",
        json={
            "message": "My VPN credentials expired and I work remotely full-time.",
            "employee_name": "Sanjay Oberoi",
            "employee_id": "sanjay.oberoi@veridian-corp.example",
        },
    )
    assert chat.status_code == 200
    c_body = chat.json()
    assert c_body["decision"] in {
        "RESOLVE_DIRECTLY",
        "PROVIDE_INSTRUCTIONS",
        "REQUEST_MORE_INFORMATION",
        "ROUTE_TO_DEPARTMENT",
        "CREATE_TICKET",
        "ESCALATE_TO_HUMAN",
        "SECURITY_ESCALATION",
    }
    assert len(c_body["sources"]) >= 1
    assert c_body["audit_id"] is not None
    assert len(c_body["response"]) > 10

    audit = gateway_client.get("/api/platform/audit?agent=all")
    assert audit.status_code == 200
    assert len(audit.json()) >= 1
