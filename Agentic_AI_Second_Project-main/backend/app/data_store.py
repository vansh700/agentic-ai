"""
Data Store — loads and serves all JSON source data.
Single source of truth for all in-memory data access.
The agent reads from here; it never writes directly to source files.
"""

from __future__ import annotations
import json
import uuid
import logging
from datetime import datetime, timezone
from pathlib import Path
from typing import Optional

from app.models.schemas import (
    KnowledgeBaseEntry,
    EmployeeRequest,
    Ticket,
    TicketCreate,
    AuditEntry,
)

logger = logging.getLogger(__name__)

DATA_DIR = Path(__file__).parent / "data"

KB_PATH       = DATA_DIR / "knowledge_base.json"
REQUESTS_PATH = DATA_DIR / "employee_requests.json"
TICKETS_PATH  = DATA_DIR / "tickets.json"


class DataStore:
    """
    In-memory data store for the prototype.
    Source JSON files are loaded once at startup.
    Tickets and audit log are maintained in memory (runtime-only for prototype).
    """

    def __init__(self):
        self._knowledge_base: list[KnowledgeBaseEntry] = []
        self._employee_requests: list[EmployeeRequest] = []
        self._tickets: list[Ticket] = []          # seeded from JSON + runtime additions
        self._audit_log: list[AuditEntry] = []
        self._ticket_counter: int = 0
        self.load()

    # ─── Load ──────────────────────────────────────────────────────────────────

    def load(self):
        """Load all source data from JSON files. Called once at startup."""
        self._knowledge_base = self._load_json(KB_PATH, KnowledgeBaseEntry, "knowledge_base")
        self._employee_requests = self._load_json(REQUESTS_PATH, EmployeeRequest, "employee_requests")
        self._tickets = self._load_json(TICKETS_PATH, Ticket, "tickets")
        self._ticket_counter = len(self._tickets)
        logger.info(
            f"DataStore loaded — KB: {len(self._knowledge_base)} | "
            f"Requests: {len(self._employee_requests)} | "
            f"Tickets: {len(self._tickets)}"
        )

    def _load_json(self, path: Path, model, label: str) -> list:
        try:
            with open(path, "r", encoding="utf-8") as f:
                raw = json.load(f)
            records = [model(**item) for item in raw]
            logger.info(f"  Loaded {len(records)} {label} records from {path.name}")
            return records
        except FileNotFoundError:
            logger.error(f"  Data file not found: {path}")
            return []
        except Exception as e:
            logger.error(f"  Failed to load {path.name}: {e}")
            return []

    # ─── Knowledge Base ────────────────────────────────────────────────────────

    def get_all_kb(self) -> list[KnowledgeBaseEntry]:
        return self._knowledge_base

    def get_kb_by_id(self, kb_id: str) -> Optional[KnowledgeBaseEntry]:
        return next((e for e in self._knowledge_base if e.id == kb_id), None)

    def get_kb_by_category(self, category: str) -> list[KnowledgeBaseEntry]:
        cat_lower = category.lower()
        return [e for e in self._knowledge_base if cat_lower in e.category.lower()]

    def search_kb(self, query: str) -> list[KnowledgeBaseEntry]:
        """Keyword search across title, category, policy text, and keywords."""
        q = query.lower()
        results = []
        for entry in self._knowledge_base:
            score = 0
            if q in entry.title.lower():
                score += 3
            if q in entry.category.lower():
                score += 2
            if any(q in kw.lower() for kw in entry.keywords):
                score += 2
            if q in entry.policy.lower():
                score += 1
            if score > 0:
                results.append((score, entry))
        results.sort(key=lambda x: x[0], reverse=True)
        return [e for _, e in results]

    def get_load_status(self) -> dict:
        return {
            "knowledge_base": len(self._knowledge_base),
            "employee_requests": len(self._employee_requests),
            "tickets": len(self._tickets),
            "audit_entries": len(self._audit_log),
        }

    # ─── Employee Requests ─────────────────────────────────────────────────────

    def get_all_requests(self) -> list[EmployeeRequest]:
        return self._employee_requests

    def get_request_by_id(self, request_id: str) -> Optional[EmployeeRequest]:
        return next((r for r in self._employee_requests if r.request_id == request_id), None)

    def get_requests_by_employee(self, name_or_email: str) -> list[EmployeeRequest]:
        q = name_or_email.lower()
        return [
            r for r in self._employee_requests
            if q in r.employee_name.lower() or q in r.employee_email.lower()
        ]

    def get_requests_by_category(self, category: str) -> list[EmployeeRequest]:
        cat_lower = category.lower()
        return [r for r in self._employee_requests if cat_lower in r.category.lower()]

    # ─── Tickets ───────────────────────────────────────────────────────────────

    def get_all_tickets(self) -> list[Ticket]:
        return self._tickets

    def get_active_tickets(self) -> list[Ticket]:
        return [t for t in self._tickets if t.active]

    def get_closed_tickets(self) -> list[Ticket]:
        return [t for t in self._tickets if not t.active]

    def get_ticket_by_id(self, ticket_id: str) -> Optional[Ticket]:
        return next((t for t in self._tickets if t.ticket_id == ticket_id), None)

    def get_tickets_by_employee(self, name_or_email: str) -> list[Ticket]:
        q = name_or_email.lower()
        return [
            t for t in self._tickets
            if q in t.employee.lower() or (t.employee_email and q in t.employee_email.lower())
        ]

    def create_ticket(self, payload: TicketCreate) -> Ticket:
        """Create a new runtime ticket (prototype ID, not a real enterprise ticket)."""
        self._ticket_counter += 1
        ticket_id = f"TKT-{str(self._ticket_counter).zfill(3)}"
        new_ticket = Ticket(
            ticket_id=ticket_id,
            request_id=payload.request_id,
            employee=payload.employee,
            employee_email=payload.employee_email,
            issue_summary=payload.issue_summary,
            category=payload.category,
            description=payload.description,
            status="Open",
            active=True,
            linked_policy=payload.linked_policy,
            assigned_team=payload.assigned_team,
            decision=payload.decision,
            escalated=payload.escalated,
            created_at=datetime.now(timezone.utc).isoformat(),
            resolved_at=None,
            notes=None,
        )
        self._tickets.append(new_ticket)
        logger.info(f"Created ticket {ticket_id} for employee '{payload.employee}'")
        return new_ticket

    # ─── Audit Log ─────────────────────────────────────────────────────────────

    def get_all_audit(self) -> list[AuditEntry]:
        return list(reversed(self._audit_log))  # newest first

    def get_audit_entries(self) -> list[AuditEntry]:
        return self.get_all_audit()

    def add_audit_entry(self, entry: AuditEntry):
        self._audit_log.append(entry)
        logger.info(f"Audit {entry.audit_id} — {entry.decision} for session {entry.session_id}")

    def create_audit_entry(
        self,
        *,
        session_id: str,
        employee: Optional[str],
        employee_email: Optional[str],
        user_message: str,
        intent: Optional[str],
        sources: list[str],
        decision: str,
        action: str,
        ticket_id: Optional[str],
        escalated: bool,
        agent_response: str,
    ) -> AuditEntry:
        entry = AuditEntry(
            audit_id=f"AUDIT-{uuid.uuid4().hex[:8].upper()}",
            timestamp=datetime.now(timezone.utc).isoformat(),
            session_id=session_id,
            employee=employee,
            employee_email=employee_email,
            user_message=user_message,
            intent=intent,
            sources=sources,
            decision=decision,
            action=action,
            ticket_id=ticket_id,
            escalated=escalated,
            agent_response=agent_response,
        )
        self.add_audit_entry(entry)
        return entry


# Singleton instance — imported everywhere else
store = DataStore()
