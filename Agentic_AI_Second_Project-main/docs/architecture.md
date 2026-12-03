# System Architecture Document
# Veridian IT Support Agent — AIONOS Assignment 2

## 1. System Overview

The **Veridian IT Support Agent** is a production-quality, policy-grounded enterprise IT service agent designed for Veridian Corp employees. The system is built to transform unstructured, natural-language IT queries into deterministic, policy-compliant support decisions, automated troubleshooting workflows, department routing, and structured ticket tracking.

The architecture strictly enforces the **Source of Truth Principle**:
> All policy interpretation, routing, and ticket generation decisions are strictly constrained by the supplied Veridian Corp Knowledge Base (KB-01 through KB-10, ASSET-01), Employee Requests, and Ticket records. The system prohibits hallucinated procedures, unsupported approvals, and fabricated SLA timelines.

---

## 2. High-Level Architecture Diagram

```mermaid
flowchart TD
    User([👤 Employee / Reviewer]) -->|Natural Language Issue| UI[🖥️ React + Vite Frontend]
    
    subgraph Frontend_Layer [Presentation Layer]
        UI --> ChatView[💬 Conversational Support Interface]
        UI --> DemoBar[⚡ 8 Quick-Test Scenarios]
        UI --> KBModal[📖 Knowledge Base Policy Modal]
        UI --> TicketPanel[🎫 Live Ticket Queue & Status Panel]
        UI --> AuditPanel[🛡️ Real-Time Audit Log Viewer]
        UI --> ContextPanel[👥 Employee Context Switcher]
    end

    UI -->|REST API Requests JSON| API[🚀 FastAPI Backend Service :8000]

    subgraph Backend_Layer [Application & Decision Layer]
        API --> HealthEndpoint[/api/health/]
        API --> KBEndpoint[/api/knowledge-base/]
        API --> ReqEndpoint[/api/requests/]
        API --> TicketEndpoint[/api/tickets/]
        API --> AuditEndpoint[/api/audit/]
        API --> ChatEndpoint[/api/chat/]

        ChatEndpoint --> Orchestrator[⚙️ Agent Orchestrator]
        
        subgraph Pipeline [Agent Decision Pipeline]
            Orchestrator --> Validator[1. Input Validation]
            Validator --> Retriever[2. Multi-Signal Retriever]
            Retriever --> PromptEngine[3. Prompt & Context Builder]
            PromptEngine --> LLMClient[4. Gemini 2.5/3.6 Flash Client]
            LLMClient --> OutputParser[5. JSON Schema Parser & Validator]
            OutputParser --> DecisionEngine[6. Policy Enforcer & Decision Gate]
            DecisionEngine --> TicketService[7. Ticket Service]
            DecisionEngine --> AuditService[8. Audit Trail Logger]
        end
    end

    subgraph Storage_Layer [Persistence & Authoritative Data]
        Retriever <--> Store[(DataStore)]
        TicketService --> Store
        AuditService --> Store
        
        Store <--> KBData[(knowledge_base.json)]
        Store <--> ReqData[(employee_requests.json)]
        Store <--> TktData[(tickets.json)]
        Store <--> AuditData[(audit_trail.json / In-Memory)]
    end

    OutputParser -->|Structured ChatResponse| API
    API -->|JSON Response| UI
```

---

## 3. Core Architectural Components

### 3.1. Frontend Layer (`/frontend`)
- **Technology**: React 18, Vite, Vanilla CSS design system.
- **Components**:
  - **Chat Interface**: Threaded conversation history, typing indicators, quick scenario launchers, clear action buttons.
  - **Decision & Source Inspector**: Real-time rendering of agent decisions (`RESOLVE_DIRECTLY`, `PROVIDE_INSTRUCTIONS`, `SECURITY_ESCALATION`, etc.) with clickable source badges linking directly to authoritative policy text.
  - **Employee Context Switcher**: Quick toggle between 8 employee personas to test context-aware routing (e.g., Full-Time Employee vs Contractor VPN rules).
  - **Ticket Queue Inspector**: Real-time listing of active and historical tickets with linked policy IDs and assigned teams.
  - **Audit Trail Viewer**: Complete timeline of timestamps, detected intents, retrieved policy sources, decisions, and escalation reasons.

