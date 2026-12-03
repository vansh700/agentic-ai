# Architectural & Engineering Decisions — Enterprise AI Operations Hub

This log records key decisions, trade-offs, and sensible defaults adopted during development so they can be clearly explained during evaluation.

---

## DEC-001: Unified Modular Monolith (Single FastAPI Gateway + Single React/Vite App)
- **Date:** 2026-12-03 (Phase 1)
- **Context:** Project 1 uses FastAPI + Vanilla HTML/JS on port `8000`. Project 2 uses FastAPI + React 19/Vite on port `8001`/`5173`.
- **Decision:** Run **one unified FastAPI gateway** (`hub/backend` on port `8000`) and **one unified React 19 + Vite frontend** (`hub/frontend` on port `5173` with `/api` proxy, optionally served statically by FastAPI in production build).
- **Why:** Eliminates CORS/multi-server startup complexity for the live demo, avoids unnecessary microservices/Docker overhead, and provides one seamless enterprise dashboard.

## DEC-002: Relative-Import Reuse Instead of Duplicating Agent Code
- **Date:** 2026-12-03 (Phase 1)
- **Context:** Both projects name their Python package `app/`. Importing both into one Python process causes a module name collision.
- **Decision:** Convert internal `from app.*` imports in both existing repositories to relative imports (`from .X` / `from ..X`), and register them in `hub/backend/app/loader.py` under distinct package aliases (`expense_agent` and `veridian_agent`).
- **Why:** Reuses 100% of existing business logic with zero code duplication while keeping all original unit tests in both repositories runnable.

## DEC-003: Strict Data & Storage Isolation Between Agents
- **Date:** 2026-12-03 (Phase 1)
- **Context:** Agent 1 persists receipts in SQLite; Agent 2 loads static JSON policies/requests/tickets and records runtime tickets/audit entries.
- **Decision:** Use two separate SQLite files (`hub/data/expenses.db` and `hub/data/veridian_runtime.db`) plus Agent 2's read-only JSON knowledge base. Cross-agent communication is restricted to a read-only platform overview/activity view and a UI navigation shortcut on `KB-08` (Expense Software).
- **Why:** Prevents accidental cross-contamination of financial expense records and IT security/support tickets.

## DEC-004: Sensible Defaults for Open Phase 0 Questions
- **Date:** 2026-12-03 (Phase 1)
- **Context:** Proceeding into Phase 1 with clear defaults per project rules.
- **Defaults Adopted:**
  1. **API Keys & Demo Mode:** Support live Gemini/Anthropic keys via root `.env` when supplied, and make both agents 100% functional offline with clearly badged **Demo / Deterministic Fallback Mode** (never masquerading fallback results as live AI OCR/LLM output).
  2. **PDF Receipt Handling:** Add clean PDF text/rendering support in Agent 1 (or explicit validation error if unreadable) rather than silently failing Pillow decoding into mock data.
  3. **Git Branching:** Initialized Git on `main` (clean baseline) and switched to `integration` for all integration changes, keeping `.zip` archives untouched on disk.
  4. **Ports:** Standardized backend on `127.0.0.1:8000` and frontend dev server on `localhost:5173`.
