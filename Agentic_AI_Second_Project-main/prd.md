Product Requirements Document
Veridian IT Support Agent

Program: Agentic AI Factory | AIONOS
Assignment: Assignment 2 — Internal Service Agent
Function: IT Support
Company: Veridian Corp
Document Type: Product Requirements Document
Status: Prototype / Assignment Build
Target Build Time: 6 hours
Primary Deliverable: Working AI-powered internal IT support agent

1. Executive Summary

The Veridian IT Support Agent is an AI-powered internal employee-support agent designed to handle common IT support requests.

The agent will allow employees to describe their problems in natural language and receive assistance based on Veridian Corp's supplied IT knowledge base and operational records.

The system will:

Understand an employee's issue.
Identify the relevant IT policy.
Retrieve relevant employee-request and ticket information.
Ask necessary follow-up questions.
Resolve simple requests.
Provide policy-based instructions.
Route requests to the appropriate department.
Escalate risky or unclear situations.
Create structured support tickets where required.
Display the source used to generate an answer.
Maintain an audit trail of agent decisions and actions.

The primary design principle is:

The supplied Veridian data is the source of truth. The agent must not invent policies, procedures, approvals, timelines, or employee information.

The data pack contains 10 IT knowledge-base policies, 15 employee requests, and an existing ticket queue that the prototype will use for grounding and testing.

2. Problem Statement

Employees frequently encounter IT problems such as:

Account lockouts
VPN problems
Laptop issues
Software installation requests
Printer problems
Mailbox capacity issues
Guest Wi-Fi requirements
Expense-system login problems
Security incidents
Work-from-home equipment requests

A traditional support workflow may require the employee to determine:

What policy applies?
Which department owns the issue?
Whether approval is required?
Whether they can resolve it themselves?
Whether a support ticket is necessary?

The assignment asks us to turn this into an agentic support experience where the employee can simply describe the issue and the system determines the appropriate next step.

3. Product Goal

Build a working prototype that demonstrates that an AI agent can reliably convert an employee's natural-language IT problem into a grounded support decision and action.

Success looks like:
Employee problem
       ↓
Understand intent
       ↓
Retrieve relevant company information
       ↓
Apply supplied policy
       ↓
Determine action
       ↓
Resolve / instruct / route / escalate
       ↓
Create ticket if required
       ↓
Show source
       ↓
Record audit trail
4. Objectives
Primary Objectives
O1 — Understand employee requests

The agent must understand natural-language IT issues rather than requiring employees to select an exact predefined category.

Example:

"I tried my password six times and now I'm locked out."

should be recognized as a password/account lockout issue.

O2 — Ground responses in company information

The agent must retrieve the appropriate policy or operational record before answering policy-based questions.

O3 — Resolve simple issues

Where the supplied policy explicitly allows self-service or direct resolution, the agent should provide the appropriate instructions.

Example:

Guest Wi-Fi credentials can be generated from the front-desk kiosk and do not require an IT ticket.

O4 — Route or escalate appropriately

The agent must not attempt to handle requests outside its authority.

For example, expense-management access is granted by Finance, while IT can assist with login/technical issues once an account already exists.

O5 — Maintain transparency

Every policy-based answer should show the source used.

O6 — Maintain auditability

The system must record what happened during an agent interaction:

User request
Detected intent
Retrieved source
Decision
Action
Ticket
Escalation
5. Non-Goals

The following are outside the scope of the prototype unless explicitly supported by the supplied data.

Not building:
A full enterprise ITSM platform
Real company authentication
Real employee account unlocking
Real VPN provisioning
Real hardware shipping
Real Finance approvals
Real Security incident investigation
Real email integration
Real enterprise directory integration
Real employee-management system
An unrestricted general-purpose chatbot

The prototype may simulate supported actions such as ticket creation, but must clearly distinguish simulated actions from real enterprise actions.

6. Source of Truth

The agent will use the following supplied sources:

Source 1 — Knowledge Base

Contains IT policies KB-01 through KB-10.

These cover:

Password Reset
VPN Access
Laptop Replacement
Software Installation
Printer Troubleshooting
Email Mailbox Quota
Guest Wi-Fi Access
Expense Software Access
Security Incident Reporting
Work-From-Home Equipment

Source 2 — Asset Management Policy

The data pack additionally provides the Finance & Assets hardware refresh policy:

Company-issued hardware follows a 4-year refresh cycle.
Early replacement outside this cycle requires Finance sign-off in addition to IT approval.
Source 3 — Employee Requests

The data pack contains 15 employee requests, including laptop issues, VPN, software, printer, phishing, mailbox, expense access, and other cases.

