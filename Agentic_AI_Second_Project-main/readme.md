# Veridian IT Support Agent

[![FastAPI](https://img.shields.io/badge/FastAPI-0.115.5-009688.svg?logo=fastapi)](https://fastapi.tiangolo.com)
[![React](https://img.shields.io/badge/React-18.3-61DAFB.svg?logo=react)](https://reactjs.org)
[![Vite](https://img.shields.io/badge/Vite-8.3-646CFF.svg?logo=vite)](https://vitejs.dev)
[![Google Gemini](https://img.shields.io/badge/Google_Gemini-Flash-4285F4.svg?logo=google)](https://ai.google.dev/)
[![Status](https://img.shields.io/badge/AIONOS-Assignment_2_Complete-success.svg)](docs/requirements.md)

An auditable, policy-grounded internal AI agent built for Veridian Corp employees. Designed for the **AIONOS Agentic AI Factory (Assignment 2)** to handle IT support requests with strict policy grounding, structured decision gating, zero hallucinations, automated ticket tracking, and real-time audit logging.

---

## 📌 Problem

Internal employee IT support in enterprise environments frequently suffers from:
- **Routing Confusion**: Employees don't know whether an issue requires IT Support, Finance sign-off, Manager approval, or Security review.
- **Generic Chatbot Hallucinations**: Standard LLM chatbots invent company policies, fabricate SLA timelines, or approve unauthorized access requests.
- **Unverified Approvals**: High-risk actions (e.g., contractor VPN access, early hardware refresh, server admin permissions) being erroneously authorized.
- **Lack of Governance & Auditability**: Chat logs without structured intent, policy source citation, or immutable decision tracking.

---

## 💡 Solution

The **Veridian IT Support Agent** solves these challenges by implementing a **constrained agentic architecture**:
1. **Strict Source-of-Truth Grounding**: All decisions are strictly anchored in the supplied Veridian Corp Knowledge Base (`KB-01` to `KB-10`, `ASSET-01`).
2. **Controlled Action Space**: Decisions are restricted to 7 deterministic states (`RESOLVE_DIRECTLY`, `PROVIDE_INSTRUCTIONS`, `REQUEST_MORE_INFORMATION`, `ROUTE_TO_DEPARTMENT`, `CREATE_TICKET`, `ESCALATE_TO_HUMAN`, `SECURITY_ESCALATION`).
3. **Interactive Source Citations**: Every response displays exact policy references with interactive modals for policy verification.
4. **Structured Support Ticket Integration**: Automatically creates, assigns, and tracks tickets for issues requiring human intervention while avoiding duplicate tickets for existing active cases.
5. **Real-Time Audit Trail**: Immutably records every intent, policy source, decision state, and escalation reason.
6. **Safety & Security First**: Immediate escalation to `security@veridian-corp.example` for phishing and malware threats.

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Employee / Reviewer                      │
└──────────────────────────────┬──────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────┐
│              React 18 + Vite Frontend Interface              │
│   (Chat View | 8 Demo Scenarios | KB Modal | Ticket Queue)  │
└──────────────────────────────┬──────────────────────────────┘
                               │ JSON REST API
                               ▼
┌─────────────────────────────────────────────────────────────┐
│                    FastAPI Backend Server                   │
│   ┌─────────────────────────────────────────────────────┐   │
│   │                 Agent Orchestrator                  │   │
│   │  1. Input Validation & Sanitization                 │   │
│   │  2. Multi-Signal Retriever (Keywords + Context)     │   │
│   │  3. Strict System Prompt Builder                    │   │
│   │  4. Gemini Flash Reasoning (temp=0.1)               │   │
│   │  5. Schema Parser & Decision Gating                 │   │
│   │  6. Ticket Service (Auto-Assign / Deduplicate)      │   │
│   │  7. Audit Service (Nanosecond Timestamps)           │   │
│   └─────────────────────────────────────────────────────┘   │
└──────────────┬───────────────────────────────┬──────────────┘
               │                               │
               ▼                               ▼
┌──────────────────────────────┐ ┌────────────────────────────┐
│      Operational Data        │ │    Google Gemini Flash     │
│ - knowledge_base.json (11)   │ │ - Strict JSON output       │
│ - employee_requests.json(15) │ │ - Structured AgentDecision │
│ - tickets.json (Queue)       │ │ - Automated Retry/Fallback │
└──────────────────────────────┘ └────────────────────────────┘
```

---

## ✨ Features

- **🛡️ 100% Policy-Grounded Decisions**: Adheres strictly to `KB-01` through `KB-10` and `ASSET-01`.
- **❓ Targeted Follow-Up Questions**: Prompts only for essential missing info (e.g., printer asset tag, clarification for vague issues).
- **↗️ Policy-Based Department Routing**: Intelligently routes contractor approvals to Managers, new expense accounts to Finance, and non-catalog software to IT Security.
- **🚨 Instant Security Escalation**: Urgent isolation protocol and direct routing for phishing emails and malware.
- **🎫 Automated Support Ticket Lifecycle**: Creates prototype tickets (`TKT-009+`) with assigned teams and status tracking.
- **📖 Interactive Source Inspection**: Clickable policy badges that display the full source text in a modal.
- **🛡️ Real-Time Audit Log**: Complete timeline showing timestamps, detected intent, retrieved policies, decision, and escalation status.
- **⚡ 8 One-Click Demo Scenarios**: Pre-configured scenarios to rapidly demonstrate and test all major policy flows in under 2 minutes.

---

## 🚀 Quickstart & Setup

### Prerequisites
- Python 3.10+
- Node.js 18+ and npm
- Google Gemini API Key ([Get one free from Google AI Studio](https://aistudio.google.com/app/apikey))

### 1. Clone & Configure Environment

```bash
git clone <repository-url>
cd IT-Support

# Copy environment template
cp .env.example .env
```

Edit `.env` and provide your Gemini API key:
```ini
LLM_API_KEY=your_gemini_api_key_here
LLM_PROVIDER=gemini
LLM_MODEL=gemini-flash-latest
BACKEND_HOST=127.0.0.1
BACKEND_PORT=8000
CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
```

### 2. Backend Setup & Run

```bash
# Navigate to backend and install dependencies
cd backend
python -m venv .venv
# On Windows:
.venv\Scripts\activate
# On Linux/macOS:
# source .venv/bin/activate

pip install -r requirements.txt

# Start FastAPI server
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```
Backend API will be live at: `http://127.0.0.1:8000` (Docs: `http://127.0.0.1:8000/docs`).

### 3. Frontend Setup & Run

In a new terminal:
```bash
cd frontend
npm install
npm run dev
```
Frontend UI will be live at: `http://localhost:5173`.

---

## 🧪 Automated Testing & Verification

Run the full verification suite across all layers:

```bash
# 1. Data Integrity & Schema Validation (49 checks)
python tests/validate_data.py

# 2. REST API Endpoints Verification (14 tests)
python tests/test_api_endpoints.py

# 3. All 15 Employee Requests Scenario Validation
python tests/test_all_15_requests.py
```

---

## 🎮 15-Minute Demo Walkthrough

1. **Password Lockout (`REQ-03` / `KB-01`)**:
   - Click **"🔒 Password Lockout"** demo button.
   - *Result*: Agent recognizes >5 failed attempts, routes to IT Support for manual unlock, and records audit event.
2. **Guest Wi-Fi Self-Service (`REQ-02` / `KB-07`)**:
   - Click **"📶 Guest Wi-Fi"** demo button.
   - *Result*: Agent provides front-desk kiosk self-service instructions (24h validity) without unnecessary ticket creation.
3. **Phishing Security Threat (`REQ-08` / `KB-09`)**:
   - Click **"🎣 Phishing Email"** demo button.
   - *Result*: Immediate `SECURITY_ESCALATION` badge, instructions not to click links or forward, and notification to `security@veridian-corp.example`.
4. **Laptop Policy Conflict (`REQ-01` / `KB-03` + `ASSET-01`)**:
   - Click **"💻 Laptop Issue"** demo button.
   - *Result*: Surfaces both `KB-03` (3-year service) and `ASSET-01` (4-year refresh / Finance approval), and creates an IT ticket for hardware verification.

---

## 📂 Project Structure

```
IT-Support/
├── backend/
│   ├── app/
│   │   ├── agent/
│   │   │   ├── orchestrator.py    # Main agent reasoning & side-effects loop
│   │   │   ├── prompt.py          # System prompt & JSON schema definitions
│   │   │   └── retriever.py       # Multi-signal deterministic retrieval engine
│   │   ├── data/
│   │   │   ├── knowledge_base.json     # 11 Veridian IT Policies (KB-01 to KB-10, ASSET-01)
│   │   │   ├── employee_requests.json  # 15 Benchmark Employee Requests (REQ-01 to REQ-15)
│   │   │   └── tickets.json            # Initial Ticket Queue (6 active, 2 closed)
│   │   ├── models/
│   │   │   └── schemas.py         # Pydantic schemas for chat, tickets, KB, and audit
│   │   ├── routes/
│   │   │   ├── audit.py           # /api/audit endpoints
│   │   │   ├── chat.py            # /api/chat agent endpoint
│   │   │   ├── health.py          # /api/health endpoint
│   │   │   ├── knowledge_base.py  # /api/knowledge-base endpoints
│   │   │   ├── requests.py        # /api/requests endpoints
│   │   │   └── tickets.py         # /api/tickets endpoints
│   │   ├── config.py              # Pydantic settings & environment configuration
│   │   ├── data_store.py          # In-memory store with JSON persistence
│   │   └── main.py                # FastAPI app initialization & CORS middleware
│   └── requirements.txt
│
├── frontend/
│   ├── src/
│   │   ├── api.js                 # Frontend API client
│   │   ├── App.jsx                # Full interactive IT Support dashboard
│   │   ├── index.css              # Custom styling & dark mode design system
│   │   └── main.jsx
│   ├── package.json
│   └── vite.config.js
│
├── docs/
│   ├── architecture.md            # Detailed system architecture & component diagrams
│   ├── process-flow.md            # Sequence diagrams & 9-stage pipeline breakdown
│   ├── assumptions.md             # Business, policy, and technical assumptions
│   ├── ai-tools.md                # AI tools disclosure, models, and prompt strategy
│   ├── test-results.md            # Comprehensive test matrix & verification report
│   ├── presentation-slides.md     # 10-slide deck outline for 15-min demo/defence
│   └── requirements.md            # Extracted policy & data pack requirements
│
├── tests/
│   ├── validate_data.py           # Phase 1: Data integrity validation script
│   ├── test_api_endpoints.py      # Phase 2: REST API automated test suite
│   └── test_all_15_requests.py    # Phase 10: 15 Employee requests verification
│
├── .env.example
├── .gitignore
└── README.md
```

---

## ⚠️ Limitations & Prototype Boundaries

1. **Persistence Layer**: Uses local JSON data files and an in-memory `DataStore` rather than a live production SQL/NoSQL cluster.
2. **Prototype Ticket IDs**: Ticket IDs (`TKT-009+`) are prototype-scoped identifiers, not linked to a live ServiceNow/Jira instance.
3. **Single Tenant Prototype**: Designed for demonstration of Veridian Corp policies in single-tenant mode without enterprise SSO integration.
4. **Mocked Email Delivery**: Security escalation notifications to `security@veridian-corp.example` are captured in the audit trail rather than dispatched via SMTP.
