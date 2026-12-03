# Integration Assessment — Enterprise AI Operations Hub

**Phase:** Phase 0 — Discovery and Baseline  
**Date:** 2026-12-03  
**Target Product:** Enterprise AI Operations Hub (combining Agent 1: Smart Expense Receipt Parser & Agent 2: Veridian IT Support Agent)

---

## 1. Executive Summary

We inspected both existing repositories in full without modifying any application code, installed their dependencies in isolated environments, and ran all baseline test suites and startup checks.

- **Project 1 (`Agentic_AI_Project-main`)** — **Smart Expense Receipt Parser Agent**: A FastAPI + SQLite + Vanilla HTML/CSS/JS prototype. All **23 pytest unit/integration/benchmark tests pass** in baseline mode (using mock extraction because no API key is configured). However, live inspection revealed important gaps: PDF uploads are not handled in code despite UI labels, mock vs. real OCR is not clearly distinguished in responses, mock mode reuses a single `rcpt_demo_001` ID, there is no human approval/rejection action endpoint, and `averageApprovalTime` (`"2 min"`) and header accuracy (`98.0%`) are hardcoded in the UI/API.
- **Project 2 (`Agentic_AI_Second_Project-main`)** — **Veridian IT Support Agent**: A FastAPI + in-memory JSON DataStore + React 19 / Vite application. Data validation (**49/49**) and REST endpoint tests (**14/14**) pass, and the React frontend builds cleanly (`oxlint`: 0 errors, `vite build`: 27 modules). However, running the 15-request scenario suite without `LLM_API_KEY` (triggering the deterministic fallback engine) resulted in **29 passed / 3 failed** and revealed cross-employee ticket leakage and policy priority bugs in fallback mode. Additionally, the UI has minor branding/field-name mismatches with the backend.

Combining both projects into **one unified website** is very feasible using a **Modular Monolith / Unified FastAPI Gateway + Unified React/Vite Frontend**, keeping both agents logically independent and their data strictly separated.

---

## 2. Repository Inventory & Structure

### 2.1 Project 1: Smart Expense Receipt Parser (`Agentic_AI_Project-main/`)
| Path | Role | Notes |
|---|---|---|
| `app/main.py` | FastAPI app & routes | Mounts `/static`; defines duplicate `@app.get("/")` |
| `app/config.py` | `.env` loader | Reads `ANTHROPIC_API_KEY`, `ANTHROPIC_WORKSPACE_ID`, `GEMINI_API_KEY`, `OPENAI_API_KEY` |
| `app/schemas.py` | Pydantic models | `ParseResponse`, `BulkUploadResponse`, `AnalyticsDashboardResponse`, etc. |
| `app/ocr_adapter.py` | Vision / OCR layer | Tries Gemini (`gemini-3.6-flash`) → Claude (`claude-3-5-sonnet-20241022`) → `_mock_extract()` |
| `app/validator.py` | Data & math validator | Checks missing fields, `<0.80` confidence, item sum vs. total (`±$0.05`) |
| `app/categorizer.py` | Rule-based categorizer | Classifies into 7 PRD categories via vendor & item keywords |
| `app/audit_engine.py` | Compliance & anomaly engine | Meal limit (`$50`), general limit (`$150`), alcohol/luxury ban, duplicate check, CFO escalation (`>$1,000`) |
| `app/db.py` | SQLite persistence | Tables `receipts` & `receipt_items`; 24h duplicate query; analytics queries |
| `static/index.html`, `styles.css`, `app.js` | Vanilla JS Web UI | 4 tabs: Single Upload, Bulk Upload, Finance Dashboard, Receipt Explorer |
| `benchmark.py` | 100-receipt SLA benchmark | Measures latency, accuracy, false positives, policy compliance |
| `tests/*.py` | 6 pytest modules | 23 tests total (`test_parse`, `test_validation_categorization`, `test_audit_engine`, `test_db`, `test_bulk_and_analytics`, `test_benchmark`) |
| `PRD_Receipt_Parser.md`, `CONSTRAINTS.md`, `PROJECT.md`, `AI_Agent_Project_Rules.pdf` | Source-of-truth docs | Rules, metrics, and step-by-step workflow constraints |

