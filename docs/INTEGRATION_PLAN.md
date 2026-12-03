# Integration & Migration Plan — Enterprise AI Operations Hub

**Phase:** Phase 1 — Architecture and Integration Plan  
**Branch:** `integration` (branched from clean `main` baseline)

---

## 1. Migration & Integration Strategy

Our goal is to integrate both existing agents into **one working web application** without rewriting working business logic or breaking original tests.

### Guiding Principles
1. **Zero Business-Logic Duplication**: The unified backend imports the actual modules from `Agentic_AI_Project-main/app` and `Agentic_AI_Second_Project-main/backend/app`.
2. **Preserve Standalone Tests**: Converting internal imports (`from app.X`) to relative imports (`from .X` / `from ..X`) keeps both standalone test suites (`pytest` and `tests/*.py`) passing while allowing both packages to live inside one FastAPI process under distinct aliases (`expense_agent` and `veridian_agent`).
3. **Strict Data Isolation**:
   - Agent 1 uses `hub/data/expenses.db` (configured via `EXPENSE_DB_PATH`).
   - Agent 2 uses its supplied read-only JSON files plus `hub/data/veridian_runtime.db` (configured via `VERIDIAN_RUNTIME_DB_PATH`) for runtime tickets and audit logs.
   - Neither agent imports, queries, or mutates the other agent's store.
4. **Unified UI Built on React 19 + Vite**:
   - We reuse and expand `Agentic_AI_Second_Project-main/frontend` into `hub/frontend/` (leaving the original folder untouched as baseline).
   - We replace `"APEX OPERATIONS AI"` branding with **Enterprise AI Operations Hub** and add the 9 navigation views covering both agents cleanly.

---

## 2. Target Directory Layout (Built in Phases 2–3)

```
New folder (2)/
├── .env.example                       # Unified environment template
├── .gitignore                         # Protects .env, .venv, node_modules, *.db, *.zip
├── readme.md                          # Master project instructions
├── docs/                              # Living documentation suite
├── Agentic_AI_Project-main/           # Agent 1 source (minimal targeted relative-import & upgrade edits)
├── Agentic_AI_Second_Project-main/    # Agent 2 source (minimal targeted relative-import & fallback fixes)
└── hub/                               # Unified Integration Layer (New)
    ├── data/                          # Runtime SQLite files (gitignored)
    │   ├── expenses.db
    │   └── veridian_runtime.db
    ├── backend/
    │   ├── requirements.txt           # Unified Python dependencies
    │   ├── app/
    │   │   ├── __init__.py
    │   │   ├── loader.py              # Registers expense_agent & veridian_agent safely
    │   │   ├── config.py              # Unified settings & env key bridge
    │   │   ├── main.py                # Unified FastAPI Gateway (:8000)
    │   │   └── routes/
    │   │       ├── platform.py        # /api/platform/health, /overview, /audit
    │   │       ├── expense.py         # /api/expense/* wrapper/router
    │   │       └── it_support.py      # /api/it/* wrapper/router
    │   └── tests/                     # Unified gateway & cross-isolation tests
    └── frontend/                      # Unified React 19 + Vite App (:5173)
        ├── vite.config.js             # Proxies /api -> http://127.0.0.1:8000
        └── src/
            ├── api/                   # client.js, expenseApi.js, itApi.js, platformApi.js
            ├── components/            # Shared shell, modals, badges, ErrorBoundary
            └── pages/                 # 9 unified views
```

---

## 3. Detailed Phase Execution Plan

### Phase 2 — Unified Application Shell
1. **Backend Import Hygiene**: Make targeted edits to convert `from app.` → relative imports in `Agentic_AI_Project-main/app/` and `Agentic_AI_Second_Project-main/backend/app/`, and verify both original test suites still pass 100%.
2. **Unified Backend Gateway (`hub/backend`)**:
   - Create unified `.venv` and `hub/backend/requirements.txt`.
   - Implement `loader.py` to mount `expense_agent` and `veridian_agent` cleanly without `sys.modules['app']` conflict.
   - Implement `hub/backend/app/main.py` with CORS, global safe error handler, `/api/platform/health`, `/api/platform/overview`, `/api/expense/*`, and `/api/it/*`.
