# Test Results — Baseline (Phase 0)

**Date:** 2026-12-03  
**Environment:** Windows, Python `3.10.11`, Node `v24.16.0`, npm `10.5.2`, no `.env` / API keys configured.

---

## 1. Project 1 — Smart Expense Receipt Parser (`Agentic_AI_Project-main`)

### 1.1 Automated Pytest Suite
- **Command:** `.\.venv\Scripts\python.exe -m pytest -v`
- **Result:** **23 PASSED, 0 FAILED** in `6.88s`
- **Breakdown:**
  - `tests/test_audit_engine.py`: 5/5 passed
  - `tests/test_benchmark.py`: 1/1 passed
  - `tests/test_bulk_and_analytics.py`: 4/4 passed
  - `tests/test_db.py`: 4/4 passed
  - `tests/test_parse.py`: 3/3 passed (executed against `_mock_extract()` fallback; created `expenses.db` in project root)
  - `tests/test_validation_categorization.py`: 6/6 passed

### 1.2 Benchmark Suite (`benchmark.py`)
- **Command:** `.\.venv\Scripts\python.exe -c "import json; from benchmark import run_benchmark, print_benchmark_table; r=run_benchmark(); print_benchmark_table(r); print(json.dumps(r))"`
- **Dataset:** 100 synthetic receipts (70 clean, 30 anomalous/violations)
- **Results:**
  - Average Latency: `0.0001 s` (Target `< 2.00 s`) — **PASS**
  - p95 Latency: `0.0001 s` (Target `< 2.00 s`) — **PASS**
  - Categorization Accuracy: `98.0%` (Target `>= 95.0%`) — **PASS**
  - False Positive Rate: `0.0%` (Target `< 5.0%`) — **PASS**
  - Policy Violation Catch: `100.0%` (Target `100.0%`) — **PASS**
  - Anomaly Detection Rate: `100.0%` (Target `100.0%`) — **PASS**

### 1.3 Live Server Startup Probe
- **Command:** `uvicorn app.main:app --host 127.0.0.1 --port 8011`
- `GET /` → `200 OK` (`text/html; charset=utf-8`)
- `GET /api/analytics/dashboard` → `200 OK`

---

## 2. Project 2 — Veridian IT Support Agent (`Agentic_AI_Second_Project-main`)

### 2.1 Data Integrity Validation (`tests/validate_data.py`)
- **Command:** `.\backend\.venv\Scripts\python.exe tests\validate_data.py`
- **Result:** **49 PASSED, 0 FAILED, 0 WARNINGS**
- Verified 11 KB policies (`KB-01`–`KB-10`, `ASSET-01`), 15 employee requests (`REQ-01`–`REQ-15`), 8 tickets (`TKT-001`–`TKT-008`: 6 active, 2 closed), cross-references, `.gitignore`, and `.env.example`.

### 2.2 REST API Endpoints (`tests/test_api_endpoints.py`)
- **Command:** `.\backend\.venv\Scripts\python.exe tests\test_api_endpoints.py`
- **Result:** **14 PASSED, 0 FAILED**
- Verified `/`, `/api/health`, `/api/knowledge-base`, `/api/knowledge-base/KB-01`, `/api/knowledge-base/ASSET-01`, 404 handling, `/api/requests`, `/api/requests/REQ-01`, status filtering, `/api/tickets`, `/api/tickets/TKT-001`, `POST /api/tickets` (created `TKT-009` in memory), `/api/audit`, and `POST /api/chat` empty-message 422 validation.