### 2.2 Project 2: Veridian IT Support Agent (`Agentic_AI_Second_Project-main/`)
| Path | Role | Notes |
|---|---|---|
| `backend/app/main.py` | FastAPI app & CORS | Mounts routes at both `/api/*` and `/*` |
| `backend/app/config.py` | `pydantic-settings` config | `LLM_API_KEY`, `LLM_PROVIDER`, `LLM_MODEL` (`gemini-flash-latest`), `BACKEND_PORT` (`8001`) |
| `backend/app/data_store.py` | In-memory DataStore | Loads 3 JSON files; stores runtime tickets & audit logs in memory only |
| `backend/app/data/knowledge_base.json` | Authoritative policies | 11 policies (`KB-01` to `KB-10`, `ASSET-01`) |
| `backend/app/data/employee_requests.json` | Benchmark test cases | 15 employee requests (`REQ-01` to `REQ-15`) |
| `backend/app/data/tickets.json` | Seeded ticket queue | 8 tickets (`TKT-001` to `TKT-008`: 6 active, 2 closed) |
| `backend/app/models/schemas.py` | Pydantic models | `ChatRequest`, `AgentDecision`, `ChatResponse`, `Ticket`, `AuditEntry`, `HealthResponse` |
| `backend/app/agent/retriever.py` | Multi-signal retriever | Keyword, title/category, policy text, employee request & ticket lookup |
| `backend/app/agent/prompt.py` | Prompt & decision guide | Enforces 7 `VALID_DECISIONS` and strict source-of-truth grounding |
| `backend/app/agent/orchestrator.py` | Agent pipeline | `retrieve → prompt → Gemini → parse → ticket → audit` + deterministic fallback |
| `backend/app/routes/*.py` | REST routers | `health`, `chat`, `tickets`, `knowledge_base`, `requests`, `audit` |
| `frontend/src/App.jsx`, `api.js` | React 19 + Vite UI | Tabs: Agent Workspace, Ticket Desk, Policy Knowledge, Audit & Compliance, Telemetry & Health |
| `frontend/src/components/*.jsx` | UI components | `Navbar`, `ChatWorkspace`, `AgentHUD`, `TicketDesk`, `KnowledgeExplorer`, `AuditViewer`, `SystemHealth`, `KBModal`, `Icons` |
| `tests/*.py` | 3 Python test scripts | `validate_data.py`, `test_api_endpoints.py`, `test_all_15_requests.py` |
| `prd.md`, `docs/*.md` | Source-of-truth docs | Architecture, requirements, assumptions, process flow, test results |

---

## 3. Existing Endpoints & Dependencies

### 3.1 Project 1 Endpoints (Default Port `8000`)
| Method | Path | Purpose |
|---|---|---|
| `GET` | `/` | Serves `static/index.html` (duplicate `@app.get("/")` in `main.py` also defines JSON health) |
| `POST` | `/api/parse-receipt` | Multipart (`employeeId`, `departmentId`, `image`) → OCR, validate, categorize, audit, save |
| `POST` | `/api/receipts/bulk` | Multipart (`employeeId`, `departmentId`, `receipts[]`) → batch processing |
| `GET` | `/api/analytics/dashboard` | Summary KPIs, category/department/employee trends, flagged queue |
| `GET` | `/api/receipts` | List recent receipts (`limit`) |
| `GET` | `/api/receipts/{receipt_id}` | Get single receipt + full parsed JSON |
| `GET` | `/api/receipts/employee/{employee_id}` | Get receipt history for employee |
| `GET` | `/api/debug` | Diagnostic test for Gemini/Claude keys (exposes key prefix) |

### 3.2 Project 2 Endpoints (Default Port `8001` in `config.py`, `8000` in README)
*(Mounted under both `/api/*` and `/*`)*
| Method | Path | Purpose |
|---|---|---|
| `GET` | `/` | Root JSON metadata |
| `GET` | `/api/health` | Status, version, environment, record counts |
| `POST` | `/api/chat` | Main IT Support Agent pipeline |
| `GET` | `/api/knowledge-base` | List/filter/search 11 policies |
| `GET` | `/api/knowledge-base/{kb_id}` | Get single policy (`KB-01`, `ASSET-01`) |
| `GET` | `/api/requests` | List/filter 15 employee requests |
| `GET` | `/api/requests/{request_id}` | Get single request (`REQ-01`) |
| `GET` | `/api/tickets` | List/filter active & closed tickets |
| `GET` | `/api/tickets/{ticket_id}` | Get single ticket (`TKT-001`) |
| `POST` | `/api/tickets` | Create new prototype ticket (with duplicate check) |
| `GET` | `/api/audit` | List decision audit trail (`session_id`, `escalated_only`, `limit`) |

