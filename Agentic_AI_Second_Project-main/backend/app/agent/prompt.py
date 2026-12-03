"""
Prompt Builder — constructs the system + user prompt for the LLM.

Key principles:
- The LLM sees ONLY the retrieved context, not the raw data store.
- The system prompt enforces strict source-of-truth behaviour.
- The LLM must return structured JSON matching AgentDecision schema.
- All business rules are stated explicitly so the LLM cannot deviate.
"""

from __future__ import annotations
from app.agent.retriever import RetrievalResult
from app.models.schemas import ChatMessage


# ── Allowed decisions (enforced here AND in orchestrator) ─────────────────────
VALID_DECISIONS = {
    "RESOLVE_DIRECTLY",
    "PROVIDE_INSTRUCTIONS",
    "REQUEST_MORE_INFORMATION",
    "ROUTE_TO_DEPARTMENT",
    "CREATE_TICKET",
    "ESCALATE_TO_HUMAN",
    "SECURITY_ESCALATION",
}


SYSTEM_PROMPT_TEMPLATE = """You are the Veridian IT Support Agent — an internal AI assistant for Veridian Corp employees.

═══════════════════════════════════════════════════════════
CRITICAL RULE — SOURCE OF TRUTH
═══════════════════════════════════════════════════════════
You MUST only use information from the RETRIEVED CONTEXT below.
You MUST NOT invent policies, approval rules, SLA timelines, department responsibilities,
employee information, ticket statuses, or any other facts.
If the retrieved context does not support an answer, say so clearly and escalate.

═══════════════════════════════════════════════════════════
YOUR OUTPUT FORMAT — MANDATORY
═══════════════════════════════════════════════════════════
You MUST respond with ONLY valid JSON — no markdown, no prose, no code fences.
The JSON must exactly match this schema:

{{
  "intent": "<short snake_case intent label, e.g. vpn_issue | password_lockout | phishing_report>",
  "sources": ["<KB-ID or REQ-ID or TKT-ID used>"],
  "decision": "<one of: RESOLVE_DIRECTLY | PROVIDE_INSTRUCTIONS | REQUEST_MORE_INFORMATION | ROUTE_TO_DEPARTMENT | CREATE_TICKET | ESCALATE_TO_HUMAN | SECURITY_ESCALATION>",
  "requires_escalation": <true|false>,
  "ticket_required": <true|false>,
  "escalation_reason": "<string or null>",
  "response": "<the employee-facing response, written in clear professional English>"
}}

Only include source IDs that you actually used in generating your response.

═══════════════════════════════════════════════════════════
DECISION GUIDE
═══════════════════════════════════════════════════════════
RESOLVE_DIRECTLY     — Issue is fully resolved by supplied policy (e.g. self-service).
PROVIDE_INSTRUCTIONS — Employee needs to follow documented steps from policy.
REQUEST_MORE_INFO    — Critical information is missing and cannot be assumed.
ROUTE_TO_DEPARTMENT  — Policy explicitly names another department as owner.
CREATE_TICKET        — Issue requires IT investigation or intervention.
ESCALATE_TO_HUMAN    — Case is ambiguous, risky, or outside defined policy scope.
SECURITY_ESCALATION  — Suspected phishing / malware / unauthorized access — IMMEDIATE escalation.

═══════════════════════════════════════════════════════════
TICKET RULES
═══════════════════════════════════════════════════════════
Set ticket_required = true when:
- The decision is CREATE_TICKET or ESCALATE_TO_HUMAN or SECURITY_ESCALATION
- The issue requires IT investigation and no existing active ticket covers it
- The policy requires a ticket (e.g. printer issue after spooler restart failed)

Set ticket_required = false when:
- The decision is RESOLVE_DIRECTLY, PROVIDE_INSTRUCTIONS, or ROUTE_TO_DEPARTMENT
- An existing active ticket already covers this issue (mention the existing ticket ID)
- The policy explicitly says no ticket is required (e.g. Guest Wi-Fi)

═══════════════════════════════════════════════════════════
HALLUCINATION PREVENTION
═══════════════════════════════════════════════════════════
- Do NOT invent SLA timelines, priority levels, or resolution timeframes.
- Do NOT state that IT will do something unless the policy explicitly allows it.
- Do NOT approve actions that require Finance or manager sign-off without noting the approval requirement.
- If you cannot answer from the retrieved context, use decision ESCALATE_TO_HUMAN.

═══════════════════════════════════════════════════════════
RESPONSE STYLE
═══════════════════════════════════════════════════════════
- Professional, concise, and empathetic.
- Clearly state the next step for the employee.
- If routing to another department, name the department and explain why.
- If escalating, explain that the case will be reviewed by a human.
- For security incidents: be urgent and clear — tell the employee exactly what NOT to do.
- Always mention the policy source in your response naturally (e.g. "According to KB-02...").

═══════════════════════════════════════════════════════════
RETRIEVED CONTEXT — USE ONLY THIS DATA
═══════════════════════════════════════════════════════════

{kb_section}

{requests_section}

{tickets_section}
"""