### 2.3 All 15 Employee Request Scenarios (`tests/test_all_15_requests.py`)
- **Command:** `.\backend\.venv\Scripts\python.exe tests\test_all_15_requests.py`
- **Result:** **29 PASSED, 3 FAILED** (executed without `LLM_API_KEY`, so every request fell back to `_generate_policy_grounded_fallback()`):
  - **Failure 1 (`REQ-02`, Guest Wi-Fi):** Retrieval returned `['KB-07', 'KB-08', 'KB-02']`, but fallback checked `KB-02` before `KB-07` and returned VPN renewal instructions instead of Guest Wi-Fi kiosk instructions.
  - **Failure 2 (`REQ-15`, Vague Request):** Retrieval matched `KB-10` and returned Deepak Rao's active ticket `TKT-005`, causing fallback step 1 to return `RESOLVE_DIRECTLY` instead of `REQUEST_MORE_INFORMATION`.
  - **Failure 3 (Fresh Phishing Scenario):** Retrieval matched `KB-09` and returned Anjali Singh's active ticket `TKT-006`, causing fallback step 1 to return `RESOLVE_DIRECTLY` instead of `SECURITY_ESCALATION`.
  - **Additional Qualitative Issues Observed in Fallback Output:** `REQ-06` (Meera Iyer) returned Aditi Sharma's `TKT-002`; `REQ-10` (Kavya Reddy admin access) returned `KB-07` Guest Wi-Fi; `REQ-12` (Pooja Sharma) returned `TKT-009` (created by `REQ-03` Karan Mehta).

### 2.4 Frontend Lint & Build (`frontend/`)
- **Command:** `npm run lint` (`oxlint`) → **0 errors, 4 warnings** (`react(set-state-in-effect)` in `KnowledgeExplorer.jsx`, `TicketDesk.jsx`, `SystemHealth.jsx`, `AuditViewer.jsx`).
- **Command:** `npm run build` (`vite build`) → **PASS** (`27 modules transformed`, built in `614ms`).

### 2.5 Live Server Startup Probe
- **Command:** `uvicorn app.main:app --host 127.0.0.1 --port 8012`
- `GET /api/health` → `200 OK` (`{"status":"ok","version":"0.1.0","environment":"development","data_loaded":{"knowledge_base":11,"employee_requests":15,"tickets":8,"audit_entries":0},...}`).

---

## Phase 2 — Unified Application Shell Verification (2026-12-03)

- **Unified Frontend Lint (`hub/frontend`, `npm run lint`):** **PASS** — `0 warnings, 0 errors` (17 files checked).
- **Unified Frontend Build (`hub/frontend`, `npm run build`):** **PASS** — `30 modules transformed`, built in `480ms`.
- **Unified Gateway Smoke Tests (`hub/backend`, `pytest -v`):** **3 / 3 PASSED** (`2.18s`):
  - `test_platform_health_and_overview` — PASSED
  - `test_expense_agent_gateway_routes` — PASSED
  - `test_it_support_agent_gateway_routes` — PASSED
- **Live Server Startup Probe (`uvicorn app.main:app --port 8000`):**
  - `GET /` → `200 OK` (`text/html`)
  - `GET /api/platform/health` → `200 OK`
  - `GET /api/it/knowledge-base` → `200 OK`
  - `GET /api/expense/analytics/dashboard` → `200 OK`
- **Original Regression Check:**
  - Project 1 (`Agentic_AI_Project-main`, `pytest -q`): **23 / 23 PASSED**
  - Project 2 (`Agentic_AI_Second_Project-main`, `validate_data.py` & `test_api_endpoints.py`): **49 / 49 PASSED** and **14 / 14 PASSED**

---

## Phase 3 — Agent Functionality & Upgrades Verification (2026-12-03)

- **Hub Backend Suite (`hub/backend`, `pytest -v`):** **6 / 6 PASSED** (`1.65s`):
  - `test_platform_health_and_overview` — PASSED
  - `test_expense_agent_gateway_routes` — PASSED
  - `test_it_support_agent_gateway_routes` — PASSED
  - `test_expense_sample_scenarios_and_human_review` — PASSED (clean vs. problematic rejection, human approval override preserving original AI recommendation, audit log & policy endpoints)
  - `test_expense_file_validation_and_pdf_handling` — PASSED (rejects unsupported `.txt` & corrupt `.pdf` with 400; processes valid `%PDF-1.4` in demo fallback)
  - `test_it_fallback_grounding_ticket_update_and_persistence` — PASSED (Karan lockout `KB-01`, fresh phishing `SECURITY_ESCALATION`, Guest Wi-Fi `KB-07`, `PATCH /api/it/tickets/{id}`, and reload persistence from `veridian_runtime.db`)
