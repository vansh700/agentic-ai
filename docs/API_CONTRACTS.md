# API Contracts — Enterprise AI Operations Hub

**Phase:** Phase 1 — Architecture and Integration Plan  
**Base URL (Local Dev):** `http://127.0.0.1:8000` (proxied via Vite at `/api/*`)

All existing agent fields and contracts are preserved. Namespaced prefixes (`/api/expense/*`, `/api/it/*`, `/api/platform/*`) prevent route collisions between the two independent agents.

---

## 1. Platform Gateway Endpoints (`/api/platform/*`)

### `GET /api/platform/health`
Returns overall gateway status and independent health/configuration status of both agents (never exposes API key values).
```json
{
  "status": "ok",
  "service": "Enterprise AI Operations Hub",
  "version": "1.0.0",
  "environment": "development",
  "timestamp": "2026-12-03T08:00:00Z",
  "agents": {
    "expense": {
      "status": "ok",
      "dbPath": "hub/data/expenses.db",
      "receiptCount": 0,
      "ocrMode": "demo_fallback",
      "geminiConfigured": false,
      "anthropicConfigured": false
    },
    "it_support": {
      "status": "ok",
      "llmMode": "deterministic_fallback",
      "llmModel": "gemini-flash-latest",
      "llmConfigured": false,
      "data_loaded": {
        "knowledge_base": 11,
        "employee_requests": 15,
        "tickets": 8,
        "audit_entries": 0
      }
    }
  }
}
```

### `GET /api/platform/overview`
Read-only summary of real counts from both isolated stores (zero fabricated metrics).
```json
{
  "expense": {
    "totalReceipts": 0,
    "pendingReviewCount": 0,
    "approvedCount": 0,
    "rejectedCount": 0,
    "totalSpend": 0.0
  },
  "it_support": {
    "totalTickets": 8,
    "activeTickets": 6,
    "escalatedTickets": 2,
    "kbPoliciesCount": 11,
    "auditEventsCount": 0
  }
}
```

### `GET /api/platform/audit?agent=all|expense|it_support&limit=100`
Read-only combined chronological feed merging Expense audit records and Veridian IT audit records for the unified Activity Viewer.

---

## 2. Agent 1 — Expense Processing & Compliance (`/api/expense/*`)

### `POST /api/expense/parse-receipt`
- **Content-Type:** `multipart/form-data`
- **Fields:**
  - `employeeId` (string, required)
  - `departmentId` (string, required)
  - `image` (file, required — JPG, PNG, PDF)
  - `sampleType` (optional string, e.g. `"clean"` | `"problematic"` for deterministic sample demo runs)
- **Response (`200 OK`):** Preserves `ParseResponse` and adds transparent provenance & disclaimer fields:
```json
{
  "receiptId": "rcpt_a1b2c3d4",
  "extractionSource": "mock_demo",
  "isMock": true,
  "extractionNote": "Demo fallback used (no Vision API key configured). Not live OCR.",
  "processingTimeMs": 1.42,
  "paymentDisclaimer": "Approval recommendation only — no real reimbursement or payment transaction is executed.",
  "extraction": {
    "vendor": "Chipotle",
    "amount": 12.99,
    "currency": "USD",
    "date": "2026-09-15",
    "time": "12:30 PM",
    "itemsCount": 3,
    "items": [
      {"name": "Burrito Bowl", "quantity": 1, "price": 8.99},
      {"name": "Drink", "quantity": 1, "price": 2.99},
      {"name": "Tax", "quantity": 1, "price": 0.99}
    ],
    "paymentMethod": "Credit Card",
    "category": "Meals & Entertainment",
    "confidence": 0.97
  },
  "categorization": {
    "category": "Meals & Entertainment",
    "confidence": 0.95,
    "reasoning": "Vendor 'Chipotle' strongly matches Meals & Entertainment profile"
  },
  "compliance": {
    "status": "APPROVED",
    "policyChecks": [],
    "anomalies": []
  },
  "approval": {
    "recommendation": "AUTO_APPROVE",
    "reason": "Within policy limits and passed all automated checks",
    "requiredApproval": null,
    "alternativeAction": null
  }
}
```
- **Error Responses:**
  - `400 Bad Request`: Empty file, unsupported file type, or unreadable/corrupt image/PDF (never silently fakes success).
  - `413 Payload Too Large`: File > 10 MB.

