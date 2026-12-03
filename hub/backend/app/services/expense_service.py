"""Expense Agent orchestration helpers: PDF/Vision OCR provenance, sample demos, human review, and audit logging."""
from __future__ import annotations

import copy
import io
import json
import sqlite3
import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from PIL import Image

from ..loader import import_expense

expense_audit = import_expense("audit_engine")
expense_categorizer = import_expense("categorizer")
expense_config = import_expense("config")
expense_db = import_expense("db")
expense_ocr = import_expense("ocr_adapter")
expense_schemas = import_expense("schemas")
expense_validator = import_expense("validator")

ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".pdf"}
MAX_FILE_BYTES = 10 * 1024 * 1024  # 10 MB per PRD

_RECEIPT_PROMPT = (
    "You are a receipt parser AI. "
    "Extract structured data from the receipt image or PDF and return ONLY valid JSON "
    "with this exact schema — no markdown, no explanation, no extra text:\n"
    "{\n"
    '  "vendor": "<store or restaurant name>",\n'
    '  "amount": <total numeric amount as float>,\n'
    '  "currency": "<3-letter code, default USD>",\n'
    '  "date": "<YYYY-MM-DD or unknown>",\n'
    '  "time": "<HH:MM AM/PM or null>",\n'
    '  "itemsCount": <integer>,\n'
    '  "items": [{"name": "<item>", "quantity": <int>, "price": <float>}],\n'
    '  "paymentMethod": "<Cash|Credit Card|Debit Card|Other or null>",\n'
    '  "confidence": <0.0-1.0>\n'
    "}"
)


def init_expense_audit_table(db_path: Optional[str] = None) -> None:
    """Create the expense_audit_logs table inside expenses.db without altering original tables."""
    expense_db.init_db(db_path)
    with expense_db.get_connection(db_path) as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS expense_audit_logs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                audit_id TEXT UNIQUE NOT NULL,
                timestamp TEXT NOT NULL,
                action TEXT NOT NULL,
                receipt_id TEXT NOT NULL,
                employee_id TEXT,
                actor TEXT,
                decision TEXT,
                status TEXT,
                extraction_source TEXT,
                is_mock INTEGER DEFAULT 0,
                processing_ms REAL,
                notes TEXT,
                payload_json TEXT
            );
            """
        )
        conn.commit()


def log_expense_audit(
    *,
    action: str,
    receipt_id: str,
    employee_id: Optional[str],
    actor: str,
    decision: str,
    status: str,
    extraction_source: str,
    is_mock: bool,
    processing_ms: Optional[float] = None,
    notes: Optional[str] = None,
    payload: Optional[Dict[str, Any]] = None,
    db_path: Optional[str] = None,
) -> Dict[str, Any]:
    init_expense_audit_table(db_path)
    entry = {
        "audit_id": f"EXP-AUD-{uuid.uuid4().hex[:8].upper()}",
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "action": action,
        "receipt_id": receipt_id,
        "employee_id": employee_id,
        "actor": actor,
        "decision": decision,
        "status": status,
        "extraction_source": extraction_source,
        "is_mock": is_mock,
        "processing_ms": round(processing_ms, 2) if processing_ms is not None else None,
        "notes": notes,
        "payload": payload or {},
    }
    with expense_db.get_connection(db_path) as conn:
        conn.execute(
            """
            INSERT INTO expense_audit_logs (
                audit_id, timestamp, action, receipt_id, employee_id, actor,
                decision, status, extraction_source, is_mock, processing_ms, notes, payload_json
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                entry["audit_id"],
                entry["timestamp"],
                entry["action"],
                entry["receipt_id"],
                entry["employee_id"],
                entry["actor"],
                entry["decision"],
                entry["status"],
                entry["extraction_source"],
                1 if entry["is_mock"] else 0,
                entry["processing_ms"],
                entry["notes"],
                json.dumps(entry["payload"]),
            ),
        )
        conn.commit()
    return entry


def get_expense_audit_logs(limit: int = 100, db_path: Optional[str] = None) -> List[Dict[str, Any]]:
    init_expense_audit_table(db_path)
    with expense_db.get_connection(db_path) as conn:
        rows = conn.execute(
            """
            SELECT audit_id, timestamp, action, receipt_id, employee_id, actor,
                   decision, status, extraction_source, is_mock, processing_ms, notes, payload_json
            FROM expense_audit_logs
            ORDER BY id DESC
            LIMIT ?
            """,
            (limit,),
        ).fetchall()
    out = []
    for row in rows:
        item = dict(row)
        item["is_mock"] = bool(item["is_mock"])
        try:
            item["payload"] = json.loads(item.pop("payload_json") or "{}")
        except Exception:
            item["payload"] = {}
        out.append(item)
    return out


