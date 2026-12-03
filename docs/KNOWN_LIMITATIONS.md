# Known Limitations & Prototype Boundaries

We document all prototype boundaries and limitations honestly so reviewers know exactly what is real, what is deterministic, and what is simulated.

---

## 1. Agent 1 — Expense Processing & Compliance
1. **No Real Reimbursement or Payment Execution:** Approval recommendations (`AUTO_APPROVE`, `NEEDS_REVIEW`, `REJECT`, `HUMAN_APPROVED`) never trigger real bank transfers, payroll payouts, or ERP exports (QuickBooks/SAP).
2. **Demo Policy Rules:** Limits (`$50` daily meal, `$150` daily general, `>$1,000` CFO escalation) and prohibited item keyword lists (`alcohol`, `luxury`) are configurable demo policies defined in `audit_engine.py`, not pulled from a live corporate finance ERP.
3. **Demo Fallback OCR vs. Live Vision OCR:**
   - When `GEMINI_API_KEY` or `ANTHROPIC_API_KEY` is configured, uploaded `.jpg`/`.png`/`.pdf` receipts are parsed using Vision AI.
   - When no API key is configured (or if an API call fails), Agent 1 falls back to a clearly labeled **Demo Fallback Mode** (`isMock: true`), returning deterministic sample receipt data rather than reading arbitrary image pixels.
   - Local Tesseract OCR (`pytesseract`) requires the native Tesseract binary installed on Windows; it is not bundled in this repository.
4. **Synthetic Benchmark vs. Real-World Accuracy:** The `98.0%` categorization accuracy and `0.0001 s` average latency measured by `benchmark.py` reflect our deterministic categorization/validation/audit pipeline over 100 synthetic receipts—not live Vision OCR latency or accuracy over arbitrary real-world camera photos.

---

## 2. Agent 2 — Veridian IT Support & Employee Assistance
1. **Prototype Ticket IDs & No Live ITSM:** Tickets (`TKT-009+`) are stored locally in `hub/data/veridian_runtime.db` and `DataStore`. No live ServiceNow, Jira, Active Directory, or Okta integration exists.
2. **Simulated Email / Security Notifications:** Security escalations (`SECURITY_ESCALATION`) instruct employees to contact `security@veridian-corp.example` and record an audit event—no real SMTP email is sent.
3. **Deterministic Policy Fallback Without LLM Key:** When `LLM_API_KEY` / `GEMINI_API_KEY` is absent or rate-limited, Agent 2 uses a deterministic keyword/KB-ranking fallback engine (`_generate_policy_grounded_fallback()`). It passes all 32 scenario checks for the Veridian knowledge base, though free-form phrasing outside documented policies defaults safely to `REQUEST_MORE_INFORMATION` or `ESCALATE_TO_HUMAN`.
4. **Static Knowledge Base:** Policies `KB-01`–`KB-10` and `ASSET-01` come from the supplied JSON data pack (`11` policies) and cannot be edited dynamically in the UI.

---

## 3. Platform & Deployment Scope
1. **Single-Tenant Local Prototype:** Designed for local demonstration without enterprise SSO/OAuth login or role-based authentication barriers.
2. **Local SQLite Storage:** Suitable for local demo and evaluation (`hub/data/expenses.db` and `hub/data/veridian_runtime.db`); production deployment would migrate to managed PostgreSQL and encrypted S3 object storage.
