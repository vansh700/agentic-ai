"""
Retriever — searches Knowledge Base, Employee Requests, and Ticket Queue
given a user message. Returns structured context for the prompt builder.

This is application-controlled retrieval; the LLM does NOT perform
raw data access directly.
"""

from __future__ import annotations
import re
import logging
from dataclasses import dataclass, field

from ..data_store import store
from ..models.schemas import KnowledgeBaseEntry, EmployeeRequest, Ticket

logger = logging.getLogger(__name__)

# ── Category keyword map (for intent-to-KB routing) ───────────────────────────

_CATEGORY_PATTERNS: list[tuple[str, list[str]]] = [
    ("Password Reset",           ["password", "locked", "lockout", "login", "credentials", "account locked", "failed attempt"]),
    ("VPN Access",               ["vpn", "virtual private network", "remote access", "connection", "credentials expired", "vpn not working"]),
    ("Laptop Replacement",       ["laptop", "computer", "device", "screen", "flickering", "won't turn on", "dead", "broken", "hardware failure", "replacement"]),
    ("Software Installation",    ["software", "install", "application", "app", "catalog", "figma", "grammarly", "browser extension", "extension", "program"]),
    ("Printer Troubleshooting",  ["printer", "print", "printing", "queue", "spooler", "not printing", "stuck", "paper jam"]),
    ("Email Mailbox Quota",      ["mailbox", "email", "inbox", "quota", "storage", "full", "archive", "25gb", "50gb", "outlook"]),
    ("Guest Wi-Fi Access",       ["wifi", "wi-fi", "wireless", "guest", "visitor", "internet", "kiosk", "network access"]),
    ("Expense Software Access",  ["expense", "expense software", "expense system", "concur", "reimbursement", "finance", "expense tool"]),
    ("Security Incident Reporting", ["phishing", "malware", "virus", "suspicious email", "hacked", "breach", "ransomware", "unauthorized access", "attack", "scam", "security incident"]),
    ("Work-From-Home Equipment", ["wfh", "work from home", "home office", "monitor", "chair", "remote work", "home setup", "equipment allowance"]),
    ("Asset Management Policy",  ["asset", "4 year", "4-year", "hardware refresh", "refresh cycle", "finance sign-off", "early replacement"]),
]


@dataclass
class RetrievalResult:
    """Structured context returned from retrieval — fed directly into the prompt."""
    kb_entries: list[KnowledgeBaseEntry] = field(default_factory=list)
    employee_requests: list[EmployeeRequest] = field(default_factory=list)
    tickets: list[Ticket] = field(default_factory=list)
    matched_employee_name: str | None = None
    matched_employee_email: str | None = None


def _tokenize(text: str) -> set[str]:
    """Lower-case, split on non-alpha-numeric boundaries."""
    return set(re.findall(r"[a-z0-9']+", text.lower()))


def _score_kb(entry: KnowledgeBaseEntry, query_tokens: set[str], raw_query: str) -> int:
    """Multi-signal relevance score for a KB entry."""
    score = 0
    raw_lower = raw_query.lower()

    # Keyword hits
    for kw in entry.keywords:
        kw_lower = kw.lower()
        if kw_lower in raw_lower:
            score += 4 if len(kw_lower) > 6 else 2

    # Token overlap with title / category
    entry_tokens = _tokenize(entry.title + " " + entry.category)
    overlap = query_tokens & entry_tokens
    score += len(overlap) * 3

    # Policy text token overlap
    policy_tokens = _tokenize(entry.policy)
    score += len(query_tokens & policy_tokens)

    return score


def _extract_name_from_message(message: str) -> str | None:
    """
    Heuristic: extract a person's name from phrases like
    "I'm Karan", "I am Priya", "My name is Rahul".
    """
    patterns = [
        r"i[' ]?m\s+([A-Z][a-z]+)",
        r"i am\s+([A-Z][a-z]+)",
        r"my name is\s+([A-Z][a-z]+)",
        r"this is\s+([A-Z][a-z]+)",
    ]
    for pat in patterns:
        m = re.search(pat, message, re.IGNORECASE)
        if m:
            return m.group(1).strip()
    return None


def retrieve(
    message: str,
    employee_id: str | None = None,
    employee_name: str | None = None,
    conversation_history: list | None = None,
    top_k_kb: int = 3,
) -> RetrievalResult:
    """
    Main retrieval function. Given a user message (and optional employee context),
    returns the most relevant KB entries, employee requests, and tickets.

    Called by the orchestrator BEFORE the LLM is invoked.
    The LLM never queries the data store directly.
    """
    result = RetrievalResult()
    query_tokens = _tokenize(message)

    # ── 1. KB retrieval ───────────────────────────────────────────────────────
    scored_kb: list[tuple[int, KnowledgeBaseEntry]] = []
    for entry in store.get_all_kb():
        score = _score_kb(entry, query_tokens, message)
        if score > 0:
            scored_kb.append((score, entry))

    scored_kb.sort(key=lambda x: x[0], reverse=True)
    result.kb_entries = [e for _, e in scored_kb[:top_k_kb]]
    logger.info(f"KB retrieval: {[(e.id, s) for s, e in scored_kb[:top_k_kb]]}")

    # If nothing matched by keyword, check category patterns
    if not result.kb_entries:
        for category, patterns in _CATEGORY_PATTERNS:
            if any(p in message.lower() for p in patterns):
                matches = store.get_kb_by_category(category)
                if matches:
                    result.kb_entries = matches[:1]
                    break

    # ── 2. Employee request retrieval ─────────────────────────────────────────
    # Determine who we're looking for
    lookup_name: str | None = None
    lookup_email: str | None = None

    if employee_id and "@" in employee_id:
        lookup_email = employee_id
    elif employee_name:
        lookup_name = employee_name

    # Try to extract name from message if still unknown
    if not lookup_name and not lookup_email:
        extracted = _extract_name_from_message(message)
        if extracted:
            lookup_name = extracted

    if lookup_email:
        reqs = store.get_requests_by_employee(lookup_email)
        result.matched_employee_email = lookup_email
    elif lookup_name:
        reqs = store.get_requests_by_employee(lookup_name)
        result.matched_employee_name = lookup_name
    else:
        reqs = []

    if reqs:
        # Prioritize requests matching the KB categories found
        kb_categories = {e.category.lower() for e in result.kb_entries}
        matching = [r for r in reqs if r.category.lower() in kb_categories]
        result.employee_requests = (matching or reqs)[:2]
        logger.info(f"Employee requests found: {[r.request_id for r in result.employee_requests]}")

    # ── 3. Ticket retrieval ───────────────────────────────────────────────────
    tickets: list[Ticket] = []

    # Search by explicit TKT-XXX mention in message
    explicit_tkt_ids = re.findall(r"\bTKT-\d+\b", message, re.IGNORECASE)
    for t_id in explicit_tkt_ids:
        found = store.get_ticket_by_id(t_id.upper())
        if found and found not in tickets:
            tickets.append(found)

    # Search by requesting employee only (never leak another employee's ticket)
    if lookup_email or lookup_name:
        key = lookup_email or lookup_name
        for t in store.get_tickets_by_employee(key):  # type: ignore[arg-type]
            if t not in tickets:
                tickets.append(t)

    # Prioritise active tickets
    active = [t for t in tickets if t.active]
    closed = [t for t in tickets if not t.active]
    result.tickets = (active + closed)[:3]
    logger.info(f"Tickets found: {[t.ticket_id for t in result.tickets]}")

    return result
