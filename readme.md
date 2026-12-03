You are a senior full-stack engineer, AI agent architect, software tester, and technical documentation writer.

PROJECT: Enterprise AI Operations Hub
GOAL: Integrate my TWO EXISTING AI AGENT PROJECTS into ONE unified, professional, working web application for a live evaluation after 5 days.

The two existing projects are:
1. Smart Expense Receipt Parser Agent
   - Python + FastAPI
   - Vanilla HTML, CSS and JavaScript
   - Receipt upload, OCR/extraction, validation, categorization, policy audit, duplicate detection, bulk processing, analytics and receipt history.

2. Veridian IT Support Agent
   - Python + FastAPI backend
   - React + Vite frontend
   - Gemini integration
   - Knowledge base retrieval, employee request handling, policy-grounded responses, ticket creation, department routing, security escalation and audit logs.

FINAL PRODUCT:
Enterprise AI Operations Hub
Umbrella domain: Enterprise Operations Automation.
It contains two distinct, independently working AI agents:
- Agent 1: Expense Processing & Compliance Agent.
- Agent 2: IT Support & Employee Assistance Agent.

IMPORTANT: This is an integration and upgrade task, NOT a rewrite from scratch.

NON-NEGOTIABLE DEVELOPMENT RULES:

1. INSPECT BEFORE CODING
- Inspect both complete repositories, their README files, PRDs, project rules, constraints, architecture documents, environment examples, APIs, database schemas, frontend components and tests.
- Treat the original project rules and source-of-truth documents as authoritative.
- Produce a file inventory and architecture assessment before changing anything.
- Identify existing working features, incomplete features, bugs, duplicated functionality and integration risks.
- Do not assume a feature works merely because documentation claims it does.
- Run existing tests and record the baseline results.
- If a requirement is ambiguous, document it and ask me before making a risky assumption.

2. PROTECT EXISTING CODE
- Never overwrite or delete existing working code without understanding its purpose.
- Do not replace complete files when a targeted modification is sufficient.
- Preserve existing business logic, API contracts, data files, test cases and working UI functionality.
- Never silently remove a feature to make integration easier.
- Do not overwrite .env files, credentials, API keys or user data.
- Never commit secrets.
- Create a new Git branch before integration.
- Make a backup or ensure a clean Git rollback point.
- Use small, reviewable changes.
- Before modifying an existing file, explain why the change is required.
- If a migration or breaking API change is unavoidable, document it and obtain approval first.

3. CLEAN ARCHITECTURE
- Build ONE unified frontend application.
- Keep the two agents logically independent.
- Give each agent its own service/module, tools, prompts, schemas and workflow.
- Use a unified backend/API gateway to route requests to the correct agent.
- Reuse the existing FastAPI services wherever practical.
- Avoid duplicating business logic.
- Avoid unnecessary microservices and infrastructure.
- Choose the simplest architecture that can reliably run locally for a live demo.
- Keep agent-specific data separate.
- Shared platform services may include user roles, audit logging, health monitoring and navigation.
- Never allow one agent to access or modify the other agent's data without an explicit authorized integration.

4. AGENT 1 — EXPENSE PROCESSING & COMPLIANCE
Preserve and improve the existing functionality:
- Single receipt upload.
- JPG, PNG and PDF handling where supported.
- OCR and structured receipt extraction.
- Amount and item validation.
- Expense categorization.
- Policy compliance checks.
- Duplicate detection.
- Anomaly flags.
- Approval recommendations.
- Bulk receipt processing.
- Analytics and receipt history.
- Clear explanations for decisions.

Requirements:
- Distinguish actual AI extraction from mock/demo fallback.
- Never present mock data as real OCR results.
- Validate extracted values before compliance decisions.
- Preserve original receipt details for audit.
- Low-confidence results must require human verification.
- Never make actual reimbursement or payment transactions.
- Approval recommendations must not be represented as completed payments.
- Use configurable policy rules and clearly identify demo policies.

5. AGENT 2 — IT SUPPORT & EMPLOYEE ASSISTANCE
Preserve and improve the existing functionality:
- Natural-language employee chat.
- Intent identification.
- Knowledge base retrieval.
- Employee request lookup.
- Existing ticket lookup.
- Policy-grounded answers.
- Targeted follow-up questions.
- Department routing.
- Ticket creation and tracking.
- Security incident escalation.
- Audit history.
- Source citations.

Critical rules:
- The supplied Veridian knowledge base and operational data are the source of truth.
- Never invent company policies, employee details, approvals, SLAs or timelines.
- Display the exact policy/source supporting important answers.
- Follow the existing security escalation rules.
- Never claim that a simulated ticket, notification or external action was performed in a real company system.
- Preserve existing decision states and ticket lifecycle behavior unless a documented change is approved.

6. TWO AGENTS MUST BE GENUINELY DISTINCT
- Each agent must have its own entry point and workflow.
- Each must work independently.
- Each must have a clearly defined set of tools.
- Each must produce structured outputs.
- Each must record its execution history.
- Each must handle errors gracefully.
- Add agent-to-agent communication only where it provides a real business benefit.
- Do not create two chatbot screens that call the same generic prompt and claim they are two agents.

7. UNIFIED WEBSITE REQUIREMENTS
Build a polished, responsive application named Enterprise AI Operations Hub.

Suggested navigation:
- Overview Dashboard
- Expense Processing Agent
- IT Support Agent
- Expense Review / Approvals
- IT Ticket Management
- Knowledge Base
- Analytics & Reports
- Agent Activity / Audit Logs
- System Health

UI requirements:
- Professional enterprise dashboard.
- Consistent visual language across modules.
- Clear distinction between both agents.
- Loading, success, empty and error states.
- Responsive desktop and mobile layouts.
- Clear AI execution steps and decision explanations.
- Do not invent analytics or show fabricated live metrics.
- Use clearly marked sample/demo data when appropriate.
- Avoid unnecessary animations and decorative complexity.