Source 4 — Ticket Queue

The ticket queue contains existing cases with statuses such as:

Resolved
Approved
Pending Security review
Pending Finance
Escalated to Security
Rejected

Closed tickets remain available as historical context while active tickets remain actionable.

7. Functional Requirements
FR-01 — Natural Language Input

The system shall provide a chat interface through which employees can describe their IT issue in natural language.

Example:

"My laptop won't turn on."

FR-02 — Intent Detection

The system shall classify the employee's request into an appropriate supported IT category.

Potential categories include:

Password/account
VPN
Laptop/hardware
Software
Printer
Mailbox
Guest Wi-Fi
Expense software
Security
Work-from-home equipment
Unknown/unsupported

The classification must be based on the supplied data.

8. FR-03 — Entity Extraction

Where available, the agent should identify:

Employee
Email
Request ID
Ticket ID
Issue type
Relevant system/device
Relevant facts

Example:

"I'm Karan and I've tried my password six times."

The system should recognize:

Issue: Account lockout
Failed attempts: 6
Employee: Karan
9. FR-04 — Knowledge Retrieval

The system shall retrieve relevant policy information from the supplied knowledge base.

Retrieval should prioritize:

Exact policy/category match
Relevant keywords
Semantic similarity where implemented
Existing request/ticket context

The retrieved source must be available to the response-generation layer.

10. FR-05 — Employee Request Retrieval

When an employee's issue corresponds to an existing request, the agent should use the existing request status as context.

For example, REQ-03 indicates that Karan Mehta is locked out after six password attempts and that the reset is already queued.

The agent must not treat such a request as a completely new case if the existing status provides relevant context.

11. FR-06 — Ticket Context

The system shall search the existing ticket queue when relevant.

Closed tickets can provide historical context.

Active tickets should remain actionable.

12. FR-07 — Policy-Based Resolution

When the policy provides a direct resolution, the agent should provide it.

Example — Guest Wi-Fi

Policy:

Valid for 24 hours
Employee can generate credentials from front-desk kiosk
No IT ticket required

Therefore:

Decision:
SELF_SERVICE

Action:
Direct employee to front-desk kiosk.

Ticket:
Not required.

13. FR-08 — Follow-Up Questions

The agent shall ask follow-up questions only when required information is missing.

Principle

Ask the minimum question necessary to make the next supported decision.

The agent should not ask unnecessary questions simply to make the conversation longer.

14. FR-09 — Routing

The system shall route cases to another department when the supplied policy explicitly identifies another owner.

Example

Expense software access is owned by Finance.

Therefore:

Employee:
"I need access to the expense system."

Agent:
"Access to the expense management tool is handled by Finance.
IT can assist with login or technical issues once an account exists."

15. FR-10 — Security Escalation

Security-related cases shall receive special handling.

The supplied policy states that suspected:

phishing
malware
unauthorized access

must be reported immediately to:

security@veridian-corp.example

and suspected phishing emails should not be forwarded to other employees.

The agent should therefore clearly identify the case as a Security escalation.

16. FR-11 — Ticket Creation

The system shall support structured ticket creation for issues requiring support intervention.

Example ticket:

{
  "ticket_id": "IT-0001",
  "employee": "Aditi Sharma",
  "category": "Laptop",
  "summary": "Laptop will not turn on",
  "source": ["KB-03"],
  "decision": "ESCALATE",
  "status": "Open"
}

The application-generated ticket ID is a prototype identifier and must not be presented as a real enterprise ticket ID.

17. FR-12 — Source Attribution

Every policy-based response shall display the relevant source.

Example:

Source Used

KB-02 — VPN Access

The UI should allow the reviewer to inspect the source content.

18. FR-13 — Audit Trail

The system shall record each significant agent decision.

Minimum audit fields:

Audit ID
Timestamp
Session ID
Employee
User message
Intent
Sources retrieved
Decision
Action
Ticket ID
Escalation status
Agent response
19. FR-14 — Conversation History

The system shall maintain the current conversation context.

Example:

Employee:
"My laptop is not working."

Agent:
"What issue are you seeing?"

Employee:
"The screen is flickering."

Agent:
...

The agent should use previous conversation information when determining the next action.

20. FR-15 — Unknown Requests

If the employee asks about something not covered by the supplied data:

The agent should not invent a solution.

Expected behavior:

I don't have a documented policy for this request
in the current IT support knowledge base.

I'll route this for human review.
21. FR-16 — Structured Agent Decision

The LLM should produce structured output.

Example:

