# User Guide — Enterprise AI Operations Hub

Welcome to the **Enterprise AI Operations Hub**, one unified web application combining two independent AI agents:
1. **Agent 1 — Expense Processing & Compliance Agent** (Finance & Operations)
2. **Agent 2 — Veridian IT Support & Employee Assistance Agent** (IT & Security)

---

## 1. Prerequisites & Environment Setup

- **Python:** 3.10+ (tested on Python 3.10.11)
- **Node.js:** 18+ (tested on Node v24.16.0, npm 10.5.2)
- **Optional API Keys (for Live Vision OCR & Live Gemini Chat):**
  Copy `.env.example` to `.env` in the project root and set:
  ```ini
  GEMINI_API_KEY=your_gemini_api_key_here
  LLM_API_KEY=your_gemini_api_key_here
  ```
  > **No API Key?** Both agents still run cleanly in **Demo / Deterministic Fallback Mode**, clearly badged in the UI so reviewers always know when simulated/deterministic mode is active.

---

## 2. Clean Startup Instructions

### Option A — Single-Server Mode (Recommended for Live Demo)
The FastAPI gateway automatically serves the built React UI (`hub/frontend/dist`) on port `8000`:

```powershell
# From the project root:
cd hub\backend
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```
Open your browser to: **`http://127.0.0.1:8000`**
- Interactive API Docs (Swagger): **`http://127.0.0.1:8000/docs`**

### Option B — Developer Mode (Hot-Reload Frontend + Backend)
Terminal 1 (Backend on `:8000`):
```powershell
cd hub\backend
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```
Terminal 2 (Frontend on `:5173`, proxies `/api/*` → `:8000`):
```powershell
cd hub\frontend
npm run dev
```
Open your browser to: **`http://localhost:5173`**

*(If setting up from scratch on a new machine, run `python -m venv .venv && .\.venv\Scripts\pip install -r requirements.txt` inside `hub\backend`, and `npm install && npm run build` inside `hub\frontend`.)*

---

## 3. Using the 9 Navigation Views

1. **Overview Dashboard:** Shows live counts from both isolated agent stores (stored receipts, pending reviews, active/escalated IT tickets) and quick-launch buttons.
2. **Expense Processing Agent (Agent 1):**
   - **Single Receipt:** Upload a `.jpg`, `.png`, or `.pdf` receipt (or try `hub/samples/receipt_clean_chipotle.png`), or click the **Demo: Clean ($12.99)**, **Demo: Flagged ($85 + Wine)**, or **Demo: Low Confidence** buttons.
   - **Bulk Batch Upload:** Select multiple receipt files or click **Simulate 3-Receipt Demo Batch** to see batch totals and duplicate/policy flagging.
3. **Expense Review / Approvals:** Filter `Needs Review`, `Rejected`, or `All History`, click **Inspect** on any receipt, and record a human **Approve**, **Request Resubmission**, or **Confirm Rejection** decision.
4. **IT Support Agent (Agent 2):** Type any IT question or click one of the 8 quick-test scenarios (e.g., *Password Lockout*, *Phishing Threat*, *Guest Wi-Fi*, *Expense Login*). View the Decision HUD, clickable policy sources (`KB-01`–`KB-10`, `ASSET-01`), and generated prototype tickets.
5. **IT Ticket Management:** Search/filter tickets (`ALL`, `ACTIVE`, `ESCALATED`, `RESOLVED`), click **Inspect**, and update prototype ticket status or notes.
6. **Knowledge Base:** Search all 11 Veridian IT policies and inspect Agent 1's demo expense compliance thresholds (`$50` meal limit, `$150` general limit, `$1,000` CFO threshold, prohibited items).
7. **Analytics & Reports:** Inspect real database-backed expense spend by category/department, measured processing time, and IT ticket distribution.
8. **Agent Activity / Audit Logs:** Filter combined audit records across both agents (`All`, `Expense Agent`, `IT Support Agent`), inspect raw JSON, or export to JSON.
9. **System Health:** Check live gateway latency, AI/fallback mode status, and isolated database status.

---

## 4. Running Automated Tests

```powershell
# Unified Hub Backend Suite (10 tests)
cd hub\backend
.\.venv\Scripts\python.exe -m pytest -v

# Unified Hub Frontend Lint & Build
cd ..\frontend
npm run lint
npm run build

# Original Project 1 Suite (23 tests)
cd ..\..\Agentic_AI_Project-main
.\.venv\Scripts\python.exe -m pytest -v

# Original Project 2 Suites (49 data + 14 API + 32 scenario checks)
cd ..\Agentic_AI_Second_Project-main
.\backend\.venv\Scripts\python.exe tests\validate_data.py
.\backend\.venv\Scripts\python.exe tests\test_api_endpoints.py
.\backend\.venv\Scripts\python.exe tests\test_all_15_requests.py
```