### 3.3 Key Dependencies
- **Runtime**: Python `3.10.11` (Windows Store installation on host; Project 1 docs targeted 3.11), Node.js `v24.16.0`, npm `10.5.2`, Git `2.49.0`.
- **Project 1 Python**: `fastapi`, `uvicorn`, `pytest`, `httpx`, `python-multipart`, `pillow`, `pytesseract`, `aiofiles`, `openai`, `python-dotenv`, `anthropic`, `google-generativeai`.
- **Project 2 Python**: `fastapi==0.115.5`, `uvicorn[standard]==0.32.1`, `pydantic==2.10.3`, `pydantic-settings==2.6.1`, `python-dotenv==1.0.1`, `httpx==0.28.1`, `google-genai>=1.0.0`.
- **Project 2 Frontend**: `react ^19.2.8`, `react-dom ^19.2.8`, `vite ^8.3.0`, `@vitejs/plugin-react ^6.1.1`, `oxlint ^1.81.0`.

---

## 4. Baseline Test Results Summary

*(Full output recorded in [TEST_RESULTS.md](file:///c:/Users/Vansh/OneDrive/Desktop/New%20folder%20(2)/docs/TEST_RESULTS.md))*

| Suite | Result | Key Observation |
|---|---|---|
| Project 1: `pytest -v` | **23 / 23 PASSED** | Ran against mock OCR fallback (`rcpt_demo_001`); created `expenses.db` side-effect in root |
| Project 1: `benchmark.py` | **PASS (100 receipts)** | 0.0001s avg latency, 98.0% categorization accuracy, 0.0% false positives, 100% policy catch |
| Project 1: Startup probe | **HTTP 200** | `/` and `/api/analytics/dashboard` respond cleanly |
| Project 2: `validate_data.py` | **49 / 49 PASSED** | All 11 KB, 15 requests, and 8 tickets valid and cross-referenced |
| Project 2: `test_api_endpoints.py` | **14 / 14 PASSED** | All REST routes verified via `TestClient` |
| Project 2: `test_all_15_requests.py` | **29 PASSED / 3 FAILED** | Ran in deterministic fallback mode (no `LLM_API_KEY`); exposed fallback bugs |
| Project 2: Frontend `oxlint` + `vite build` | **PASSED** | `oxlint`: 0 errors (4 warnings); `vite build`: 27 modules built cleanly |
| Project 2: Startup probe | **HTTP 200** | `/api/health` responds cleanly |

---

## 5. Identified Bugs, Gaps & Integration Risks

### 5.1 Project 1 Issues
1. **Mock vs. Real OCR Not Distinguished**: `_mock_extract()` silently triggers when API keys are missing OR when Gemini/Claude calls fail (e.g., `loadSampleReceipt()` in `static/app.js` sends plain text disguised as `.jpg`, which fails Pillow decoding). The response has no `extractionSource` (`"gemini" | "claude" | "mock_demo"`) or `isMock` flag.
2. **Mock ID Collision**: `_mock_extract()` always returns `"receiptId": "rcpt_demo_001"`, causing SQLite `INSERT OR REPLACE` to overwrite previous single mock uploads.
3. **PDF Support Missing in Backend**: UI `<input accept="...,application/pdf">` and PRD claim PDF support, but `PIL.Image.open()` cannot read PDFs.
4. **Deprecated SDK & Model Name**: Uses `google-generativeai` (`gemini-3.6-flash`), whereas Project 2 uses the newer `google-genai` SDK.
5. **Hardcoded / Fabricated Metrics**: `db.py` hardcodes `"averageApprovalTime": "2 min"`; `static/index.html` hardcodes `Accuracy: 98.0%` and `Avg Latency < 0.1s` rather than measured/labeled metrics.
6. **Missing Human Review Workflow**: Flagged receipts can only be viewed, not approved/rejected/overridden by a human reviewer via an API endpoint.
7. **No CORS & Duplicate `/` Route**: `app/main.py` lacks CORS middleware and defines `@app.get("/")` twice.
8. **Security Diagnostic Endpoint**: `/api/debug` returns key prefixes and runs live test calls on GET; should be removed or sanitized for production/demo safety.

### 5.2 Project 2 Issues
1. **Deterministic Fallback Engine Bugs** (when `LLM_API_KEY` is absent or rate-limited):
   - `retriever.py` returns other employees' tickets matching the retrieved KB policy when the caller has no ticket; `_generate_policy_grounded_fallback()` accepts *any* active ticket in step 1 without verifying employee match, hijacking `REQ-06`, `REQ-12`, `REQ-15`, and even `Fresh Phishing`!
   - `KB-02` (VPN) is checked before `KB-07` (Guest Wi-Fi) in fallback, causing `REQ-02` to return VPN instructions.
   - Generic `"access"` keyword matches `KB-07` for `REQ-10` (server admin access).
2. **Frontend–Backend Mismatches**:
   - `SystemHealth.jsx` reads `data_loaded.knowledge_base_entries` instead of `data_loaded.knowledge_base`.
   - `TicketDesk.jsx` compares uppercase `'OPEN'`, `'RESOLVED'`, `'ESCALATED'` against Title Case statuses in `tickets.json`.
   - Branding says `"APEX OPERATIONS AI"` / `"Apex Enterprises"` instead of `"Veridian"` / `"Enterprise AI Operations Hub"`.
   - Port defaults to `8001` in `config.py`/`api.js` vs `8000` in README.
3. **No Persistence for New Tickets / Audit Logs**: Runtime tickets (`TKT-009+`) and audit events live only in memory and reset on restart.
4. **No Ticket Status Update Action**: Tickets cannot be updated/resolved in the UI.

### 5.3 Cross-Project Conflicts & Risks
- **Port & Route Collisions**: Both apps expose `/api/*` and `/` on port 8000/8001. Mounting both under a unified gateway with namespaced prefixes (`/api/expense/*` and `/api/it/*`) prevents collisions.
- **Dependency Pinning Differences**: Project 1 unpinned (`fastapi 0.162.5`, `pydantic 2.14.4`, `google-generativeai`), Project 2 pinned (`fastapi==0.115.5`, `pydantic==2.10.3`, `google-genai`). Merging into one unified Python environment requires verifying compatible versions (e.g., `google-genai` + FastAPI/Pydantic v2).
- **Env Variable Naming**: Project 1 reads `GEMINI_API_KEY` / `ANTHROPIC_API_KEY`; Project 2 reads `LLM_API_KEY` / `LLM_PROVIDER` / `LLM_MODEL`. The unified config should support both gracefully without breaking either agent.
- **Data Isolation**: Agent 1's SQLite DB (`expenses.db`) and Agent 2's JSON/SQLite operational store must stay completely separate so neither agent can mutate the other's records.

---

## 6. Proposed Unified Architecture

We recommend the **simplest, cleanest local architecture** for a reliable live demo:

```
┌─────────────────────────────────────────────────────────────────────────┐
│             Enterprise AI Operations Hub (React 19 + Vite)              │
│  - Overview Dashboard (Real cross-agent status & quick launchers)       │
│  - Expense Processing Agent (Single upload, sample, bulk, explanations) │
│  - Expense Review & Approvals (Flagged queue + human approve/reject)    │
│  - Analytics & Reports (Real DB metrics, category/dept breakdowns)      │
│  - IT Support Agent (Veridian chat, scenario studio, Agent HUD)         │
│  - IT Ticket Management (Ticket Desk with working status filters)       │
│  - Knowledge Base (KB-01 to KB-10, ASSET-01 explorer & modal)           │
│  - Agent Activity / Audit Logs (Separate + unified read-only timeline)  │
│  - System Health (Backend, DB, LLM mode, per-agent health indicators)   │
└───────────────────────────────────┬─────────────────────────────────────┘
                                    │ HTTP / JSON (Vite proxy or CORS)
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│              Unified FastAPI Gateway (hub/backend/app/main.py)          │
│                                                                         │
│  ├── /api/platform/*  (Unified health, overview stats, activity feed)   │
│  ├── /api/expense/*   (Routes to Agent 1: Expense Processing Service)   │
│  └── /api/it/*        (Routes to Agent 2: Veridian IT Support Service)  │
└───────────────┬─────────────────────────────────────────┬───────────────┘
                │                                         │
                ▼                                         ▼
┌───────────────────────────────┐         ┌───────────────────────────────┐
│   Agent 1: Expense Service    │         │  Agent 2: Veridian IT Service │
│  - OCR Adapter (Gemini/Claude │         │  - Multi-Signal Retriever     │
│    + labelled Mock/Demo mode) │         │  - Prompt & Decision Gating   │
│  - Validator + Categorizer    │         │  - Orchestrator + Fixed       │
│  - Policy & Anomaly Audit     │         │    Fallback Engine            │
│  - SQLite: data/expenses.db   │         │  - Store: data/*.json +       │
│    (+ human review & audit)   │         │    data/veridian_runtime.db   │
└───────────────────────────────┘         └───────────────────────────────┘
```

**Why this architecture?**
1. **No unnecessary microservices**: One FastAPI process + one Vite/React frontend (or FastAPI serving built `dist/` for single-command demo).
2. **True agent independence**: Separate modules, tools, prompts, schemas, routes, and isolated databases.
3. **Preserves original code**: Existing business logic in `validator.py`, `categorizer.py`, `audit_engine.py`, `db.py`, `retriever.py`, `prompt.py`, and `orchestrator.py` is reused and targetedly upgraded rather than rewritten.

---

## 7. Five-Day Development Plan

- **Phase 0 — Discovery and Baseline (DONE - awaiting approval)**
  - Inspected both repositories, rules, PRDs, and tests; ran baseline tests and startup probes; documented findings.
- **Phase 1 — Architecture and Integration Plan (Day 1)**
  - Initialize Git baseline & `integration` branch; finalize `docs/ARCHITECTURE.md`, `docs/API_CONTRACTS.md`, `docs/INTEGRATION_PLAN.md`, and `docs/DECISIONS.md`.
- **Phase 2 — Unified Application Shell (Day 2)**
  - Create unified FastAPI gateway (`/api/platform/*`, `/api/expense/*`, `/api/it/*`) and unified React/Vite shell with all 9 navigation views, preserving existing functionality.
- **Phase 3 — Agent Functionality and Upgrades (Day 3)**
  - Agent 1: Distinguish live AI OCR vs. labelled Demo/Mock mode, generate unique demo IDs, add real sample receipt images + human review/approval endpoint, fix hardcoded metrics, handle PDFs cleanly (or document/add text+image extraction).
  - Agent 2: Fix deterministic fallback bugs (`KB-02` vs `KB-07`, cross-employee ticket leakage, `REQ-10`), persist runtime tickets/audit logs, fix UI status/health/branding mismatches.
- **Phase 4 — Testing and Hardening (Day 4)**
  - Run original tests + new unified integration tests (invalid inputs, missing API keys, duplicate receipts/tickets, persistence across restarts, cross-agent isolation); document in `docs/TEST_RESULTS.md`.
- **Phase 5 — Live Demo and Documentation (Day 5)**
  - Finalize `docs/USER_GUIDE.md`, `docs/DEMO_SCRIPT.md`, `docs/PRESENTATION_GUIDE.md`, and `docs/KNOWN_LIMITATIONS.md`; verify clean one-command startup and end-to-end live demo walkthrough.

---

## 8. Questions / Confirmations Needed Before Phase 1

Please confirm the following before we begin implementation:
1. **API Keys for Live Demo**: Will you supply a `GEMINI_API_KEY` / `LLM_API_KEY` (or `ANTHROPIC_API_KEY`) in a local `.env` file during the demo, or should both agents primarily rely on clearly-badged Demo/Fallback modes when keys are absent?
2. **PDF Receipts in Agent 1**: Both the PRD and UI list `JPG, PNG, PDF`, but `ocr_adapter.py` currently only supports Pillow image formats (`JPG/PNG`). Would you like us to add PDF support (e.g. via `pypdf` / `pymupdf` or Gemini PDF bytes) in Phase 3, or restrict/label PDF support as a known limitation?
3. **Agent-to-Agent Communication (`KB-08`)**: Should Agent 1 and Agent 2 remain 100% isolated (recommended per non-contamination rules), or would you like an explicit, read-only handoff (e.g., when IT Support handles an expense-system query under `KB-08`, providing a direct navigation link to the Expense Agent workspace)?
4. **Git Initialization**: May we initialize a local Git repository in the workspace root (with `.gitignore` protecting `.env`, `.venv`, `node_modules`, and `*.db`), commit the untouched baseline, and work on an `integration` branch?
5. **Unified Port**: Are you happy with running the unified FastAPI backend on port `8000` and the unified React/Vite frontend on port `5173` (with Vite `/api` proxy to `8000`)?
