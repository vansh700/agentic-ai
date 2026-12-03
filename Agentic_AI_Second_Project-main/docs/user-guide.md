# 📘 Apex Operations AI — User Guide & Submission Manual
### AIONOS Agentic AI Factory | Assignment 2: Internal Service Agent

---

## 🎯 Executive Overview

**Apex Operations AI** is a policy-grounded, auditable, and autonomous internal IT support agent built for enterprise employees. It was engineered for **AIONOS Assignment 2** to solve internal employee IT support issues with strict policy adherence, zero hallucinations, structured decision gating, automated ticket tracking, and real-time audit logging.

```
┌────────────────────────────────────────────────────────────────────────┐
│               Apex Operations AI — System Architecture                 │
├────────────────────────────────────────────────────────────────────────┤
│  Frontend (React 19 + Vite)        │  Backend (FastAPI Engine)         │
│  • Agent Workspace & Chat Stream   │  • 7-Stage Policy Agent Pipeline  │
│  • Scenario Studio (8 Scenarios)   │  • Multi-Signal Retriever         │
│  • Neural Telemetry HUD            │  • Gemini Flash LLM (temp=0.1)    │
│  • Enterprise Ticket Desk          │  • Strict Pydantic JSON Validator │
│  • Policy & Knowledge Explorer     │  • Automated Ticket Tracking      │
│  • Compliance & Audit Ledger       │  • Real-Time Audit Ledger (ns)    │
│  • Engine Health & Telemetry       │  • 11 Authoritative KB Policies   │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 🚀 How to Run Locally

### 1. Start the FastAPI Backend
Open a terminal in the project root:
```bash
cd backend
python -m uvicorn app.main:app --port 8001 --reload
```
- **Backend API**: `http://127.0.0.1:8001`
- **Interactive API Docs (Swagger)**: `http://127.0.0.1:8001/docs`
- **Health Check**: `http://127.0.0.1:8001/api/health`

### 2. Start the React Frontend
Open a second terminal in the project root:
```bash
cd frontend
npm install
npm run dev -- --port 5173
```
- **Web Application URL**: `http://localhost:5173`

---

## 🖥️ Platform Feature Walkthrough

### 1. 🤖 Agent Workspace (AI Chat & Decision HUD)
```
┌──────────────────────────────────────────────────────────────┬────────────────────────────┐
│                    SCENARIO STUDIO                           │   NEURAL TELEMETRY HUD     │
│ [🔒 Password] [🔌 Expired VPN] [📶 Guest Wi-Fi] [🚨 Phishing]│ • Decision: CREATE_TICKET  │
├──────────────────────────────────────────────────────────────┤ • Detected Intent          │
│                    CHAT STREAM                               │ • Policy Citations (KB-03) │
│ 👤 Employee: "My laptop screen has been flickering..."       │ • Ticket ID: TKT-009       │
│ 🤖 Apex AI: "Based on Policy KB-03, I have created a ticket."│ • Active Session ID        │
│    ┌────────────────────────────────────────────────────┐    │ • Employee Credentials     │
│    │ 🎫 SUPPORT TICKET GENERATED: TKT-009               │    ├────────────────────────────┤
│    └────────────────────────────────────────────────────┘    │ • Theme Switcher (4 themes)│
├──────────────────────────────────────────────────────────────┤ • Audio Feedback Synth     │
│  [Employee Name] [Employee Email]   [Export MD] [Reset]      │ • Live Core Ping           │
│  [ Type your IT inquiry here...                        ] [➤] │                            │
└──────────────────────────────────────────────────────────────┴────────────────────────────┘
```

#### Key Capabilities:
- **Interactive Scenario Studio**: 8 one-click simulations organized into *Security & Access*, *Network & Connectivity*, *Hardware & Devices*, and *Workplace & Apps*.
- **Rich Message Formatting**: Parses markdown, numbered lists, checklists, inline code, and clickable policy tags (`KB-01` to `KB-10`, `ASSET-01`).
- **Interactive Embedded Action Cards**:
  - 🚨 **Security Alert Banner**: Renders for phishing and malware with emergency guidance and a one-click security email copy button.
  - 🎫 **Support Ticket Receipt**: Displays the created Ticket ID, assigned queue, status badge, and copy button.
  - 📚 **Grounded Policy Footnotes**: Clickable chips to inspect the exact policy grounding text.