### 3.2. API Service Layer (`/backend/app/main.py`)
- **Technology**: FastAPI, Pydantic v2, Uvicorn.
- **Key Endpoints**:
  - `POST /api/chat`: Primary conversational agent endpoint.
  - `GET /api/knowledge-base`: Lists all policies; supports keyword search and category filtering.
  - `GET /api/knowledge-base/{id}`: Single policy retrieval (e.g., `KB-01`, `ASSET-01`).
  - `GET /api/requests`: Returns all 15 baseline employee requests.
  - `GET /api/tickets`: Returns active and closed ticket queue.
  - `POST /api/tickets`: Creates a structured support ticket.
  - `GET /api/audit`: Real-time query of all decision audit logs.
  - `GET /api/health`: Health status and record counters.

### 3.3. Multi-Signal Retrieval Layer (`/backend/app/agent/retriever.py`)
- **Mechanism**: Application-controlled deterministic multi-signal retrieval. The LLM never touches raw data stores directly.
- **Scoring Signals**:
  1. Exact keyword & synonym matching from policy metadata (`keywords` array).
  2. Tokenized title & category lexical overlap.
  3. Policy body text token scoring.
  4. Employee identity & email lookup against historical requests.
  5. Active ticket status correlation.
- **Output**: Returns a `RetrievalResult` dataclass containing top-k relevant KB entries, matching employee request history, and active tickets.

### 3.4. Orchestration & LLM Reasoning (`/backend/app/agent/orchestrator.py`)
- **Model**: Google Gemini API (`gemini-3.6-flash` / `gemini-2.5-flash`).
- **Temperature**: `0.1` for deterministic, grounded reasoning.
- **System Prompt**: Enforces strict grounding, valid decision enum outputs, source citation requirements, and hallucination prevention rules.
- **Output Schema**: Pydantic validated `AgentDecision`:
  ```json
  {
    "intent": "string",
    "sources": ["KB-XX"],
    "decision": "VALID_DECISION_ENUM",
    "requires_escalation": boolean,
    "ticket_required": boolean,
    "escalation_reason": "string | null",
    "response": "string"
  }
  ```

### 3.5. Guardrails & Decision Engine
- Validates the proposed decision against authoritative policies:
  - If a user reports phishing (`REQ-08` / `KB-09`), the decision MUST be `SECURITY_ESCALATION`.
  - If a contractor requests VPN (`REQ-11` / `KB-02`), it MUST require manager approval.
  - If an out-of-scope query is received (e.g., payroll permissions or server admin), it MUST escalate to human without guessing.
- Automated retry mechanism if JSON output is malformed, with safe deterministic fallback if the LLM fails.

### 3.6. Persistence & Data Store (`/backend/app/data_store.py`)
- Thread-safe in-memory store backed by JSON records:
  - `knowledge_base.json`: 11 policy definitions.
  - `employee_requests.json`: 15 baseline employee test scenarios.
  - `tickets.json`: Initial ticket queue (6 active, 2 closed).
  - Audit trail event log with nanosecond timestamping.

---

## 4. Security & Safety Architecture

1. **Zero Secret Leakage**: API keys and environment variables are strictly isolated in `.env` and excluded via `.gitignore`.
2. **No Prompt or Chain-of-Thought Exposure**: System prompts and internal model tokens are never exposed to the client interface.
3. **Controlled Action Execution**: The LLM cannot directly create database records or mutate state; ticket creation and audit logging are executed solely by backend service methods following schema validation.
4. **Immediate Isolation for Security Events**: Suspicious phishing emails or security breaches trigger direct email routing (`security@veridian-corp.example`) with strict instructions to NOT forward or click links.
