# Process Flow Documentation
# Veridian IT Support Agent — AIONOS Assignment 2

## 1. End-to-End Decision Pipeline

Every interaction with the Veridian IT Support Agent follows a deterministic, 9-stage pipeline. The LLM is used strictly for intent classification, entity extraction, and grounded policy reasoning; application code controls all data retrieval, policy mapping, decision gating, ticket mutation, and audit logging.

```mermaid
sequenceDiagram
    autonumber
    actor Employee as 👤 Employee
    participant UI as 🖥️ React UI
    participant API as 🚀 FastAPI (/api/chat)
    participant Orch as ⚙️ Orchestrator
    participant Retr as 🔍 Retriever
    participant Store as 💾 DataStore
    participant LLM as 🤖 Gemini LLM
    participant TicketSvc as 🎫 Ticket Service
    participant AuditSvc as 🛡️ Audit Service

    Employee->>UI: Types issue / Selects demo scenario
    UI->>API: POST /api/chat {message, employee_name, employee_id}
    API->>Orch: run_agent(ChatRequest)
    
    rect rgb(240, 245, 255)
        Note over Orch: Stage 1: Input Validation
        Orch->>Orch: Check non-empty input & sanitize
    end

    rect rgb(235, 250, 240)
        Note over Orch, Store: Stage 2: Multi-Signal Retrieval
        Orch->>Retr: retrieve(message, employee_id, employee_name)
        Retr->>Store: Query KB keywords, categories & policy text
        Retr->>Store: Query historical employee requests
        Retr->>Store: Query active/closed ticket status
        Store-->>Retr: Matched records
        Retr-->>Orch: RetrievalResult(kb_entries, requests, tickets)
    end

    rect rgb(255, 248, 235)
        Note over Orch, LLM: Stage 3 & 4: Prompt Construction & LLM Reasoning
        Orch->>Orch: build_system_prompt(RetrievalResult)
        Orch->>Orch: build_user_prompt(message, employee, history)
        Orch->>LLM: generate_content(system_instruction, contents)
        LLM-->>Orch: Raw JSON AgentDecision
    end

    rect rgb(250, 240, 255)
        Note over Orch, Store: Stage 5 & 6: Validation, Decision Gating & Side Effects
        Orch->>Orch: _parse_decision(raw) [Validate schema & decision enum]
        alt Ticket Required
            Orch->>TicketSvc: _create_ticket_if_needed()
            TicketSvc->>Store: create_ticket(TicketCreate)
            Store-->>TicketSvc: Ticket(TKT-XXX)
        end
        Orch->>AuditSvc: create_audit_entry()
        AuditSvc->>Store: Append to audit_trail
    end

    Orch-->>API: ChatResponse(decision, sources, response, ticket_id, audit_id)
    API-->>UI: 200 OK (JSON Payload)
    UI-->>Employee: Renders response, action next-steps, policy citations, and audit chips
```

---

## 2. Detailed Step-by-Step Breakdown

### Step 1: Input Validation & Sanitization
- Receives user message, optional employee persona ID/email, and conversation history.
- If message is blank or whitespace, returns `REQUEST_MORE_INFORMATION` immediately without invoking the LLM, prompting the user for details.

### Step 2: Multi-Signal Retrieval (Deterministic)
- Queries `knowledge_base.json` using lexical overlap, category patterns, and metadata keywords (`keywords` list).
- Resolves employee context against `employee_requests.json` and `tickets.json`.
- Identifies active tickets (e.g., `TKT-008` for Nikhil Gupta's laptop or `TKT-003` for Priya Nair's software) to avoid duplicate ticket generation.

### Step 3: Context & System Prompt Assembly
- Injects ONLY the retrieved policies and operational history into the system prompt.
- Injects strict boundary directives:
  - *"If the retrieved context does not support an answer, say so clearly and escalate."*
  - *"Do NOT invent SLA timelines, priority levels, or approval rules."*

### Step 4: Constrained LLM Inference
- Sends system instructions and user context to Google Gemini with `temperature=0.1` and `response_mime_type="application/json"`.
- Requests structured `AgentDecision` schema containing:
  - `intent`: short snake_case label (e.g., `phishing_report`, `password_lockout`)
  - `sources`: list of cited source IDs (`["KB-01"]`, `["KB-09"]`)
  - `decision`: one of the 7 controlled decision states
  - `requires_escalation`: boolean flag
  - `ticket_required`: boolean flag
  - `escalation_reason`: string explanation if escalated
  - `response`: natural-language advice with clear next steps