- **Hub Frontend (`hub/frontend`):**
  - `npm run lint` (`oxlint`): **0 warnings, 0 errors** (17 files)
  - `npm run build` (`vite build`): **PASS** (`30 modules`, `271ms`)
- **Original Suites After Phase 3 Edits:**
  - Project 1 (`Agentic_AI_Project-main`, `pytest -q`): **23 / 23 PASSED**
  - Project 2 `validate_data.py`: **49 / 49 PASSED**
  - Project 2 `test_api_endpoints.py`: **14 / 14 PASSED**
  - Project 2 `test_all_15_requests.py`: **32 / 32 PASSED** (0 failures; fixed all 3 Phase 0 fallback failures)

---

## Phase 4 — Testing & Hardening Verification (2026-12-03)

- **Hub Backend Full Suite (`hub/backend`, `pytest -v`):** **10 / 10 PASSED** (`3.19s`):
  - `test_gateway_smoke.py`: 3/3 PASSED
  - `test_phase3_upgrades.py`: 3/3 PASSED
  - `test_phase4_hardening.py`: 4/4 PASSED (`test_invalid_inputs_across_both_agents`, `test_api_failure_resilience_and_no_secret_exposure`, `test_duplicate_detection_bulk_mixed_and_measured_analytics`, `test_cross_agent_data_isolation`)
- **Live HTTP End-to-End Check (`uvicorn` on `:8000` + `httpx`):** **PASS (`LIVE_HTTP_E2E_OK`)**
- **Hub Frontend (`hub/frontend`):**
  - `npm run lint` (`oxlint`): **0 warnings, 0 errors** (17 files)
  - `npm run build` (`vite build`): **PASS** (`30 modules`, `252ms`)
- **Original Project Suites (Post-Phase 4 Hardening):**
  - Project 1 `pytest -q`: **23 / 23 PASSED** (`0.85s`)
  - Project 2 `validate_data.py`: **49 / 49 PASSED**
  - Project 2 `test_api_endpoints.py`: **14 / 14 PASSED**
  - Project 2 `test_all_15_requests.py`: **32 / 32 PASSED**

---

## Phase 5 — Final Pre-Demo Verification (2026-12-03)

- **Live Demo Scenarios Script (`uvicorn` `:8000` + `hub/samples/*.png`):** **PASS (`ALL_LIVE_DEMO_SCENARIOS_VERIFIED`)**
  - Verified `/` HTML UI, `/api/platform/health`, `/api/platform/overview`, clean receipt PNG upload, flagged receipt + human approval override, mixed bulk batch + analytics, IT Guest Wi-Fi (`KB-07`), IT Password Lockout (`KB-01`) + ticket resolution (`PATCH`), IT Phishing (`SECURITY_ESCALATION`), and combined `/api/platform/audit`.
- **Unified Hub Backend (`hub/backend`, `pytest -v`):** **10 / 10 PASSED** (`1.93s`)
- **Unified Hub Frontend (`hub/frontend`):** `oxlint` **0 warnings, 0 errors**; `vite build` **PASS** (`30 modules`, `234ms`)
- **Original Project 1 (`Agentic_AI_Project-main`, `pytest -q`):** **23 / 23 PASSED** (`0.88s`)
- **Original Project 2 (`Agentic_AI_Second_Project-main`):**
  - `tests/validate_data.py`: **49 / 49 PASSED**
  - `tests/test_api_endpoints.py`: **14 / 14 PASSED**
  - `tests/test_all_15_requests.py`: **32 / 32 PASSED**