def get_average_processing_ms(db_path: Optional[str] = None) -> Optional[float]:
    init_expense_audit_table(db_path)
    with expense_db.get_connection(db_path) as conn:
        row = conn.execute(
            "SELECT AVG(processing_ms) FROM expense_audit_logs WHERE processing_ms IS NOT NULL"
        ).fetchone()
    val = row[0] if row else None
    return round(float(val), 2) if val is not None else None


def validate_uploaded_file(filename: str, content_type: Optional[str], raw_bytes: bytes) -> str:
    """Validate uploaded receipt file size, extension, and basic format integrity.

    Returns normalized media_type ('image/jpeg' | 'image/png' | 'application/pdf').
    Raises ValueError on invalid inputs.
    """
    if not raw_bytes:
        raise ValueError("Uploaded receipt file is empty.")
    if len(raw_bytes) > MAX_FILE_BYTES:
        raise ValueError("Receipt file exceeds maximum 10 MB limit.")

    fname = (filename or "").lower()
    ext = "." + fname.rsplit(".", 1)[-1] if "." in fname else ""
    ct = (content_type or "").lower()

    if ext and ext not in ALLOWED_EXTENSIONS:
        raise ValueError(f"Unsupported file type '{ext}'. Allowed formats: JPG, PNG, PDF.")

    is_pdf = ext == ".pdf" or ct == "application/pdf" or raw_bytes[:4] == b"%PDF"
    if is_pdf:
        if raw_bytes[:4] != b"%PDF":
            raise ValueError("Invalid PDF receipt file (missing %PDF header).")
        return "application/pdf"

    try:
        with Image.open(io.BytesIO(raw_bytes)) as img:
            img.verify()
            fmt = (img.format or "").upper()
    except Exception:
        raise ValueError("Invalid or corrupted image file. Please upload a valid JPG, PNG, or PDF receipt.")

    if fmt == "PNG":
        return "image/png"
    if fmt in ("JPEG", "JPG", "WEBP"):
        return "image/jpeg"
    raise ValueError(f"Unsupported image format '{fmt}'. Allowed formats: JPG, PNG, PDF.")


def _build_demo_extraction(sample_type: str) -> Dict[str, Any]:
    """Deterministic demo receipt payloads (always flagged isMock=True)."""
    if sample_type == "problematic":
        return {
            "vendor": "Downtown Steakhouse & Bar",
            "amount": 85.00,
            "currency": "USD",
            "date": datetime.now(timezone.utc).strftime("%Y-%m-%d"),
            "time": "08:45 PM",
            "itemsCount": 2,
            "items": [
                {"name": "Ribeye Steak Dinner", "quantity": 1, "price": 55.00},
                {"name": "Cabernet Red Wine Glass", "quantity": 1, "price": 30.00},
            ],
            "paymentMethod": "Credit Card",
            "confidence": 0.94,
        }
    if sample_type == "low_confidence":
        return {
            "vendor": "Corner Cafe",
            "amount": 18.50,
            "currency": "USD",
            "date": datetime.now(timezone.utc).strftime("%Y-%m-%d"),
            "time": "09:15 AM",
            "itemsCount": 2,
            "items": [
                {"name": "Coffee Latte", "quantity": 1, "price": 5.50},
                {"name": "Breakfast Bagel", "quantity": 1, "price": 13.00},
            ],
            "paymentMethod": "Credit Card",
            "confidence": 0.62,
        }
    return {
        "vendor": "Chipotle",
        "amount": 12.99,
        "currency": "USD",
        "date": datetime.now(timezone.utc).strftime("%Y-%m-%d"),
        "time": "12:30 PM",
        "itemsCount": 3,
        "items": [
            {"name": "Burrito Bowl", "quantity": 1, "price": 8.99},
            {"name": "Drink", "quantity": 1, "price": 2.99},
            {"name": "Tax", "quantity": 1, "price": 1.01},
        ],
        "paymentMethod": "Credit Card",
        "confidence": 0.97,
    }