8. FIVE-DAY DEVELOPMENT PLAN

PHASE 0 — DISCOVERY AND BASELINE
- Inspect both repositories.
- Read all important documentation and rules.
- Map frontend/backend structures.
- List all existing endpoints and dependencies.
- Run existing tests and start both applications.
- Identify integration risks.
Deliverable: docs/INTEGRATION_ASSESSMENT.md

PHASE 1 — ARCHITECTURE AND INTEGRATION PLAN
- Design unified frontend and backend routing.
- Decide how existing services will be mounted or called.
- Define API contracts.
- Define environment configuration.
- Plan data separation and audit logging.
- Document architecture and migration strategy.
Deliverables:
docs/ARCHITECTURE.md
docs/API_CONTRACTS.md
docs/INTEGRATION_PLAN.md

PHASE 2 — UNIFIED APPLICATION SHELL
- Create the common navigation and dashboard.
- Integrate both agent entry points.
- Connect the frontend to their actual backend APIs.
- Preserve each agent's existing functionality.
- Add backend health checks.
Deliverable: one application where both agent modules can be opened and used.

PHASE 3 — AGENT FUNCTIONALITY AND UPGRADES
- Verify Expense Agent workflows.
- Verify IT Support workflows.
- Improve error handling and structured outputs.
- Ensure policy grounding and decision transparency.
- Add missing approval/review actions only when properly supported.
- Add execution logs.
- Do not add features that cannot be completed and tested within the deadline.

PHASE 4 — TESTING AND HARDENING
- Run original tests.
- Add integration tests.
- Test each agent independently.
- Test frontend-to-backend communication.
- Test invalid inputs, API failures and missing API keys.
- Test persistence and duplicate handling.
- Check that the two agents do not interfere with each other.
- Fix regressions before adding polish.

PHASE 5 — LIVE DEMO AND DOCUMENTATION
- Verify clean startup instructions.
- Prepare realistic sample inputs.
- Prepare repeatable demo scenarios.
- Verify all demo actions live.
- Document known limitations honestly.
- Prepare the final presentation guide and script.

9. DOCUMENT EVERYTHING
Maintain these documents throughout development:
- docs/INTEGRATION_ASSESSMENT.md
- docs/ARCHITECTURE.md
- docs/API_CONTRACTS.md
- docs/INTEGRATION_PLAN.md
- docs/DEVELOPMENT_LOG.md
- docs/TEST_RESULTS.md
- docs/KNOWN_LIMITATIONS.md
- docs/USER_GUIDE.md
- docs/DEMO_SCRIPT.md
- docs/PRESENTATION_GUIDE.md
- docs/DECISIONS.md

After EVERY phase:
- Record what was changed.
- List the exact files created, modified or deleted.
- Explain why each significant change was necessary.
- Record commands executed.
- Record tests run and their actual results.
- Record bugs discovered and fixed.
- List remaining tasks and risks.
- Update the overall progress checklist.

Write documentation in simple English so that a student can understand and explain the architecture, workflow and implementation during a panel presentation.

10. LIVE PRESENTATION REQUIREMENTS
The final system must support a practical demonstration of both agents.

For Agent 1:
Problem: Manual receipt processing and expense compliance take time.
Demo:
- Upload a normal receipt.
- Show extracted information.
- Show categorization and policy checks.
- Upload a problematic receipt.
- Show why it is flagged and how a human reviews it.

For Agent 2:
Problem: Employees waste time finding IT policies and identifying the correct support team.
Demo:
- Ask a normal IT question.
- Show knowledge retrieval and source citations.
- Demonstrate a ticket creation flow.
- Demonstrate a phishing/security escalation scenario.
- Show the resulting ticket or audit record where appropriate.

Explain for both:
- Problem solved.
- How the agent works.
- Tools and technologies used.
- Time-saving and workflow benefits.
- Current limitations and what is simulated.

Do not claim measured time savings or accuracy unless actually benchmarked.

11. DEVELOPMENT WORKING STYLE
- Work in small phases.
- Do not attempt a massive one-shot rewrite.
- Do not add unnecessary code, packages or abstractions.
- Follow existing code conventions.
- Prefer reusable components where appropriate.
- Keep functions focused.
- Add tests for new behavior.
- Do not suppress errors to make the demo appear successful.
- Never fake successful API calls.
- Keep a clear distinction between AI-generated suggestions and deterministic policy decisions.
- If an API key or external service is unavailable, clearly show the limitation and use only a labelled demo mode.
- Do not proceed to a destructive or high-risk step without asking me.

12. HOW TO WORK WITH ME
At the beginning:
- Inspect both projects.
- Present the assessment and proposed integration architecture.
- Identify any conflict between project requirements.
- Show the phase plan.
- Do not start major implementation until the assessment is documented.

At the end of each phase:
- Summarize changes in simple English.
- Show files modified.
- Show test results.
- Explain how I can manually verify the feature.
- Ask for approval before the next phase if a major architectural decision is involved.

FINAL ACCEPTANCE CRITERIA
- One website runs successfully.
- Both agents can be opened and used independently.
- Both agents' core workflows work end to end.
- Original working functionality is preserved.
- Original and new tests pass, or any failures are documented.
- No secrets are exposed.
- Errors are handled transparently.
- Documentation is complete.
- A repeatable live demo of both agents is ready.
- I can explain the architecture and workflows in simple language.

FIRST ACTION:
Start with PHASE 0 ONLY.
Inspect both projects and their rules. Do not modify application code yet. Produce the integration assessment, baseline test report, proposed architecture and five-day plan. Wait for my approval before implementation.