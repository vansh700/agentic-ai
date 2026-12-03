"""
/api/audit — Audit trail read endpoint.
"""

from typing import Optional
from fastapi import APIRouter, Query
from app.models.schemas import AuditEntry
from app.data_store import store

router = APIRouter()


@router.get("/audit", response_model=list[AuditEntry], tags=["Audit"])
def list_audit(
    session_id: Optional[str] = Query(default=None, description="Filter audit entries by session ID"),
    escalated_only: Optional[bool] = Query(default=None, description="Return only escalated entries"),
    limit: int = Query(default=100, ge=1, le=500, description="Maximum number of entries to return"),
):
    """
    Returns the agent audit trail (newest first).
    Provides full transparency into every agent decision for reviewer inspection.
    """
    entries = store.get_all_audit()

    if session_id:
        entries = [e for e in entries if e.session_id == session_id]

    if escalated_only is True:
        entries = [e for e in entries if e.escalated]

    return entries[:limit]