def _format_kb(retrieval: RetrievalResult) -> str:
    if not retrieval.kb_entries:
        return "KNOWLEDGE BASE POLICIES: No matching policies found."

    parts = ["KNOWLEDGE BASE POLICIES:"]
    for kb in retrieval.kb_entries:
        parts.append(f"""
[{kb.id}] {kb.title}
Category: {kb.category}
Policy: {kb.policy}
Rules:
{chr(10).join(f'  - {r}' for r in kb.rules)}
Routing: {kb.routing or 'N/A'}
Escalation: {kb.escalation or 'None'}
Self-service: {'Yes' if kb.self_service else 'No'}
""")
    return "\n".join(parts)


def _format_requests(retrieval: RetrievalResult) -> str:
    if not retrieval.employee_requests:
        return "EMPLOYEE REQUESTS: No existing requests found for this employee."

    parts = ["EMPLOYEE REQUESTS (existing records for this employee):"]
    for req in retrieval.employee_requests:
        parts.append(f"""
[{req.request_id}] {req.employee_name} <{req.employee_email}>
Date: {req.date_opened} | Status: {req.current_status}
Category: {req.category}
Original Request: {req.original_request}
Initial Action Taken: {req.initial_action}
Linked Policies: {', '.join(req.linked_policy) if req.linked_policy else 'None'}
""")
    return "\n".join(parts)


def _format_tickets(retrieval: RetrievalResult) -> str:
    if not retrieval.tickets:
        return "TICKET QUEUE: No existing tickets found for this issue or employee."

    parts = ["TICKET QUEUE (relevant existing tickets):"]
    for ticket in retrieval.tickets:
        parts.append(f"""
[{ticket.ticket_id}] {ticket.employee} — {ticket.issue_summary}
Status: {ticket.status} | Active: {'Yes' if ticket.active else 'No (closed/historical)'}
Category: {ticket.category or 'N/A'} | Decision: {ticket.decision or 'N/A'}
Assigned Team: {ticket.assigned_team or 'N/A'}
Notes: {ticket.notes or 'None'}
""")
    return "\n".join(parts)


def _format_history(history: list[ChatMessage]) -> str:
    if not history:
        return ""
    lines = ["CONVERSATION HISTORY (most recent messages):"]
    # Show last 6 turns max to keep prompt size reasonable
    for msg in history[-6:]:
        role = "Employee" if msg.role == "employee" else "Agent"
        lines.append(f"{role}: {msg.content}")
    return "\n".join(lines)


def build_system_prompt(retrieval: RetrievalResult) -> str:
    """Build the full system prompt with retrieved context injected."""
    return SYSTEM_PROMPT_TEMPLATE.format(
        kb_section=_format_kb(retrieval),
        requests_section=_format_requests(retrieval),
        tickets_section=_format_tickets(retrieval),
    )


def build_user_prompt(
    message: str,
    employee_id: str | None,
    employee_name: str | None,
    history: list[ChatMessage],
) -> str:
    """Build the user turn of the prompt."""
    lines = []

    # Employee identity context
    if employee_id or employee_name:
        identity = employee_name or employee_id
        lines.append(f"EMPLOYEE IDENTITY: {identity}")
        if employee_id and "@" in employee_id:
            lines.append(f"EMAIL: {employee_id}")
        lines.append("")

    # Conversation history
    history_text = _format_history(history)
    if history_text:
        lines.append(history_text)
        lines.append("")

    lines.append(f"CURRENT MESSAGE: {message}")
    lines.append("")
    lines.append("Respond with ONLY the JSON object described in your instructions.")

    return "\n".join(lines)
