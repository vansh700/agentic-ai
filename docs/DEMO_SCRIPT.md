# Live Demo Script — Enterprise AI Operations Hub

**Estimated Duration:** 7–10 minutes  
**URL:** `http://127.0.0.1:8000` (started from `hub/backend`)

---

## Pre-Demo Checklist (1 Minute Before)
1. Confirm the server is running:
   ```powershell
   cd hub\backend
   .\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
   ```
2. Open `http://127.0.0.1:8000` in the browser.
3. Click **System Health** in the left sidebar to verify:
   - Gateway Status: **OK**
   - Agent 1 (`Expense Processing`): **OK** (shows `gemini_vision` if key set, or `demo_fallback`)
   - Agent 2 (`Veridian IT Support`): **OK** (11 KB policies, 15 requests, 8 seeded tickets loaded)

---

## Part 1 — Overview Dashboard (30 Seconds)
1. Click **Overview Dashboard**.
2. Point out that both agents live inside one website (**Enterprise AI Operations Hub**) but remain completely independent in tools, prompts, and databases.

---

## Part 2 — Agent 1: Expense Processing & Compliance (3 Minutes)

### Demo 1A: Clean Receipt (Auto-Approval)
1. Click **Expense Processing Agent** in the sidebar.
2. Either upload [receipt_clean_chipotle.png](file:///c:/Users/Vansh/OneDrive/Desktop/New%20folder%20(2)/hub/samples/receipt_clean_chipotle.png) OR click **Demo: Clean ($12.99)**.
3. **What to point out:**
   - The extraction source badge clearly shows whether Live Vision OCR or Demo Fallback ran.
   - Extracted fields: `Chipotle`, `$12.99`, `Meals & Entertainment`, `97%` confidence, itemized lines sum cleanly.
   - Policy checks: No duplicate, no prohibited items, `$12.99 <= $50.00` meal limit, confidence `>= 80%`.
   - Decision: **`AUTO_APPROVE`** (with disclaimer that no real payment is executed).

### Demo 1B: Problematic Receipt (Flagged & Human Review)
1. Click **Demo: Flagged ($85 + Wine)** (or upload [receipt_flagged_steakhouse_wine.png](file:///c:/Users/Vansh/OneDrive/Desktop/New%20folder%20(2)/hub/samples/receipt_flagged_steakhouse_wine.png) when Vision key is active).
2. **What to point out:**
   - The agent flags **two deterministic violations**:
     1. Prohibited alcohol item (`Cabernet Red Wine Glass`)
     2. Daily meal limit exceeded (`$85.00 > $50.00`)
   - Recommendation: **`REJECT`** (`Required Approver: MANAGER`).
3. Click **Open in Expense Review Queue →** (or **Expense Review / Approvals** in sidebar).
4. Filter to **Rejected** (or **All Flagged**), click **Inspect** on the `$85.00` receipt, enter a note (e.g., *"Approved with executive client exception"*), and click **Approve Receipt**.
5. Show that the status updates to `APPROVED` (`HUMAN_APPROVED`) while preserving the audit trail!

### Demo 1C: Duplicate Detection & Analytics
1. Go back to **Expense Processing Agent**, switch to **Bulk Batch Upload**, and click **Simulate 3-Receipt Demo Batch**.
2. Open **Analytics & Reports** to show real database-backed category/department spend bars and measured processing latency.

---

## Part 3 — Agent 2: Veridian IT Support Agent (3 Minutes)

### Demo 2A: Normal IT Policy Question + Citation
1. Click **IT Support Agent** in the sidebar.
2. Click the **Guest Wi-Fi** scenario chip (Rohan Patel).
3. **What to point out:**
   - Decision HUD shows `RESOLVE_DIRECTLY`, `Escalation: No`, `Ticket: Not required`.
   - Click the **`KB-07`** policy chip to open the full authoritative policy modal proving zero hallucination.

### Demo 2B: Ticket Creation Flow (Password Lockout)
1. Click **Password Lockout** (Karan Mehta).
2. **What to point out:**
   - Per `KB-01`, >5 failed attempts cannot use self-service reset and require manual IT unlock.
   - Decision HUD shows `ROUTE_TO_DEPARTMENT`, creates prototype ticket **`TKT-009`** (or next ID), and cites `KB-01`.
3. Click **View in IT Ticket Desk**, find the new ticket, click **Inspect**, change status to **`Resolved`**, and click **Save Ticket Update**.

### Demo 2C: Security Escalation (Phishing Threat)
1. Return to **IT Support Agent** and click **Phishing Threat** (Anjali Singh).
2. **What to point out:**
   - Urgent **SECURITY ESCALATION** banner triggers immediately (`KB-09`).
   - Instructs employee **NOT** to click links or forward the email, and directs to `security@veridian-corp.example`.

---

## Part 4 — Governance & Audit Logs (1 Minute)
1. Click **Agent Activity / Audit Logs**.
2. Filter between **All Agents**, **Agent 1: Expense**, and **Agent 2: IT Support**.
3. Click **JSON** on any entry to show the full structured audit payload recorded for compliance.