### `POST /api/expense/receipts/bulk`
- **Content-Type:** `multipart/form-data`
- **Fields:** `employeeId`, `departmentId`, `receipts[]` (multiple files, up to 50)
- **Response (`200 OK`):** `BulkUploadResponse` (`batchId`, `processed`, `approved`, `flagged`, `totalAmount`, `processingTime`, `results[]`).

### `GET /api/expense/analytics/dashboard`
- **Response (`200 OK`):** `AnalyticsDashboardResponse` (`summary`, `trends`, `flagged[]`).
- **Upgrades in Phase 3:**
  - `summary.averageProcessingMs` computed from actual recorded processing times (replacing hardcoded `"2 min"` claim).
  - Real counts for `totalReceipts`, `todayExpenses`, `thisMonthExpenses`, `approvalRate`, `anomalyRate`.

### `GET /api/expense/receipts`
- **Query:** `limit` (1..500, default 100), `status` (optional filter)

### `GET /api/expense/receipts/{receipt_id}`
- **Response (`200 OK` / `404`):** Full stored receipt record including `parsed_response`, `human_review`, and audit trail.

### `GET /api/expense/receipts/employee/{employee_id}`
- **Query:** `limit` (1..200, default 50)

### `POST /api/expense/receipts/{receipt_id}/review` *(New in Phase 3)*
Allows a human reviewer (Manager / CFO / Finance) to approve, reject, or request resubmission for a flagged receipt, preserving the original AI extraction intact.
- **Request JSON:**
```json
{
  "action": "APPROVE",
  "reviewer": "Finance Manager",
  "notes": "Approved business meal with client justification."
}
```
  (`action`: `"APPROVE" | "REJECT" | "REQUEST_RESUBMISSION"`)
- **Response (`200 OK`):** Updated receipt compliance/approval status + new `expense_audit_logs` entry.

### `GET /api/expense/policies` *(New in Phase 3)*
Returns the configurable demo policy thresholds used by Agent 1 (clearly labeled `isDemoPolicy: true`): daily meal limit (`$50`), general limit (`$150`), CFO threshold (`$1,000`), low-confidence threshold (`80%`), prohibited keywords, and supported categories.

### `GET /api/expense/audit` *(New in Phase 3)*
Returns Agent 1 execution and human-review audit events from `expenses.db`.

---

## 3. Agent 2 — Veridian IT Support & Employee Assistance (`/api/it/*`)

### `POST /api/it/chat`
- **Request JSON:** `ChatRequest` (`message`, `employee_id`, `employee_name`, `session_id`, `conversation_history[]`)
- **Response (`200 OK`):** Preserves `ChatResponse` (`session_id`, `response`, `intent`, `decision`, `sources[]`, `ticket_created`, `ticket_id`, `escalated`, `escalation_reason`, `audit_id`) plus optional transparency metadata:
  - `mode`: `"llm_gemini" | "deterministic_fallback"`
  - `simulatedActionNote`: `"Prototype ticket & escalation — no external ITSM or email system connected."`
- **Errors:** `422 Unprocessable Entity` on empty/whitespace message.

### `GET /api/it/knowledge-base`
- **Query:** `category`, `search`
- **Response (`200 OK`):** List of all 11 `KnowledgeBaseEntry` items (`KB-01` to `KB-10`, `ASSET-01`).

### `GET /api/it/knowledge-base/{kb_id}`
- **Response (`200 OK` / `404`):** Single `KnowledgeBaseEntry`.

### `GET /api/it/requests` & `GET /api/it/requests/{request_id}`
- **Query:** `employee`, `category`, `status`
- **Response (`200 OK` / `404`):** 15 supplied `EmployeeRequest` records (`REQ-01` to `REQ-15`).

### `GET /api/it/tickets` & `GET /api/it/tickets/{ticket_id}` & `POST /api/it/tickets`
- Preserves existing `Ticket` and `TicketCreate` contracts (including `409 Conflict` duplicate active ticket guard).

### `PATCH /api/it/tickets/{ticket_id}` *(New in Phase 3)*
Updates prototype ticket status (`Open`, `In Progress`, `Resolved`, `Escalated to Security`, etc.) and appends an IT audit log entry.

### `GET /api/it/audit`
- **Query:** `session_id`, `escalated_only`, `limit`
- **Response (`200 OK`):** Chronological list of `AuditEntry` records (persisted across restarts in Phase 3).

### `GET /api/it/health`
- **Response (`200 OK`):** `HealthResponse` (`status`, `version`, `environment`, `data_loaded`, `timestamp`).
