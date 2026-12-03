# AI Tools & LLM Usage Documentation
# Veridian IT Support Agent — AIONOS Assignment 2

This document provides a transparent and detailed account of the AI models, APIs, developer tools, and prompt engineering strategies utilized in the creation, testing, and operation of the **Veridian IT Support Agent**.

---

## 1. Primary AI Foundation Models & APIs

### 1.1. Model Selection
- **Primary Inference Model**: `Google Gemini Flash` (`gemini-flash-latest` / `gemini-3.6-flash`).
- **Secondary Fallback Models**: `gemini-3.5-flash`, `gemini-3.7-flash`, `gemini-3.1-flash-lite`.
- **Inference SDK**: `google-genai` Python SDK (`v1.0.0+`).
- **Execution Endpoint**: Google Gemini API via Google AI Studio.

### 1.2. Model Hyperparameters & Configuration
- **Temperature**: `0.1` (Set to near-zero to guarantee factual grounding, prevent creative embellishment, and ensure deterministic JSON structure).
- **Max Output Tokens**: `1024` (Sufficient for structured JSON response payloads).
- **Output Mode**: Strict JSON Schema generation conforming to `AgentDecision` Pydantic model.
- **System Instructions**: Grounded constraint wrapper ensuring strict adherence to the Assignment 2 Data Pack.

---

## 2. Prompt Engineering & Grounding Architecture

### 2.1. System Prompt Strategy
The system prompt in `backend/app/agent/prompt.py` is engineered with explicit guardrails:
1. **Source of Truth Directive**: Prohibits drawing upon generalized web knowledge for company-specific procedures, approval rules, or timelines.
2. **Deterministic Enum Decision Guide**: Constrains the model's action space to 7 controlled states (`RESOLVE_DIRECTLY`, `PROVIDE_INSTRUCTIONS`, `REQUEST_MORE_INFORMATION`, `ROUTE_TO_DEPARTMENT`, `CREATE_TICKET`, `ESCALATE_TO_HUMAN`, `SECURITY_ESCALATION`).
3. **Strict Citation Requirement**: Requires that `sources` array only contains IDs (`KB-01` to `KB-10`, `ASSET-01`, `REQ-XX`, `TKT-XXX`) directly present in the retrieved context.
4. **Hallucination Prevention**: Explicit rules prohibiting fabricated SLAs, invented priority ratings, or unauthorized access approvals.

### 2.2. Context Assembly Pipeline
Instead of feeding the entire database into the context window, the application uses an **in-process multi-signal retrieval engine** (`backend/app/agent/retriever.py`) that pre-filters:
- Top-k scored Knowledge Base policies.
- Historical request records matching the employee persona.
- Active tickets matching the employee or policy category.

---

## 3. Developer & Coding Tools Disclosure

In compliance with the assignment submission requirements:

| Tool | Category | Specific Role in Development |
|---|---|---|
| **Google Antigravity IDE** | AI Pair Programmer & IDE | Architecture design, FastAPI backend scaffolding, React UI development, test suite generation, and documentation authoring. |
| **Google Gemini Flash Models** | LLM Engine | Runtime natural language intent understanding, entity extraction, policy reasoning, and employee response generation. |
| **Python `pytest` & `TestClient`** | Automated Verification | Automated endpoint testing, data integrity validation, and end-to-end scenario verification for all 15 employee requests. |
| **Vite & Oxlint** | Frontend Build & Linter | Fast React bundling, JSX compilation, and client-side module bundling. |

---

## 4. Resilience & Safety Mechanisms

1. **Structured JSON Extraction & Error Recovery**:
   - `_extract_json()` strips accidental markdown code fences (````json ... ````).
   - If parsing fails, an automated single retry with an explicit formatting instruction is executed.
2. **Deterministic Fallback Safety Net**:
   - If the LLM call encounters rate limits, API connection failures, or unparseable output, the system defaults safely to `_FALLBACK_DECISION` (`ESCALATE_TO_HUMAN`).
3. **Auditability**:
   - Every inference request, detected intent, retrieved source list, LLM decision, and resulting ticket ID is immutably recorded in the audit log for complete governance.