3. **Unified Frontend Shell (`hub/frontend`)**:
   - Scaffold React 19 + Vite app with responsive sidebar/top navigation for all 9 views:
     1. Overview Dashboard
     2. Expense Processing Agent
     3. Expense Review / Approvals
     4. IT Support Agent
     5. IT Ticket Management
     6. Knowledge Base
     7. Analytics & Reports
     8. Agent Activity / Audit Logs
     9. System Health
   - Connect every view to its real FastAPI gateway endpoint.

### Phase 3 — Agent Functionality & Upgrades
- **Agent 1 (Expense Processing) Upgrades**:
  - Return explicit `extractionSource` (`gemini_vision` | `claude_vision` | `mock_demo`), `isMock`, `extractionNote`, `processingTimeMs`, and `paymentDisclaimer`.
  - Fix mock ID collision (`rcpt_demo_<uuid>` instead of overwriting `rcpt_demo_001`).
  - Fix `loadSampleReceipt()` to generate real valid PNG/receipt sample inputs (clean receipt vs. problematic alcohol/over-limit receipt) instead of fake text disguised as `.jpg`.
  - Add clean PDF handling (extract text/bytes or convert/validate clearly; return `400` on invalid/corrupt files instead of silently faking success).
  - Add `POST /api/expense/receipts/{receipt_id}/review` for human Manager/CFO approval or rejection, preserving original extraction fields and recording an Expense audit entry.
  - Add `GET /api/expense/policies` and `GET /api/expense/audit`.
  - Replace hardcoded `"2 min"` approval time and `"98.0%"` header badge with real computed DB metrics or explicitly labeled benchmark notes.
- **Agent 2 (Veridian IT Support) Upgrades**:
  - Fix `retriever.py` + `orchestrator.py` fallback bugs:
    1. Only match active tickets in step 1 when the ticket belongs to the requesting employee (or explicit ticket ID mentioned).
    2. Always run Security Escalation (`KB-09`) check *before* generic ticket or KB matching.
    3. Fix fallback priority (`KB-07` Guest Wi-Fi before `KB-02` VPN; avoid generic `"access"` matching `KB-07` for admin access).
  - Persist newly created runtime tickets (`TKT-009+`) and IT audit entries in `hub/data/veridian_runtime.db` so they survive server restarts.
  - Add `PATCH /api/it/tickets/{ticket_id}` for updating prototype ticket status.
  - Fix frontend mismatches (`knowledge_base` key in `SystemHealth`, case-insensitive status checks in `TicketDesk`, Veridian/Operations Hub branding).
  - Add safe UI navigation link on `KB-08` (Expense Software) responses to jump to the Expense Processing Agent tab without sharing data.

### Phase 4 — Testing & Hardening
- Re-run all original tests (`Agentic_AI_Project-main` pytest + `Agentic_AI_Second_Project-main` scripts).
- Add comprehensive `hub/backend/tests/` integration suite testing:
  - `/api/platform/health` and `/api/platform/overview`
  - Agent 1 single upload, invalid file rejection, duplicate detection, bulk upload, human review persistence
  - Agent 2 all 15 `REQ-*` scenarios in fallback mode (verifying 0 failures!), security escalation, duplicate ticket prevention, ticket status updates, and restart persistence
  - Cross-agent data isolation (Agent 1 actions never mutate Agent 2 DB/tickets and vice versa)
- Verify `hub/frontend` `oxlint` and `vite build`.

### Phase 5 — Live Demo & Documentation
- Finalize `USER_GUIDE.md`, `DEMO_SCRIPT.md`, `PRESENTATION_GUIDE.md`, `KNOWN_LIMITATIONS.md`, and `TEST_RESULTS.md`.
- Prepare realistic sample receipt images (normal + flagged/problematic) and rehearse the full 2-agent live demonstration end-to-end.

---

## 4. Rollback Plan

- The original archives (`Agentic_AI_Project-main.zip` and `Agentic_AI_Second_Project-main.zip`) remain untouched in the workspace root.
- Git branch `main` holds the clean Phase 0 baseline before any code edits.
- All integration work happens on `integration` in small, reviewable commits per phase. Any regression can be reverted per file or rolled back to `main`.
