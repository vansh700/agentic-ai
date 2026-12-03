# Assumptions & Constraints
# Veridian IT Support Agent — AIONOS Assignment 2

This document details all business, technical, operational, and architectural assumptions made during the design, development, and validation of the **Veridian IT Support Agent**.

---

## 1. Business & Policy Assumptions

1. **Authoritative Source of Truth**:
   - The Assignment 2 Data Pack (Knowledge Base policies `KB-01` through `KB-10`, Asset Management Policy `ASSET-01`, Employee Requests `REQ-01` through `REQ-15`, and the initial Ticket Queue) constitutes the **sole and absolute source of truth**.
   - No assumptions or extensions are made regarding company policies, approval chains, SLA commitments, hardware tiers, or access privileges beyond what is explicitly written in the data pack.

2. **No Fabricated SLAs or Priority Levels**:
   - The data pack does not define numeric SLA response time windows (e.g., "4 hours", "24 hours") or severity level tiers (e.g., "P1", "P2", "Critical") except for the 3–5 business day Security Review timeline noted in `KB-04` for non-catalog software.
   - The system strictly refuses to invent or display arbitrary SLA metrics to users.

3. **Handling of Policy Ambiguities & Edge Cases**:
   - **Laptop Replacement Policy Conflict (`KB-03` vs `ASSET-01`)**: `KB-03` permits replacement after 3 years of service or upon verified hardware failure. `ASSET-01` dictates that company-issued hardware follows a 4-year refresh cycle and that early replacement outside this cycle requires Finance sign-off. When an issue falls into this overlap (e.g., a 2- or 3-year-old laptop with hardware issues), the agent references both policies, flags the Finance sign-off requirement, and creates an escalatable ticket for human review rather than guessing approval.
   - **Contractor VPN Requests (`KB-02`, `REQ-11`)**: Full-time employees have automated VPN access; contractors strictly require manager approval and an access request form. When a contractor's manager is unspecified, the agent requests the manager's contact details rather than assuming automated access.
   - **Expense System Access vs Login (`KB-08`, `REQ-12`)**: New expense tool access is strictly owned and approved by Finance. IT Support only handles technical/login issues for existing accounts. When an employee experiences login issues, the agent verifies existing account status before routing.
   - **Security Incidents (`KB-09`, `REQ-08`)**: All suspected phishing, malware, or unauthorized access incidents trigger immediate `SECURITY_ESCALATION` to `security@veridian-corp.example`. The agent strictly instructs employees *not* to click links or forward suspicious emails.

---

## 2. Technical & Architectural Assumptions

1. **Persistence Model**:
   - JSON files in `backend/app/data/` (`knowledge_base.json`, `employee_requests.json`, `tickets.json`) serve as the prototype persistence layer.
   - The in-memory `DataStore` manages thread-safe CRUD operations and preserves audit trail entries for the lifecycle of the application.

2. **Prototype Identifier Generation**:
   - Generated ticket IDs (`TKT-009`, `TKT-010`, etc.) and session IDs (`session-xxxxxxxx`) are prototype-scoped identifiers designed for demo tracking and auditable verification, not live enterprise ITSM system IDs (e.g., ServiceNow/Jira).

3. **Multi-Signal Lexical & Semantic Retrieval**:
   - Given the clean, focused scope of 11 enterprise policies, deterministic multi-signal retrieval (combining keyword metadata matching, tokenized category overlap, and policy text scoring) provides 100% precision with zero vector database latency or embedding drift.

4. **Structured Decision Contract**:
   - The LLM is constrained to output strict JSON conforming to the `AgentDecision` schema. The backend application validates all enum decisions against `VALID_DECISIONS` and executes all state mutations (ticket creation, audit logging) independently.

5. **No External System Connectivity**:
   - No external Active Directory, Microsoft Exchange, Okta, or SAP systems are connected in this prototype. Operational actions are simulated through structured ticket queue state transitions and auditable decision events.

---

## 3. UI / Demo Assumptions

1. **15-Minute AIONOS Demo Readiness**:
   - The UI includes 8 one-click demo scenarios covering all critical policy paths (Password Lockout, Expired VPN, Guest Wi-Fi, Phishing Incident, Printer Troubleshooting, Expense Tool, Laptop Replacement, WFH Equipment).
   - A Developer/Inspector drawer provides complete observability into the active intent, retrieved policy IDs, controlled decision state, and immutable audit trail.
