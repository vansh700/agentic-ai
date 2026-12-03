# Final Presentation Guide — Enterprise AI Operations Hub

This guide prepares you to explain the project clearly in plain English during your evaluation panel.

---

## 1. Elevator Pitch (30 Seconds)
> "Enterprise teams lose time on two repetitive internal workflows: manually checking employee expense receipts for policy violations, and answering everyday IT support questions with accurate company policies. I integrated two separate AI agent projects into one unified website — **Enterprise AI Operations Hub**. Both agents share one clean dashboard, while keeping their AI logic, tools, policies, and databases completely independent."

---

## 2. Architecture Walkthrough (Simple English)
- **Frontend:** One React + Vite single-page web app with 9 clear modules (Overview, Expense Agent, Expense Review, IT Support Agent, IT Ticket Desk, Knowledge Base, Analytics, Audit Logs, and System Health).
- **Backend Gateway:** One Python FastAPI server (`hub/backend` on port `8000`) acting as a router:
  - `/api/expense/*` → calls **Agent 1** (`expense_agent`)
  - `/api/it/*` → calls **Agent 2** (`veridian_agent`)
  - `/api/platform/*` → provides read-only platform health, overview counts, and combined audit viewing.
- **Why keep them separate inside one backend?**
  - Finance expense records and IT security/support tickets must never mix.
  - Agent 1 uses `hub/data/expenses.db`; Agent 2 uses Veridian's authoritative JSON policies + `hub/data/veridian_runtime.db`.
  - Both original projects' code is reused directly via relative imports—no duplicated business logic and no fragile microservices.

---

## 3. Explaining Agent 1 (Expense Processing & Compliance)
- **Problem Solved:** Manual receipt checking, math verification, categorization, and catching policy violations (alcohol, daily limits, duplicate submissions) takes time and misses errors.
- **How It Works (5-Stage Pipeline):**
  1. **OCR / Extraction:** Vision AI (Gemini/Claude when keyed) or clearly badged Demo Fallback extracts vendor, total, date, line items, and confidence.
  2. **Validation:** Deterministic Python checks missing fields, `<80%` low-confidence images, and whether item prices add up to the total (`±$0.05`).
  3. **Categorization:** Classifies expenses into 7 categories (*Meals & Entertainment*, *Travel*, *Office Supplies*, *Equipment*, *Professional Development*, *Client Expenses*, *Other*).
  4. **Policy & Duplicate Audit:** Checks `$50` meal limit, `$150` general limit, `>$1,000` CFO threshold, prohibited items (alcohol/luxury), and 24-hour duplicate submissions.
  5. **Human Review:** Flagged/rejected receipts go to the Review Queue where a manager can approve, reject, or request resubmission while keeping the original AI decision in the audit log.
- **Technologies:** Python, FastAPI, Pydantic, Pillow, SQLite, Gemini/Claude Vision.
- **Honesty / Limitations:** Never executes real bank payouts; demo policy limits are configurable rules; without an API key it clearly displays a **Demo Fallback** badge rather than pretending to do live OCR.

---

## 4. Explaining Agent 2 (Veridian IT Support & Employee Assistance)
- **Problem Solved:** Employees waste time searching scattered IT policies or sending tickets to the wrong department, while generic chatbots hallucinate fake company rules or SLAs.
- **How It Works (Constrained Agentic Pipeline):**
  1. **Input Validation:** Rejects blank inputs (`422`).
  2. **Multi-Signal Retrieval:** Deterministic Python searches 11 Veridian policies (`KB-01`–`KB-10`, `ASSET-01`), 15 historical requests, and the employee's active tickets.
  3. **Prompt + Reasoning:** Sends *only* retrieved context to Gemini Flash (`temp=0.1`)—or uses our deterministic policy fallback if offline—requiring strict JSON output.
  4. **Decision Gating:** Backend validates that the decision is one of 7 controlled states (`RESOLVE_DIRECTLY`, `PROVIDE_INSTRUCTIONS`, `REQUEST_MORE_INFORMATION`, `ROUTE_TO_DEPARTMENT`, `CREATE_TICKET`, `ESCALATE_TO_HUMAN`, `SECURITY_ESCALATION`).
  5. **Side Effects & Audit:** Creates prototype tickets (`TKT-009+`) only when needed, triggers urgent security protocol (`KB-09`) for phishing, and saves every decision to SQLite audit logs.
- **Technologies:** Python, FastAPI, Pydantic, Google Gemini (`google-genai`), React 19, SQLite + JSON Knowledge Base.
- **Honesty / Limitations:** Ticket IDs are prototype-scoped (not connected to Jira/ServiceNow); security emails to `security@veridian-corp.example` are logged rather than sent over real SMTP.

---

## 5. Likely Panel Questions & Crisp Answers
1. **"Why didn't you just use one LLM prompt for both?"**
   - Expense auditing requires structured image extraction, line-item math reconciliation, and duplicate SQL queries; IT support requires policy retrieval, ticket state lookup, and strict 7-state escalation gating. Keeping them separate avoids prompt confusion and enforces data isolation.
2. **"What happens if your Gemini API key fails or has no internet during a demo?"**
   - Both agents automatically fall back to deterministic modes, clearly label the UI response as Demo/Fallback Mode (never faking live AI), and all 32 IT scenarios + Expense workflows continue working.
3. **"Did you fabricate any metrics or accuracy claims?"**
   - No. Dashboard analytics read live counts and measured processing latency (`ms`) from SQLite. Our `98.0%` categorization accuracy comes strictly from running the existing 100-receipt synthetic benchmark (`benchmark.py`), and we clearly distinguish that from real-world OCR.
4. **"How do you prevent hallucinations in IT Support?"**
   - The LLM never sees raw databases; the backend retrieves exact KB entries, forces JSON output constrained to 7 decision states, refuses to invent SLAs, and renders clickable source citations (`KB-XX`) so a reviewer can verify every claim.
