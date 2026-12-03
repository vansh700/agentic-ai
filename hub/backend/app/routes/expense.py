"""Agent 1 (Expense Processing & Compliance) gateway routes mounted at /api/expense."""
from __future__ import annotations

import time
import uuid
from typing import List, Optional

from fastapi import APIRouter, File, Form, HTTPException, Query, UploadFile
from pydantic import BaseModel

from ..loader import import_expense
from ..services.expense_service import (
    apply_human_review,
    get_average_processing_ms,
    get_demo_policies,
    get_expense_audit_logs,
    process_receipt_for_hub,
)

expense_config = import_expense("config")
expense_db = import_expense("db")

router = APIRouter(prefix="/api/expense", tags=["Agent 1: Expense Processing"])


class ReviewRequest(BaseModel):
    action: str  # APPROVE | REJECT | REQUEST_RESUBMISSION
    reviewer: str = "Finance Manager"
    notes: Optional[str] = None


def _detect_ocr_mode() -> str:
    if expense_config.get_gemini_key():
        return "gemini_vision"
    if expense_config.get_anthropic_key():
        return "claude_vision"
    return "demo_fallback"


@router.get("/health")
def expense_health():
    receipts = expense_db.get_all_receipts(limit=500)
    ocr_mode = _detect_ocr_mode()
    return {
        "status": "ok",
        "agent": "Expense Processing & Compliance Agent",
        "dbPath": expense_db.get_db_path(),
        "receiptCount": len(receipts),
        "ocrMode": ocr_mode,
        "isDemoFallback": ocr_mode == "demo_fallback",
        "geminiConfigured": bool(expense_config.get_gemini_key()),
        "anthropicConfigured": bool(expense_config.get_anthropic_key()),
    }


@router.post("/parse-receipt")
async def parse_receipt(
    employeeId: str = Form(...),
    departmentId: str = Form(...),
    image: UploadFile = File(...),
    sampleType: Optional[str] = Form(default=None),
):
    """Upload a single receipt image/PDF (or sampleType) to extract, validate, audit, and persist."""
    image_bytes = await image.read()
    try:
        return process_receipt_for_hub(
            raw_bytes=image_bytes,
            filename=image.filename or "receipt.jpg",
            content_type=image.content_type,
            employee_id=employeeId.strip(),
            department_id=departmentId.strip(),
            sample_type=sampleType,
        )
    except ValueError as exc:
        msg = str(exc)
        status_code = 413 if "10 MB" in msg else 400
        raise HTTPException(status_code=status_code, detail=msg)


@router.post("/receipts/bulk")
async def bulk_parse_receipts(
    employeeId: str = Form(...),
    departmentId: str = Form("dept_general"),
    receipts: List[UploadFile] = File(...),
    sampleMode: Optional[str] = Form(default=None),
):
    """Batch process multiple receipt uploads."""
    if not receipts:
        raise HTTPException(status_code=400, detail="At least one receipt file is required.")
    if len(receipts) > 50:
        raise HTTPException(status_code=400, detail="Maximum 50 receipts allowed per batch.")

    start_time = time.time()
    batch_id = f"batch_{uuid.uuid4().hex[:8]}"

    results = []
    approved_count = 0
    flagged_count = 0
    total_amount = 0.0

    for idx, receipt_file in enumerate(receipts):
        file_bytes = await receipt_file.read()
        receipt_id = f"{batch_id}_{idx + 1:03d}"
        s_type = None
        if sampleMode == "mixed":
            s_type = ["clean", "problematic", "low_confidence"][idx % 3]
        try:
            item_dict = process_receipt_for_hub(
                raw_bytes=file_bytes,
                filename=receipt_file.filename or f"receipt_{idx + 1}.jpg",
                content_type=receipt_file.content_type,
                employee_id=employeeId.strip(),
                department_id=departmentId.strip(),
                sample_type=s_type,
                receipt_id_override=receipt_id,
            )
        except ValueError as exc:
            raise HTTPException(status_code=400, detail=f"File '{receipt_file.filename}': {exc}")

        results.append(item_dict)
        total_amount += float(item_dict["extraction"]["amount"])
        if (
            item_dict["approval"]["recommendation"] == "AUTO_APPROVE"
            and item_dict["compliance"]["status"] == "APPROVED"
        ):
            approved_count += 1
        else:
            flagged_count += 1

    duration = time.time() - start_time
    return {
        "batchId": batch_id,
        "processed": len(results),
        "approved": approved_count,
        "flagged": flagged_count,
        "totalAmount": round(total_amount, 2),
        "processingTime": f"{duration:.2f} seconds",
        "results": results,
    }


@router.get("/analytics/dashboard")
def analytics_dashboard():
    """Retrieve finance dashboard metrics, breakdowns, and flagged items."""
    summary_data = expense_db.get_analytics_summary()
    avg_ms = get_average_processing_ms()
    summary_data["averageProcessingMs"] = avg_ms
    summary_data["averageApprovalTime"] = (
        f"{avg_ms:.1f} ms (measured)" if avg_ms is not None else "N/A (no runs yet)"
    )

    trends_data = expense_db.get_analytics_trends()
    flagged_data = expense_db.get_flagged_receipts()
    return {
        "summary": summary_data,
        "trends": trends_data,
        "flagged": flagged_data,
    }


@router.get("/policies")
def list_expense_policies():
    """Return configurable demo expense compliance rules."""
    return get_demo_policies()


@router.get("/audit")
def list_expense_audit(limit: int = Query(100, ge=1, le=500)):
    """Return Agent 1 execution and human-review audit records."""
    return get_expense_audit_logs(limit=limit)


@router.get("/receipts")
def list_receipts(
    limit: int = Query(100, ge=1, le=500),
    status: Optional[str] = Query(default=None),
):
    rows = expense_db.get_all_receipts(limit=limit)
    if status:
        s_upper = status.upper()
        rows = [r for r in rows if (r.get("status") or "").upper() == s_upper]
    return rows


@router.get("/receipts/employee/{employee_id}")
def list_employee_receipts(employee_id: str, limit: int = Query(50, ge=1, le=200)):
    return expense_db.get_employee_history(employee_id, limit=limit)


@router.get("/receipts/{receipt_id}")
def fetch_receipt(receipt_id: str):
    receipt = expense_db.get_receipt(receipt_id)
    if not receipt:
        raise HTTPException(status_code=404, detail="Receipt not found")
    return receipt


@router.post("/receipts/{receipt_id}/review")
def review_receipt(receipt_id: str, payload: ReviewRequest):
    """Record a human reviewer's approval, rejection, or resubmission decision."""
    try:
        updated = apply_human_review(
            receipt_id=receipt_id,
            action=payload.action,
            reviewer=payload.reviewer,
            notes=payload.notes,
        )
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))

    if not updated:
        raise HTTPException(status_code=404, detail="Receipt not found")
    return updated
