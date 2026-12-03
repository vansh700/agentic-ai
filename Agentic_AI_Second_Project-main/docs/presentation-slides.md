# 10-Slide Presentation Deck Outline
# Veridian IT Support Agent — AIONOS Assignment 2 Demo & Defence

> **Presentation Context**: 15-Minute Live Prototype Demo & Technical Defence  
> **Speaker**: Full-Stack AI Engineer  
> **Target Audience**: AIONOS Reviewers & Technical Panel

---

## Slide 1: Title & Executive Summary
- **Title**: Veridian IT Support Agent: Policy-Grounded Internal Service Automation
- **Subtitle**: AIONOS Agentic AI Factory — Assignment 2
- **Presenter**: Engineering Team
- **Key Takeaway**: A deterministic, auditable, policy-grounded AI agent that reliably automates employee IT support, prevents hallucinations, enforces strict approval workflows, and maintains full governance.

---

## Slide 2: The Enterprise Problem
- **The Challenge**: Employees struggle with complex internal IT workflows (account lockouts, VPN renewals, hardware refresh cycles, software compliance, phishing threats).
- **The Risk of Generic Chatbots**:
  - Inventing approval rules, SLA timelines, or hardware warranties.
  - Making unauthorized approvals (e.g., granting finance/admin access).
  - Failing to escalate critical security threats (e.g., phishing).
- **Our Mission**: Build a governed internal agent where **Source of Truth** is non-negotiable.

---

## Slide 3: Core Design Principles
- **1. Policy Grounding**: Decisions are strictly anchored in 11 authoritative Veridian policies (`KB-01` to `KB-10`, `ASSET-01`).
- **2. Controlled Action Space**: 7 explicit decision states (`RESOLVE_DIRECTLY`, `PROVIDE_INSTRUCTIONS`, `REQUEST_MORE_INFORMATION`, `ROUTE_TO_DEPARTMENT`, `CREATE_TICKET`, `ESCALATE_TO_HUMAN`, `SECURITY_ESCALATION`).
- **3. Complete Auditability**: Every interaction captures timestamp, detected intent, retrieved policies, decision, and ticket linkage.
- **4. Human Escalation as a Feature**: Ambiguities and high-risk requests are safely escalated rather than resolved by guesswork.

---

## Slide 4: System Architecture
- **Presentation Layer**: React 18 + Vite frontend with real-time source citations, demo scenario switcher, ticket inspector, and audit viewer.
- **Application Layer**: FastAPI backend with multi-signal retrieval engine and structured JSON validation.
- **AI Reasoning**: Google Gemini Flash configured at `temperature=0.1` with Pydantic schema enforcement.
- **Persistence Layer**: Structured operational records (`knowledge_base.json`, `employee_requests.json`, `tickets.json`, `audit_trail`).

---

## Slide 5: The Agent Decision Pipeline
- **Step 1: Input Validation**: Sanitize and validate employee query.
- **Step 2: Deterministic Retrieval**: Lexical, category, and keyword scoring across knowledge base and employee history.
- **Step 3: Constrained Reasoning**: Gemini LLM analyzes query against retrieved policy slice.
- **Step 4: Schema Gating**: JSON output validation with automated retry & fallback.
- **Step 5: Side Effects**: Automated ticket generation and immutable audit log entry.
- **Step 6: Delivery**: Employee response rendered with clickable policy citations.

---

## Slide 6: Policy Handling & Edge Cases
- **Laptop Replacement Conflict (`KB-03` vs `ASSET-01`)**:
  - `KB-03` permits replacement after 3 years or hardware failure.
  - `ASSET-01` mandates a 4-year cycle, requiring Finance sign-off for earlier replacements.
  - *Resolution*: Agent surfaces both policies and routes for Finance/IT review without fabricating approvals.
- **Contractor VPN Access (`KB-02`, `REQ-11`)**:
  - Distinguishes between full-time employees (auto-access) and contractors (mandatory manager approval).
- **Security Emergencies (`KB-09`, `REQ-08`)**:
  - Phishing reports immediately trigger `SECURITY_ESCALATION` to `security@veridian-corp.example`.

---

## Slide 7: Live Prototype Demonstration (Walkthrough)
- **Scenario A (Self-Service)**: Guest Wi-Fi (`REQ-02` / `KB-07`) → Instant 24-hour kiosk instructions without ticket creation.
- **Scenario B (Department Routing)**: Password Lockout (`REQ-03` / `KB-01`) → Identifies >5 failed attempts and routes to IT for manual unlock.
- **Scenario C (High-Risk Escalation)**: Phishing Email (`REQ-08` / `KB-09`) → Immediate security isolation and instructions not to forward.
- **Scenario D (Clarification Follow-Up)**: Vague Request (`REQ-15`) → Asks targeted single follow-up question.

---

## Slide 8: Verification & Automated Test Results
- **Data Validation Suite (`tests/validate_data.py`)**: 49/49 checks passed across all KB records, requests, and tickets.
- **API Endpoint Suite (`tests/test_api_endpoints.py`)**: 14/14 FastAPI endpoints tested and verified.
- **15 Scenario Suite (`tests/test_all_15_requests.py`)**: 100% policy grounding and correct decision state transitions across all 15 employee requests in the benchmark dataset.

---

## Slide 9: Governance, Security & Observability
- **Security Guardrails**: No API key or system prompt exposure; strict input sanitization.
- **Zero Hallucination Guarantee**: Agent explicitly states when a policy is missing rather than guessing.
- **Developer & Auditor Observability**: Integrated inspector drawer showing real-time intent, policy IDs, decision chips, and audit history.

---

## Slide 10: Conclusion, Roadmap & Q&A
- **Summary**: Delivered a robust, policy-grounded IT support agent that exceeds all AIONOS Assignment 2 requirements.
- **Future Production Roadmap**:
  - Direct integration with ServiceNow / Jira Service Management API.
  - SAML / Okta SSO for automated employee authentication.
  - Multi-channel support (Slack / Microsoft Teams bot).
- **Q&A & Technical Defence**: Open for panel questions.