{
  "intent": "vpn_issue",
  "sources": ["KB-02"],
  "decision": "PROVIDE_INSTRUCTIONS",
  "requires_escalation": false,
  "ticket_required": false,
  "response": "..."
}

The backend should validate this output before performing an action.

22. Decision States

The agent should use a controlled set of decisions.

RESOLVE_DIRECTLY

Issue can be handled using the supplied policy.

PROVIDE_INSTRUCTIONS

Employee needs to perform a documented action.

REQUEST_MORE_INFORMATION

Required information is missing.

ROUTE_TO_DEPARTMENT

Another department owns the request.

CREATE_TICKET

The issue requires a support case.

ESCALATE_TO_HUMAN

The case requires human review.

SECURITY_ESCALATION

Security incident requires immediate escalation.

23. Business Rules
BR-01 — Password

After more than 5 failed attempts, the employee is locked out and must contact IT for manual unlock. No approval is required.

BR-02 — VPN

Full-time employees receive VPN access automatically.

Contractors require manager approval through the access request form.

Credentials expire every 90 days and must be renewed by the employee.

BR-03 — Laptop

Replacement is available after 3 years or earlier in case of verified hardware failure.

Requests should be raised at least two weeks before intended replacement.

BR-04 — Hardware Refresh

Standard company hardware refresh cycle is 4 years.

Early replacement outside this cycle requires Finance sign-off in addition to IT approval.

BR-05 — Software

Non-catalog software requires Security review, with a stated 3–5 business-day review period.

BR-06 — Printer

The documented troubleshooting sequence is:

Check queue
↓
Restart print spooler
↓
If still failing → ticket with asset tag

BR-07 — Mailbox

Default quota is 25GB.

Quota increases require manager approval and are capped at 50GB.

BR-08 — Guest Wi-Fi

24-hour credentials can be generated from the front-desk kiosk without an IT ticket.

BR-09 — Expense Software

Finance grants access.

IT handles login/technical problems once an account exists.

BR-10 — Security

Security incidents must be reported immediately to the supplied Security address.

BR-11 — WFH Equipment

More than 3 days/week remote work qualifies an employee for the one-time equipment allowance, subject to manager sign-off and Finance processing.

24. Agent Architecture

Recommended architecture:

                  ┌─────────────────────┐
                  │      Employee      │
                  └──────────┬──────────┘
                             │
                             ▼
                  ┌─────────────────────┐
                  │   React Frontend    │
                  └──────────┬──────────┘
                             │
                             ▼
                  ┌─────────────────────┐
                  │     FastAPI API     │
                  └──────────┬──────────┘
                             │
                             ▼
                  ┌─────────────────────┐
                  │   Agent Orchestrator│
                  └──────────┬──────────┘
                             │
          ┌──────────────────┼──────────────────┐
          ▼                  ▼                  ▼
   ┌─────────────┐   ┌──────────────┐   ┌──────────────┐
   │ Knowledge   │   │ Employee     │   │ Ticket       │
   │ Base        │   │ Requests     │   │ Queue        │
   └─────────────┘   └──────────────┘   └──────────────┘
          │                  │                  │
          └──────────────────┼──────────────────┘
                             ▼
                  ┌─────────────────────┐
                  │   Decision Engine   │
                  └──────────┬──────────┘
                             │
              ┌──────────────┼──────────────┐
              ▼              ▼              ▼
          Resolve         Route          Escalate
              │              │              │
              └──────────────┼──────────────┘
                             ▼
                  ┌─────────────────────┐
                  │ Ticket + Audit Log  │
                  └─────────────────────┘
25. AI Architecture

The LLM should not be treated as the entire application.

LLM responsibilities
Intent understanding
Natural-language interpretation
Entity extraction
Selecting relevant retrieved information
Generating employee-facing responses
Application responsibilities
Retrieval
Data access
Policy enforcement
Ticket creation
Audit logging
Output validation
Escalation enforcement

This creates a safer architecture:

LLM proposes
      ↓
Backend validates
      ↓
Application executes

rather than:

LLM decides everything
      ↓
Application blindly executes
26. Data Architecture

For the six-hour prototype, a lightweight data layer is sufficient.

Recommended:

/data
   knowledge_base.json
   employee_requests.json
   tickets.json
   audit_logs.json

A full production database is not required by the supplied assignment.

27. Suggested API Specification
POST /api/chat
Request
{
  "message": "My VPN stopped working.",
  "employee_id": "sanjay.oberoi@veridian-corp.example",
  "session_id": "session-001"
}
Response
{
  "response": "Your VPN credentials may have expired...",
  "intent": "vpn_issue",
  "decision": "PROVIDE_INSTRUCTIONS",
  "sources": ["KB-02"],
  "ticket_created": false,
  "escalated": false
}
POST /api/tickets

