"""Agent 1 (Expense Processing & Compliance) gateway routes mounted at /api/expense."""
from __future__ import annotations

import time
import uuid
from typing import List, Optional

from fastapi import APIRouter, File, Form, HTTPException, Query, UploadFile

from ..loader import import_expense

expense_main = import_expense("main")
expense_db = import_expense("db")
expense_schemas = import_expense("schemas")
expense_config = import_expense("config")

router = APIRouter(prefix="/api/expense", tags=["Agent 1: Expense Processing"])


def _detect_ocr_mode() -> tuple[bool, str, str]:
    """Return (is_mock_expected, extraction_source, extraction_note)."""
    if expense_config.get_gemini_key():
        return False, "gemini_vision", "Gemini Vision key configured."
    if expense_config.get_anthropic_key():
        return False, "claude_vision", "Claude Vision key configured."
    return (
        True,
        "mock_demo",
        "Demo fallback mode active (no Vision API key configured). Sample extraction data is shown, not live OCR.",
    )


def _enrich_parse_payload(raw_dict: dict, elapsed_ms: float, is_mock: bool, source: str, note: str) -> dict:
    raw_dict["extractionSource"] = source
    raw_dict["isMock"] = is_mock
    raw_dict["extractionNote"] = note
    raw_dict["processingTimeMs"] = round(elapsed_ms, 2)
    raw_dict["paymentDisclaimer"] = (
        "Approval recommendation only — no real reimbursement or payment transaction is performed."
    )
    return raw_dict


@router.get("/health")
def expense_health():
    receipts = expense_db.get_all_receipts(limit=500)
    is_mock, ocr_mode, _ = _detect_ocr_mode()
    return {
        "status": "ok",
        "agent": "Expense Processing & Compliance Agent",
        "dbPath": expense_db.get_db_path(),
        "receiptCount": len(receipts),
        "ocrMode": ocr_mode,
        "isDemoFallback": is_mock,
        "geminiConfigured": bool(expense_config.get_gemini_key()),
        "anthropicConfigured": bool(expense_config.get_anthropic_key()),
    }


@router.post("/parse-receipt")
async def parse_receipt(
    employeeId: str = Form(...),
    departmentId: str = Form(...),
    image: UploadFile = File(...),
):
    """Upload a single receipt image to extract, validate, categorize, audit, and persist."""
    image_bytes = await image.read()
    if not image_bytes:
        raise HTTPException(status_code=400, detail="Uploaded receipt file is empty.")

    t0 = time.perf_counter()
    is_mock, source, note = _detect_ocr_mode()
    resp = expense_main.process_single_receipt(image_bytes, employeeId, departmentId)
    elapsed_ms = (time.perf_counter() - t0) * 1000.0

    # If a key was set but Vision failed silently into _mock_extract(), mark it honestly
    payload = resp.model_dump()
    if payload.get("receiptId") == "rcpt_demo_001":
        is_mock = True
        source = "mock_demo"
        note = "Demo fallback extraction returned (live Vision OCR did not run or fell back)."

    return _enrich_parse_payload(payload, elapsed_ms, is_mock, source, note)


@router.post("/receipts/bulk")
async def bulk_parse_receipts(
    employeeId: str = Form(...),
    departmentId: str = Form("dept_general"),
    receipts: List[UploadFile] = File(...),
):
    """Batch process multiple receipt uploads."""
    if not receipts:
        raise HTTPException(status_code=400, detail="At least one receipt file is required.")

    start_time = time.time()
    batch_id = f"batch_{uuid.uuid4().hex[:8]}"
    is_mock, source, note = _detect_ocr_mode()

    results = []
    approved_count = 0
    flagged_count = 0
    total_amount = 0.0

    for idx, receipt_file in enumerate(receipts):
        file_bytes = await receipt_file.read()
        if not file_bytes:
            continue
        receipt_id = f"{batch_id}_{idx + 1:03d}"
        t0 = time.perf_counter()
        parse_resp = expense_main.process_single_receipt(
            image_bytes=file_bytes,
            employee_id=employeeId,
            department_id=departmentId,
            receipt_id_override=receipt_id,
        )
        elapsed_ms = (time.perf_counter() - t0) * 1000.0
        item_dict = _enrich_parse_payload(parse_resp.model_dump(), elapsed_ms, is_mock, source, note)
        results.append(item_dict)

        amt = parse_resp.extraction.amount
        total_amount += amt
        if parse_resp.approval.recommendation == "AUTO_APPROVE" and parse_resp.compliance.status == "APPROVED":
            approved_count += 1
        else:
            flagged_count += 1

    if not results:
        raise HTTPException(status_code=400, detail="All uploaded receipt files were empty.")

    duration = time.time() - start_time
    return {
        "batchId": batch_id,
        "processed": len(results),
        "approved": approved_count,
        "flagged": flagged_count,
        "totalAmount": round(total_amount, 2),
        "processingTime": f"{duration:.2f} seconds",
        "extractionSource": source,
        "isMock": is_mock,
        "results": results,
    }


@router.get("/analytics/dashboard")
def analytics_dashboard():
    """Retrieve finance dashboard metrics, breakdowns, and flagged items."""
    summary_data = expense_db.get_analytics_summary()
    trends_data = expense_db.get_analytics_trends()
    flagged_data = expense_db.get_flagged_receipts()
    return {
        "summary": summary_data,
        "trends": trends_data,
        "flagged": flagged_data,
    }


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