def _extract_with_gemini(raw_bytes: bytes, media_type: str, api_key: str) -> Dict[str, Any]:
    """Extract receipt fields from image or PDF using google-genai."""
    from google import genai
    from google.genai import types as genai_types

    if media_type != "application/pdf":
        # Verify valid image bytes before calling API
        with Image.open(io.BytesIO(raw_bytes)) as img:
            img.verify()

    client = genai.Client(api_key=api_key)
    model_name = "gemini-flash-latest"
    response = client.models.generate_content(
        model=model_name,
        contents=[
            genai_types.Part.from_bytes(data=raw_bytes, mime_type=media_type),
            _RECEIPT_PROMPT,
        ],
        config=genai_types.GenerateContentConfig(
            response_mime_type="application/json",
            temperature=0.1,
        ),
    )
    raw_text = (response.text or "").strip()
    if raw_text.startswith("```"):
        lines = raw_text.split("\n")
        raw_text = "\n".join(lines[1:-1] if lines[-1].strip() == "```" else lines[1:])

    extracted = json.loads(raw_text)
    extracted.setdefault("currency", "USD")
    extracted.setdefault("time", None)
    extracted.setdefault("items", [])
    extracted.setdefault("itemsCount", len(extracted["items"]))
    extracted.setdefault("paymentMethod", None)
    extracted.setdefault("confidence", 0.90)
    return extracted


def process_receipt_for_hub(
    *,
    raw_bytes: bytes,
    filename: str,
    content_type: Optional[str],
    employee_id: str,
    department_id: str,
    sample_type: Optional[str] = None,
    receipt_id_override: Optional[str] = None,
) -> Dict[str, Any]:
    """Full Agent 1 pipeline with explicit OCR vs. demo provenance and audit logging."""
    import time

    t0 = time.perf_counter()

    if sample_type:
        media_type = "image/png"
        extraction_data = _build_demo_extraction(sample_type)
        is_mock = True
        extraction_source = "mock_demo"
        extraction_note = (
            f"Demo sample scenario ('{sample_type}') executed. This is simulated sample data, not live OCR."
        )
    else:
        media_type = validate_uploaded_file(filename, content_type, raw_bytes)
        gemini_key = expense_config.get_gemini_key()
        anthropic_key = expense_config.get_anthropic_key()

        extraction_data = None
        is_mock = False
        extraction_source = "mock_demo"
        extraction_note = ""

        if gemini_key:
            try:
                extraction_data = _extract_with_gemini(raw_bytes, media_type, gemini_key)
                extraction_source = "gemini_vision"
                extraction_note = f"Extracted live from {media_type} via Gemini Vision."
            except Exception as exc:
                extraction_note = f"Gemini Vision unavailable ({exc}); fell back to Demo Fallback Mode."
        elif anthropic_key and media_type != "application/pdf":
            try:
                claude_res = expense_ocr._claude_extract(raw_bytes, anthropic_key)
                extraction_data = claude_res["extraction"]
                extraction_source = "claude_vision"
                extraction_note = "Extracted live via Claude Vision."
            except Exception as exc:
                extraction_note = f"Claude Vision unavailable ({exc}); fell back to Demo Fallback Mode."

        if extraction_data is None:
            is_mock = True
            extraction_source = "mock_demo"
            extraction_data = _build_demo_extraction("clean")
            if not extraction_note:
                extraction_note = (
                    "Demo fallback mode active (no Vision API key configured). "
                    "Sample extraction data is shown, not live OCR."
                )

    receipt_id = receipt_id_override or (
        f"rcpt_demo_{uuid.uuid4().hex[:8]}" if is_mock else f"rcpt_{uuid.uuid4().hex[:8]}"
    )

    cat = expense_categorizer.categorize_expense(
        vendor=extraction_data.get("vendor", ""),
        items=extraction_data.get("items", []),
    )
    extraction_data["category"] = cat.category
    val = expense_validator.validate_extraction(extraction_data)

    vendor = extraction_data.get("vendor", "")
    amount = float(extraction_data.get("amount", 0.0) or 0.0)
    receipt_date = extraction_data.get("date")
    duplicate = expense_db.check_duplicate_receipt(
        employee_id=employee_id,
        vendor=vendor,
        amount=amount,
        receipt_date=receipt_date,
    )
    dup_info = (
        f"Matches prior submission {duplicate['receipt_id']} (${duplicate['amount']:.2f}) on {duplicate['date']}"
        if duplicate
        else None
    )

    compliance, approval = expense_audit.audit_expense(
        extraction=extraction_data,
        categorization=cat,
        validation=val,
        is_duplicate=bool(duplicate),
        duplicate_info=dup_info,
    )

    elapsed_ms = round((time.perf_counter() - t0) * 1000.0, 2)
    payload: Dict[str, Any] = {
        "receiptId": receipt_id,
        "extraction": expense_schemas.Extraction(**extraction_data).model_dump(),
        "categorization": cat.model_dump(),
        "compliance": compliance.model_dump(),
        "approval": approval.model_dump(),
        "extractionSource": extraction_source,
        "isMock": is_mock,
        "extractionNote": extraction_note,
        "processingTimeMs": elapsed_ms,
        "paymentDisclaimer": (
            "Approval recommendation only — no real reimbursement or payment transaction is performed."
        ),
    }

    expense_db.save_receipt(payload, employee_id, department_id)
    log_expense_audit(
        action="PARSE_RECEIPT",
        receipt_id=receipt_id,
        employee_id=employee_id,
        actor=employee_id,
        decision=approval.recommendation,
        status=compliance.status,
        extraction_source=extraction_source,
        is_mock=is_mock,
        processing_ms=elapsed_ms,
        notes=approval.reason,
        payload={"vendor": vendor, "amount": amount, "category": cat.category},
    )
    return payload