### Step 5: JSON Parsing & Fallback Recovery
- Extracts JSON payload and validates enum values against `VALID_DECISIONS`.
- If JSON parsing fails (e.g., model generates trailing text), triggers an automated single retry with an explicit formatting instruction.
- If retry fails, returns deterministic safe fallback `_FALLBACK_DECISION` (`ESCALATE_TO_HUMAN`).

### Step 6: Side Effect Execution — Ticket Creation
- If `ticket_required == true` and no existing active ticket covers the issue:
  - Generates prototype identifier (`TKT-009+`).
  - Assigns target department (`IT Support`, `Security Team`, `Finance`, `Management`).
  - Records linked policy IDs and status (`Open`, `Escalated`, `Pending Security Review`).

### Step 7: Side Effect Execution — Audit Logging
- Commits an immutable audit record containing:
  - Nanosecond timestamp (`ISO-8601`)
  - Session ID & employee identifier
  - Exact user prompt
  - Detected intent
  - Retrieved policy source IDs
  - Controlled decision enum
  - Action taken & resulting Ticket ID
  - Agent response text

### Step 8: Response Delivery & UI Rendering
- Returns `ChatResponse` to frontend.
- Renders:
  - Formatted message with actionable steps.
  - Interactive source pills (clicking opens the full KB policy modal).
  - Decision state badge with color coding (Green for Resolved, Red for Security/Escalation, Purple for Routing).
  - Real-time updates to Ticket Queue and Audit Trail panels.

---

## 3. Decision Matrix & Routing Rules

| Incident Type | Detected Keywords / Intent | Applied Policy | Controlled Decision | Escalation? | Target Department |
|---|---|---|---|---|---|
| **Password Locked Out (>5 attempts)** | lockout, 6 attempts, locked account | KB-01 | `ROUTE_TO_DEPARTMENT` / `CREATE_TICKET` | No | IT Support (Manual Unlock) |
| **Password Self-Service (<5 attempts)** | forgotten password, reset portal | KB-01 | `PROVIDE_INSTRUCTIONS` | No | Self-Service Portal |
| **Contractor VPN Access** | contractor, vpn credentials | KB-02 | `ROUTE_TO_DEPARTMENT` | Yes (Pending Approval) | Manager Approval → IT |
| **Full-Time VPN Renewal** | 90 days expired, vpn remote | KB-02 | `PROVIDE_INSTRUCTIONS` | No | Self-Renewal Portal |
| **Laptop Hardware Failure** | screen flicker, completely dead | KB-03, ASSET-01 | `CREATE_TICKET` | Yes (if outside 4yr cycle) | IT Support / Finance |
| **Approved Software Catalog** | catalog software, standard tool | KB-04 | `PROVIDE_INSTRUCTIONS` | No | Self-Service Catalog |
| **Non-Catalog Software** | unapproved app, browser extension | KB-04 | `ROUTE_TO_DEPARTMENT` | Yes (3-5 day review) | IT Security Review |
| **Printer Spooler Error** | stuck print job, spooler | KB-05 | `PROVIDE_INSTRUCTIONS` | No | Step 1-2 Self-Troubleshooting |
| **Persistent Printer Breakdown** | spooler restart failed, asset tag | KB-05 | `CREATE_TICKET` | No | IT On-Site Support |
| **Mailbox Quota Increase (>25GB)** | storage limit full, need 50GB | KB-06 | `ROUTE_TO_DEPARTMENT` | Yes (Manager sign-off) | Manager Approval → IT |
| **Guest Wi-Fi Access** | visitor internet, client wifi | KB-07 | `RESOLVE_DIRECTLY` | No | Front-Desk Kiosk (24h) |
| **Expense Tool Access (New)** | new access, concur permission | KB-08 | `ROUTE_TO_DEPARTMENT` | Yes | Finance Department |
| **Expense Tool (Login Issue)** | existing account, invalid login | KB-08 | `PROVIDE_INSTRUCTIONS` | No | IT Support |
| **Phishing / Malware Threat** | ceo urgent funds, suspicious email | KB-09 | `SECURITY_ESCALATION` | Yes (Immediate Emergency) | `security@veridian-corp.example` |
| **WFH Equipment (Monitor/Chair)** | remote setup, home monitor | KB-10 | `ROUTE_TO_DEPARTMENT` | Yes (Manager+Finance) | Manager → Finance → IT |
| **Unsupported / Out of Scope** | payroll access, admin rights | None | `ESCALATE_TO_HUMAN` | Yes | Human IT Reviewer |