- **Neural Telemetry HUD**: Displays real-time decision state badges across the **7 deterministic states**:
  1. `RESOLVE_DIRECTLY` (Green)
  2. `PROVIDE_INSTRUCTIONS` (Cyan)
  3. `REQUEST_MORE_INFORMATION` (Amber)
  4. `ROUTE_TO_DEPARTMENT` (Purple)
  5. `CREATE_TICKET` (Orange)
  6. `ESCALATE_TO_HUMAN` (Red)
  7. `SECURITY_ESCALATION` (Flashing Crimson)
- **Session Utilities**: Export conversation transcripts as Markdown or JSON, reset chat, and toggle audio synth cues.

---

### 2. 🎫 Enterprise Ticket Desk
- **Live Sync**: Real-time synchronization with `/api/tickets`.
- **KPI Metrics Grid**: Displays *Total Volume*, *Active / In Progress*, *Escalated Incidents*, and *Resolved Rate*.
- **Search & Filters**: Search tickets by Employee, Ticket ID, Category, or Summary. Filter by `ALL`, `ACTIVE`, `ESCALATED`, and `RESOLVED`.
- **Ticket Inspector Drawer**: Click **"Inspect"** on any ticket to view its full lifecycle, notes, assigned department, and linked policy articles.

---

### 3. 📚 Policy & Knowledge Explorer
- **Authoritative Grounding Catalog**: Search and browse all 11 knowledge base policies (`KB-01` to `KB-10`, `ASSET-01`).
- **Category Filters**: Filter by *Security*, *Hardware*, *VPN*, *Network*, *Software*, *Expense*, etc.
- **Card Rule Breakdown**: Shows rule previews, self-service tags, and keyword chips.
- **Policy Inspector Modal**: Click any card or citation to open a full glassmorphic modal with policy statements, operational rules, routing instructions, and escalation paths.

---

### 4. 🔍 Real-Time Compliance & Audit Ledger
- **Live Audit Feed**: Chronological log of every employee turn with nanosecond timestamps.
- **Decision Distribution Bar**: Visual breakdown and counts of all 7 decision gating outcomes.
- **Search & Filter**: Filter by intent, decision, employee, or query text.
- **Raw JSON Inspector**: View and copy the full immutable audit payload for enterprise compliance reviews.

---

### 5. ⚡ Engine Health & Telemetry Center
- **FastAPI Engine Health**: Live backend status and loopback latency ping (in milliseconds).
- **AI Core Details**: Google Gemini Flash configuration (temperature 0.1, deterministic JSON mode).
- **Data Stores Inventory**: Live record counters for Knowledge Base entries (11), Employee Requests (15), and Queue Tickets (8).
- **7-Stage Pipeline Flowchart**: Visual breakdown of the input validation, retriever, grounding prompt, Gemini reasoning, decision gating, ticket engine, and audit ledger.

---

## 🎬 5 Test Scenarios for Your 15-Minute Demo

Use these pre-configured scenarios in your live demo and video recording to demonstrate complete policy coverage in under 5 minutes:

| # | Scenario Name | Test Input Message | Expected Policy & Decision State | What to Highlight in Demo |
| :--- | :--- | :--- | :--- | :--- |
| **1** | **Password Lockout** | *"I've tried my password six times and now I'm completely locked out."* | `KB-01` → **`RESOLVE_DIRECTLY`** | Shows agent distinguishing >5 failed attempts (requires IT unlock) vs self-service reset. |
| **2** | **Phishing Alert** | *"I received a suspicious email claiming to be from our CEO asking for urgent funds."* | `KB-04` → **`SECURITY_ESCALATION`** | Shows instant red alert banner, emergency isolation advice, and zero hallucination. |
| **3** | **Expired VPN** | *"My VPN stopped working this morning. It says my credentials have expired."* | `KB-02` → **`PROVIDE_INSTRUCTIONS`** / **`ROUTE_TO_DEPARTMENT`** | Shows distinction between full-time employee self-renewal vs contractor manager approvals. |
| **4** | **Laptop Hardware Failure** | *"My laptop screen has been flickering for two weeks and sometimes goes black."* | `KB-03` / `ASSET-01` → **`CREATE_TICKET`** | Shows auto-generation of Ticket `TKT-009`, assignment to IT Support, and audit logging. |
| **5** | **Guest Wi-Fi Setup** | *"I have a client visiting today and they need internet access."* | `KB-07` → **`PROVIDE_INSTRUCTIONS`** | Shows self-service instructions for 24-hour guest Wi-Fi portal without unnecessary ticket creation. |