def apply_human_review(
    *,
    receipt_id: str,
    action: str,
    reviewer: str,
    notes: Optional[str] = None,
    db_path: Optional[str] = None,
) -> Optional[Dict[str, Any]]:
    """Apply a human reviewer decision while preserving original AI extraction intact."""
    existing = expense_db.get_receipt(receipt_id, db_path=db_path)
    if not existing:
        return None

    action_upper = action.strip().upper()
    mapping = {
        "APPROVE": ("APPROVED", "HUMAN_APPROVED"),
        "REJECT": ("REJECTED", "HUMAN_REJECTED"),
        "REQUEST_RESUBMISSION": ("NEEDS_REVIEW", "RESUBMISSION_REQUESTED"),
    }
    if action_upper not in mapping:
        raise ValueError("Action must be one of: APPROVE, REJECT, REQUEST_RESUBMISSION.")

    new_status, new_rec = mapping[action_upper]
    parsed = existing.get("parsed_response") or {}
    if "original_approval" not in parsed:
        parsed["original_approval"] = copy.deepcopy(parsed.get("approval"))
    if "original_compliance" not in parsed:
        parsed["original_compliance"] = copy.deepcopy(parsed.get("compliance"))

    review_record = {
        "action": action_upper,
        "reviewer": reviewer.strip() or "Finance Reviewer",
        "notes": (notes or "").strip(),
        "reviewedAt": datetime.now(timezone.utc).isoformat(),
    }
    parsed["human_review"] = review_record
    if isinstance(parsed.get("compliance"), dict):
        parsed["compliance"]["status"] = new_status
    if isinstance(parsed.get("approval"), dict):
        parsed["approval"]["recommendation"] = new_rec
        if review_record["notes"]:
            parsed["approval"]["reason"] = (
                f"[{review_record['reviewer']} - {action_upper}] {review_record['notes']}"
            )

    with expense_db.get_connection(db_path) as conn:
        conn.execute(
            """
            UPDATE receipts
            SET status = ?, recommendation = ?, raw_json = ?
            WHERE receipt_id = ?
            """,
            (new_status, new_rec, json.dumps(parsed), receipt_id),
        )
        conn.commit()

    log_expense_audit(
        action="HUMAN_REVIEW",
        receipt_id=receipt_id,
        employee_id=existing.get("employee_id"),
        actor=review_record["reviewer"],
        decision=new_rec,
        status=new_status,
        extraction_source=parsed.get("extractionSource", "unknown"),
        is_mock=bool(parsed.get("isMock", False)),
        notes=review_record["notes"] or f"Reviewer executed {action_upper}",
        payload=review_record,
        db_path=db_path,
    )
    return expense_db.get_receipt(receipt_id, db_path=db_path)


def get_demo_policies() -> Dict[str, Any]:
    """Return Agent 1 configurable policy rules, explicitly marked as demo policy."""
    return {
        "isDemoPolicy": True,
        "policyNote": "Configurable prototype/demo expense rules enforced deterministically by audit_engine.py.",
        "dailyMealLimit": expense_audit.DAILY_MEAL_LIMIT,
        "dailyGeneralLimit": expense_audit.DAILY_GENERAL_LIMIT,
        "cfoApprovalThreshold": expense_audit.CFO_APPROVAL_THRESHOLD,
        "lowConfidenceThreshold": 0.80,
        "itemMathTolerance": 0.05,
        "duplicateWindowHours": 24,
        "prohibitedItems": expense_audit.PROHIBITED_ITEMS,
        "categories": list(expense_categorizer.CATEGORY_RULES.keys()) + ["Other"],
    }
