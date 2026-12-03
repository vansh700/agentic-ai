# System Architecture — Enterprise AI Operations Hub

**Phase:** Phase 1 — Architecture and Integration Plan  
**Date:** 2026-12-03  
**Umbrella Domain:** Enterprise Operations Automation

---

## 1. Overview (Plain-English Summary)

The **Enterprise AI Operations Hub** brings two separate AI agent applications together into **one unified website** while keeping the two agents completely independent under the hood:

1. **Agent 1 — Expense Processing & Compliance Agent** (adapted from *Smart Expense Receipt Parser*):
   - Accepts single or bulk receipt uploads, extracts structured line-item data (via Vision AI when configured, or a clearly labeled Demo/Mock mode), validates math and image confidence, categorizes expenses into 7 company categories, runs deterministic compliance and duplicate checks, and produces an approval recommendation (`AUTO_APPROVE`, `NEEDS_REVIEW`, or `REJECT`) with human review support.
2. **Agent 2 — IT Support & Employee Assistance Agent** (adapted from *Veridian IT Support Agent*):
   - Accepts natural-language IT questions, retrieves authoritative company policies (`KB-01` to `KB-10`, `ASSET-01`), existing employee requests, and active tickets, uses Gemini Flash (or a fixed policy-grounded deterministic fallback) to return one of 7 controlled decisions, cites exact policy IDs, creates prototype support tickets when needed, escalates security threats immediately, and logs every decision to an audit trail.

Rather than merging both agents into one giant prompt or running complicated microservices, we use **one React + Vite frontend** talking to **one FastAPI API gateway** on port `8000`. The gateway routes `/api/expense/*` to Agent 1, `/api/it/*` to Agent 2, and `/api/platform/*` to lightweight read-only platform health and cross-agent overview endpoints.

---

## 2. High-Level Architecture Diagram

```mermaid
flowchart TD
    User(["Employee / Finance Reviewer / Panel"]) --> UI["Unified React 19 + Vite Frontend (:5173)"]

    subgraph Frontend_Shell ["Unified UI Navigation (9 Views)"]
        UI --> NavOverview["Overview Dashboard"]
        UI --> NavExpAgent["Expense Processing Agent"]
        UI --> NavExpReview["Expense Review & Approvals"]
        UI --> NavAnalytics["Analytics & Reports"]
        UI --> NavITAgent["IT Support Agent"]
        UI --> NavTickets["IT Ticket Management"]
        UI --> NavKB["Knowledge Base"]
        UI --> NavAudit["Agent Activity / Audit Logs"]
        UI --> NavHealth["System Health"]
    end

    UI -->|"/api/* (Vite Proxy -> :8000)"| Gateway["Unified FastAPI Gateway (hub/backend, :8000)"]

    subgraph Gateway_Routing ["Unified Gateway Routing"]
        Gateway -->|"/api/platform/*"| PlatformSvc["Platform Service (Health, Overview, Read-Only Feed)"]
        Gateway -->|"/api/expense/*"| ExpRouter["Agent 1 Router (expense_agent)"]
        Gateway -->|"/api/it/*"| ITRouter["Agent 2 Router (veridian_agent)"]
    end

    subgraph Agent_1 ["Agent 1: Expense Processing & Compliance"]
        ExpRouter --> OCR["OCR / Vision Adapter (Gemini / Claude / Labelled Demo)"]
        OCR --> Val["Validator (Completeness, <80% Confidence, Math)"]
        Val --> Cat["Categorizer (7 PRD Categories)"]
        Cat --> AuditEng["Policy & Anomaly Audit Engine"]
        AuditEng --> ExpDB[("SQLite: hub/data/expenses.db")]
    end

    subgraph Agent_2 ["Agent 2: Veridian IT Support & Assistance"]
        ITRouter --> Retr["Multi-Signal Retriever"]
        Retr --> Prompt["Strict Grounding Prompt & 7 Decision Gates"]
        Prompt --> LLM["Gemini Flash / Fixed Deterministic Fallback"]
        LLM --> TktSvc["Ticket & Audit Service"]
        TktSvc --> KBJson[("Authoritative JSON (KB, Requests, Seed Tickets)")]
        TktSvc --> ITDB[("SQLite Runtime: hub/data/veridian_runtime.db")]
    end

    PlatformSvc -.->|"Read-Only Summary"| ExpDB
    PlatformSvc -.->|"Read-Only Summary"| ITDB
```

---

## 3. How Existing Services Are Mounted & Reused

Both original repositories define their Python package as `app/`. Importing both directly in one Python process would cause a module name collision (`sys.modules['app']`).

To **reuse existing code without duplicating business logic** and **keep all original tests working**:
1. Both original packages keep their files in place and convert internal imports (`from app.X`) to **relative imports** (`from .X` / `from ..X`) in Phase 2.
2. The unified backend (`hub/backend/`) loads:
   - `Agentic_AI_Project-main/app` as the `expense_agent` package
   - `Agentic_AI_Second_Project-main/backend/app` as the `veridian_agent` package