Creates a prototype support ticket.

GET /api/tickets

Returns ticket list.

GET /api/tickets/{ticket_id}

Returns individual ticket.

GET /api/audit

Returns audit history.

GET /api/knowledge-base

Returns available policies.

GET /api/health

Returns application health.

28. User Interface Requirements
Main Dashboard

The main interface should contain:

Header

Veridian IT Support Agent

Conversation area

Employee ↔ Agent conversation.

Context panel

Display:

Employee
Request
Current Ticket

when known.

Decision panel

Display:

Decision:
PROVIDE INSTRUCTIONS

Escalation:
No

Ticket:
Not required
Source panel

Display:

KB-02 — VPN Access
Audit panel

Display chronological events.

29. Demo Scenario Panel

For a six-hour assignment, a demo panel will be highly useful.

Suggested buttons:

[ Password Lockout ]

[ Expired VPN ]

[ Guest Wi-Fi ]

[ Phishing ]

[ Printer Issue ]

[ Expense Access ]

[ Laptop Issue ]

[ WFH Monitor ]

These should inject test prompts into the normal chat flow rather than bypassing the agent.

30. Employee Request Test Matrix

The supplied data provides 15 important test cases.

Request	Primary Area
REQ-01	Laptop
REQ-02	Guest Wi-Fi
REQ-03	Password
REQ-04	Software
REQ-05	VPN
REQ-06	Printer
REQ-07	WFH equipment
REQ-08	Security
REQ-09	Mailbox
REQ-10	Admin access
REQ-11	Contractor VPN
REQ-12	Expense software
REQ-13	Laptop
REQ-14	Software
REQ-15	Unknown/insufficient information

These requests are explicitly present in the supplied data.

31. Existing Ticket Integration

The system should also understand existing ticket records.

Examples include:

Resolved VPN credential issue
Approved laptop replacement
Pending Security software request
Approved mailbox quota increase
Pending Finance home-office equipment
Security investigation
Rejected admin-access request

This allows the agent to demonstrate that it can reason from current operational context, not only static policy.

32. Error Handling Requirements

The system shall gracefully handle:

Empty input
Unknown issue
Missing employee
Missing policy
Retrieval failure
LLM failure
Invalid LLM output
Duplicate ticket creation
Backend failure

The application must never expose raw stack traces to the employee.

33. Hallucination Prevention

The agent must follow:

Rule

If the source data does not support a claim, do not make the claim.

For example:

Employee:

"How long does IT normally take to fix my laptop?"

If the supplied data does not specify an IT laptop-fix SLA:

The agent should say:

"The supplied IT support information does not specify a repair timeline."

It should not invent:

"IT usually fixes laptops within 24 hours."

34. Security Requirements

API credentials must never be committed to GitHub.

Use:

.env

and:

.env.example

The .env file must be included in .gitignore.

The application must not expose:

API keys
System prompts
Internal secrets
Hidden reasoning
35. Audit Requirements

Example:

AUDIT-001

Timestamp:
2026-09-20 18:42

Employee:
Sanjay Oberoi

Input:
"My VPN stopped working."

Intent:
VPN Issue

Sources:
KB-02
REQ-05

Decision:
PROVIDE_INSTRUCTIONS

Escalated:
No

Ticket:
None
36. Assumptions

The PRD permits the following technical assumptions, not new business rules:

JSON can be used for prototype persistence.
Generated ticket IDs are prototype IDs.
The prototype does not connect to real Veridian systems.
The supplied data pack is the business source of truth.
The LLM is used for language understanding rather than unrestricted policy invention.
Existing ticket records are treated according to their supplied status.
No unsupported SLA, priority, or approval rule will be invented.
37. Technology Stack

Recommended:

Frontend
React
Vite
CSS
Backend
Python
FastAPI
Pydantic
AI
LLM API
Structured output
Data
JSON
Development
Git
GitHub

Optional:

Embedding/vector retrieval
Docker

Only add optional infrastructure if it improves the prototype without risking the six-hour deadline.

38. Repository Structure
veridian-it-support-agent/
│
├── frontend/
│
├── backend/
│   ├── app/
│   │   ├── main.py
│   │   ├── agent/
│   │   ├── retrieval/
│   │   ├── decision/
│   │   ├── tickets/
│   │   ├── audit/
│   │   └── models/
│   │
│   └── data/
│       ├── knowledge_base.json
│       ├── employee_requests.json
│       └── tickets.json
│
├── docs/
│   ├── architecture.md
│   ├── process-flow.md
│   ├── assumptions.md
│   └── ai-tools.md
│
├── tests/
│
├── README.md
├── .env.example
└── .gitignore
39. Development Phases

