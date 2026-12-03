"""Shared platform routes (/api/platform/*) — read-only cross-agent health, overview, and activity."""
from __future__ import annotations

from datetime import datetime, timezone
from fastapi import APIRouter, Query

from ..config import ENVIRONMENT
from ..loader import import_expense, import_veridian
from ..services.expense_service import get_expense_audit_logs

expense_db = import_expense("db")
expense_config = import_expense("config")
veridian_store_mod = import_veridian("data_store")
veridian_config = import_veridian("config")

router = APIRouter(prefix="/api/platform", tags=["Platform Gateway"])


@router.get("/health")
def platform_health():
    """Return gateway status and independent health of both agents (without exposing secrets)."""
    store = veridian_store_mod.store
    settings = veridian_config.settings

    receipts = expense_db.get_all_receipts(limit=500)
    gemini_exp = bool(expense_config.get_gemini_key())
    anthropic_exp = bool(expense_config.get_anthropic_key())
    exp_ocr_mode = "gemini_vision" if gemini_exp else ("claude_vision" if anthropic_exp else "demo_fallback")

    llm_configured = bool(settings.llm_api_key)
    it_llm_mode = "llm_gemini" if llm_configured else "deterministic_fallback"

    return {
        "status": "ok",
        "service": "Enterprise AI Operations Hub",
        "version": "1.0.0",
        "environment": ENVIRONMENT,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "agents": {
            "expense": {
                "status": "ok",
                "name": "Expense Processing & Compliance Agent",
                "dbPath": expense_db.get_db_path(),
                "receiptCount": len(receipts),
                "ocrMode": exp_ocr_mode,
                "geminiConfigured": gemini_exp,
                "anthropicConfigured": anthropic_exp,
            },
            "it_support": {
                "status": "ok",
                "name": "Veridian IT Support Agent",
                "llmMode": it_llm_mode,
                "llmModel": settings.llm_model,
                "llmConfigured": llm_configured,
                "data_loaded": store.get_load_status(),
            },
        },
    }


@router.get("/overview")
def platform_overview():
    """Return real read-only counts from both isolated agent stores."""
    store = veridian_store_mod.store
    receipts = expense_db.get_all_receipts(limit=500)

    pending_review = sum(1 for r in receipts if r.get("status") == "NEEDS_REVIEW")
    approved_count = sum(1 for r in receipts if r.get("status") == "APPROVED")
    rejected_count = sum(1 for r in receipts if r.get("status") == "REJECTED")
    total_spend = round(sum(float(r.get("amount") or 0.0) for r in receipts), 2)

    all_tickets = store.get_all_tickets()
    active_tickets = [t for t in all_tickets if t.active]
    escalated_tickets = [t for t in all_tickets if t.escalated or "escalat" in (t.status or "").lower()]

    return {
        "expense": {
            "totalReceipts": len(receipts),
            "pendingReviewCount": pending_review,
            "approvedCount": approved_count,
            "rejectedCount": rejected_count,
            "totalSpend": total_spend,
        },
        "it_support": {
            "totalTickets": len(all_tickets),
            "activeTickets": len(active_tickets),
            "escalatedTickets": len(escalated_tickets),
            "kbPoliciesCount": len(store.get_all_kb()),
            "auditEventsCount": len(store.get_all_audit()),
        },
    }


@router.get("/audit")
def platform_audit(
    agent: str = Query(default="all", pattern="^(all|expense|it_support)$"),
    limit: int = Query(default=100, ge=1, le=500),
):
    """Read-only unified activity feed across both independent agents."""
    entries = []

    if agent in ("all", "it_support"):
        for item in veridian_store_mod.store.get_all_audit():
            entries.append(
                {
                    "id": item.audit_id,
                    "agent": "it_support",
                    "agentLabel": "IT Support Agent",
                    "timestamp": item.timestamp,
                    "actor": item.employee or item.employee_email or "Employee",
                    "summary": item.user_message,
                    "decision": item.decision,
                    "status": "ESCALATED" if item.escalated else "RECORDED",
                    "referenceId": item.ticket_id or item.session_id,
                    "sources": item.sources,
                    "raw": item.model_dump(),
                }
            )

    if agent in ("all", "expense"):
        audit_rows = get_expense_audit_logs(limit=limit)
        if audit_rows:
            for a in audit_rows:
                p = a.get("payload") or {}
                vendor = p.get("vendor")
                amount = p.get("amount")
                summary = (
                    f"{a['action']}: {vendor} (${float(amount):.2f})"
                    if vendor and amount is not None
                    else f"{a['action']}: {a.get('notes') or a['receipt_id']}"
                )
                entries.append(
                    {
                        "id": a["audit_id"],
                        "agent": "expense",
                        "agentLabel": "Expense Agent",
                        "timestamp": a["timestamp"],
                        "actor": a.get("actor") or a.get("employee_id") or "Employee",
                        "summary": summary,
                        "decision": a.get("decision"),
                        "status": a.get("status"),
                        "referenceId": a["receipt_id"],
                        "sources": [a.get("extraction_source") or "policy"],
                        "raw": a,
                    }
                )
        else:
            for r in expense_db.get_all_receipts(limit=limit):
                ts = r.get("created_at") or r.get("date") or ""
                entries.append(
                    {
                        "id": r.get("receipt_id"),
                        "agent": "expense",
                        "agentLabel": "Expense Agent",
                        "timestamp": ts,
                        "actor": r.get("employee_id") or "Employee",
                        "summary": f"{r.get('vendor')} — ${float(r.get('amount') or 0.0):.2f} ({r.get('category')})",
                        "decision": r.get("recommendation") or r.get("status"),
                        "status": r.get("status"),
                        "referenceId": r.get("receipt_id"),
                        "sources": [r.get("category") or "Policy"],
                        "raw": r,
                    }
                )

    entries.sort(key=lambda x: str(x.get("timestamp") or ""), reverse=True)
    return entries[:limit]