3. The Unified FastAPI Gateway mounts dedicated routers for each agent under clean URL prefixes:
   - `/api/expense/*` → Agent 1 endpoints
   - `/api/it/*` → Agent 2 endpoints
   - `/api/platform/*` → Shared platform health, overview metrics, and read-only combined audit view
4. Standalone backward compatibility: Both original projects can still be tested independently with their original `pytest` and test scripts.

---

## 4. Agent Independence & Data Separation

| Concern | Agent 1 (Expense Processing) | Agent 2 (Veridian IT Support) |
|---|---|---|
| **Service Package** | `expense_agent` (`Agentic_AI_Project-main/app`) | `veridian_agent` (`Agentic_AI_Second_Project-main/backend/app`) |
| **Tools / Modules** | `ocr_adapter`, `validator`, `categorizer`, `audit_engine`, `db` | `retriever`, `prompt`, `orchestrator`, `data_store` |
| **AI / Logic Split** | AI Vision extracts text/fields; deterministic Python validates math, categorizes, and enforces limits | Deterministic Python retrieves KB/tickets; Gemini proposes JSON decision; backend validates enum & executes ticket/audit writes |
| **Primary Storage** | `hub/data/expenses.db` (`receipts`, `receipt_items`, `expense_audit_logs`) | Authoritative read-only JSONs (`knowledge_base.json`, `employee_requests.json`, `tickets.json`) + `hub/data/veridian_runtime.db` (`runtime_tickets`, `it_audit_logs`) |
| **Cross-Agent Access** | **Forbidden** — cannot read or modify IT tickets or KB | **Forbidden** — cannot read or modify expense receipts or approvals |
| **Safe UI Handoff** | N/A | When `KB-08` (Expense Software) is triggered, UI offers a safe navigation button to open the Expense Processing Agent tab (no shared data mutation) |

---

## 5. Unified Frontend Architecture (`hub/frontend/`)

Built with **React 19 + Vite**, upgrading and unifying the Veridian React UI design system to support all 9 required views:

1. **Overview Dashboard**: Live status cards for both agents, real counts from both stores (zero fabricated KPIs), and quick-start buttons for live demo flows.
2. **Expense Processing Agent**: Single receipt upload (JPG/PNG/PDF handling), realistic sample receipt triggers (clean vs. problematic), bulk upload batch processor, extraction source badge (`Live AI Vision` vs `Demo Fallback Mode`), confidence warning, automated policy check breakdown, and itemized table.
3. **Expense Review / Approvals**: Dedicated queue for `NEEDS_REVIEW` and `REJECTED` receipts with human reviewer actions (`Approve with Justification`, `Confirm Rejection`, `Request Resubmission`) persisted to SQLite. Clearly states that recommendations are not completed payments.
4. **IT Support Agent**: Natural-language employee chat, employee persona switcher, 8 quick demo scenario cards, real-time Decision HUD, interactive clickable policy citations (`KB-01`–`KB-10`, `ASSET-01`), security escalation alert banner, and transcript export.
5. **IT Ticket Management**: Live active + historical ticket desk with working Title-Case status filters, ticket inspection modal, and prototype ticket status update support.
6. **Knowledge Base**: Searchable, category-filterable policy explorer for all 11 Veridian policies plus configurable Expense Agent policy rules (`$50` meal limit, `$150` daily general limit, `$1,000` CFO threshold, prohibited items) clearly labeled as Demo Policies.
7. **Analytics & Reports**: Real SQLite-backed expense totals, approval/anomaly rates, category & department charts/bars, plus real IT ticket/decision distributions (no hardcoded `"2 min"` or `"98.0%"` claims).
8. **Agent Activity / Audit Logs**: Combined platform activity feed with agent filter (`All` / `Expense Agent` / `IT Support Agent`), raw JSON inspector, and export.
9. **System Health**: Real-time backend health, database status for both isolated stores, LLM/OCR key configuration status (without exposing secrets), and pipeline observability.

---

## 6. Environment Configuration

A single unified `.env` at the project root (documented in [.env.example](file:///c:/Users/Vansh/OneDrive/Desktop/New%20folder%20(2)/.env.example)) configures both agents:
- **AI Keys:** Supports `GEMINI_API_KEY` and `LLM_API_KEY` interchangeably for Gemini (`LLM_MODEL=gemini-flash-latest`), plus optional `ANTHROPIC_API_KEY` / `ANTHROPIC_WORKSPACE_ID` for Agent 1 Claude Vision fallback.
- **No-Key / Fallback Behavior:** When keys are absent or unavailable, both agents remain 100% functional using clearly labeled **Demo / Deterministic Fallback Mode**, never claiming fallback output is live AI inference.
- **Server:** `BACKEND_HOST=127.0.0.1`, `BACKEND_PORT=8000`, `FRONTEND_PORT=5173`.
- **Storage Paths:** `EXPENSE_DB_PATH=hub/data/expenses.db`, `VERIDIAN_RUNTIME_DB_PATH=hub/data/veridian_runtime.db`.