Because the assignment has a 6-hour limit, development should be incremental.

Phase 1 — Requirement & Data Analysis

Goal: Understand the complete dataset.

Deliver:

Requirements list
Policy list
Request list
Ticket list
Decision categories
Phase 2 — Data Preparation

Create structured JSON files.

Test that all supplied records are preserved.

Phase 3 — Backend

Build FastAPI.

Implement:

/health
/knowledge-base
/requests
/tickets
Phase 4 — Retrieval

Build policy/request/ticket retrieval.

Test retrieval independently.

Phase 5 — Agent

Add LLM.

Implement:

Intent
→ Entities
→ Sources
→ Decision
→ Response
Phase 6 — Decision Engine

Validate LLM decisions against supported business rules.

Phase 7 — Ticket + Audit

Implement:

Ticket creation
Audit logging
Phase 8 — Frontend

Build:

Chat
Source
Decision
Ticket
Audit
Demo scenarios
Phase 9 — Integration

Connect the complete workflow.

Phase 10 — Testing

Test all 15 supplied employee requests.

Phase 11 — Documentation

Create:

README
Architecture
Process flow
Assumptions
AI tools
Phase 12 — Submission

Prepare:

GitHub
Demo video
10-slide PPT
Final working prototype
40. Acceptance Criteria

The prototype will be considered successful when:

Core Agent
 Understands natural-language IT requests
 Identifies relevant intent
 Retrieves relevant policy
 Uses employee/ticket context
 Does not invent unsupported policies
 Asks necessary follow-up questions
 Resolves simple requests
 Routes requests appropriately
 Escalates risky/unclear requests
Ticketing
 Creates structured tickets
 Displays ticket status
 Links relevant request/source
Transparency
 Shows source used
 Shows decision
 Shows escalation status
 Maintains audit trail
Quality
 Handles invalid input
 Handles LLM failure
 Handles unknown requests
 Does not expose secrets
 Does not crash during demo
Assignment
 Working prototype
 Architecture
 Process flow
 Sources
 Assumptions
 AI tools documentation
 GitHub repository
 Demo video
 10-slide PPT
41. Success Metrics

Since this is a prototype rather than a production ITSM system, success should be measured primarily through correctness and explainability.

M1 — Policy Grounding

Agent answers should be supported by the supplied source material.

M2 — Correct Routing

Requests owned by another department should not be incorrectly handled by IT.

M3 — Correct Escalation

Security and unsupported/unclear cases should be escalated appropriately.

M4 — Source Transparency

Reviewer should be able to identify why the agent produced its answer.

M5 — Auditability

A reviewer should be able to reconstruct the agent's decision from the audit trail.

M6 — Demo Reliability

The prototype should run consistently through the prepared demonstration scenarios.

42. Risks and Mitigations
Risk	Mitigation
LLM hallucination	Retrieval + strict system prompt + decision validation
Incorrect routing	Deterministic decision layer
Invalid LLM JSON	Schema validation
Dataset errors	Data validation script
API failure	Graceful fallback
Scope creep	Prioritize mandatory requirements
Too much infrastructure	Use lightweight JSON storage
Weak demo	Prepare deterministic test scenarios
Reviewer asks "why?"	Source + decision + audit panels
Six-hour deadline	Build phase-by-phase
43. Final Product Flow

The final system should demonstrate:

                 EMPLOYEE
                    │
                    ▼
             Natural Language
                    │
                    ▼
             ┌──────────────┐
             │ Intent       │
             │ Detection    │
             └──────┬───────┘
                    │
                    ▼
             ┌──────────────┐
             │ Retrieval    │
             └──────┬───────┘
                    │
       ┌────────────┼─────────────┐
       ▼            ▼             ▼
    Policies     Requests      Tickets
       │            │             │
       └────────────┼─────────────┘
                    ▼
             ┌──────────────┐
             │ Policy /     │
             │ Decision     │
             └──────┬───────┘
                    │
        ┌───────────┼───────────┐
        ▼           ▼           ▼
      Resolve      Route      Escalate
        │           │           │
        └───────────┼───────────┘
                    ▼
             Create Ticket
                    │
                    ▼
             Show Source
                    │
                    ▼
              Audit Trail
44. Product Principle

The central product principle is:

The agent should not simply answer the employee. It should understand the issue, ground its decision in the supplied company information, take the appropriate supported action, and leave an auditable record of what it did.

That is what turns the project from a basic RAG chatbot into an Internal Service Agent suitable for the AIONOS assignment.