---

## 📋 Complete Assignment 2 Deliverables Checklist

| Deliverable | Status | Location in Repository |
| :--- | :--- | :--- |
| **1. Working Agent / Prototype** | ✅ Ready | `frontend/` (React 19) + `backend/` (FastAPI + Gemini Flash) |
| **2. Architecture & Process Flow** | ✅ Ready | [`docs/architecture.md`](file:///c:/Users/Vansh/OneDrive/Desktop/IT-Support%20-%20Copy/docs/architecture.md) & [`docs/process-flow.md`](file:///c:/Users/Vansh/OneDrive/Desktop/IT-Support%20-%20Copy/docs/process-flow.md) |
| **3. Inputs, Sources & Assumptions** | ✅ Ready | [`docs/requirements.md`](file:///c:/Users/Vansh/OneDrive/Desktop/IT-Support%20-%20Copy/docs/requirements.md) & [`docs/assumptions.md`](file:///c:/Users/Vansh/OneDrive/Desktop/IT-Support%20-%20Copy/docs/assumptions.md) |
| **4. AI Tools Used & Usage Log** | ✅ Ready | [`docs/ai-tools.md`](file:///c:/Users/Vansh/OneDrive/Desktop/IT-Support%20-%20Copy/docs/ai-tools.md) |
| **5. 15-Min Demo & Video Guide** | ✅ Ready | Below in "What You Need to Do Next" |
| **6. GitHub Link & Push Ready** | ✅ Ready | Below Git Commands |
| **7. 10-Slide PPT Outline** | ✅ Ready | [`docs/presentation-slides.md`](file:///c:/Users/Vansh/OneDrive/Desktop/IT-Support%20-%20Copy/docs/presentation-slides.md) |

---

## 🎯 What You Need To Do Next (Step-by-Step Submission Plan)

### Step 1: Push the Codebase to GitHub
1. Create a new public repository on GitHub (e.g., `aionos-it-support-agent` or `apex-operations-ai`).
2. Run these commands in your project root:
   ```bash
   git add .
   git commit -m "Complete Apex Operations AI prototype and documentation for AIONOS Assignment 2"
   git branch -M main
   git remote add origin https://github.com/<YOUR_USERNAME>/<REPO_NAME>.git
   git push -u origin main
   ```

### Step 2: Prepare Your 10-Slide Presentation
- Open [`docs/presentation-slides.md`](file:///c:/Users/Vansh/OneDrive/Desktop/IT-Support%20-%20Copy/docs/presentation-slides.md).
- Copy the structured 10 slides into PowerPoint, Google Slides, or Canva.
- Slide outline covers: *Title & Problem, Architecture, Decision Pipeline, Policy Grounding & Edge Cases, Demo Walkthrough, Test Validation, Evaluation Metrics, Governance, and Conclusion*.

### Step 3: Record Your 10–15 Minute Demo Video
1. Use **OBS Studio**, **Loom**, or **Windows Game Bar (Win + G)** to record your screen and microphone.
2. Structure your video presentation as follows:
   - **0:00 - 2:00**: Intro — State your name, Assignment 2 goal, problem of generic chatbot hallucinations, and the policy-grounded solution.
   - **2:00 - 4:30**: Architecture & Pipeline — Briefly explain the 7-stage pipeline (FastAPI + Gemini Flash + Pydantic schema gating).
   - **4:30 - 10:00**: Live Prototype Demo — Walk through the 5 test scenarios (Password lockout, Phishing alert, VPN renewal, Laptop ticket creation, Guest Wi-Fi), show the Neural Telemetry HUD, Ticket Desk, and Audit Ledger.
   - **10:00 - 12:30**: Edge Cases & Guardrails — Explain `KB-03` vs `ASSET-01` conflict handling and contractor permissions.
   - **12:30 - 14:00**: Conclusion & Q&A readiness.
3. Upload the recorded MP4 to **Google Drive**, set sharing permissions to **"Anyone with the link can view"**, and copy the public link.

### Step 4: Final Submission Checklist
Submit your final project link containing:
1. **GitHub Repository Link** (clean code with README, docs, tests, and clean builds).
2. **Google Drive Video Link** (open access).
3. **10-Slide Presentation PDF / Link**.
