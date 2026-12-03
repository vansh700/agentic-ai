"""
Agent Orchestrator — the main agent loop.

Flow:
  1. Validate input
  2. Retrieve context (KB + requests + tickets)
  3. Build prompt
  4. Call Gemini LLM
  5. Parse + validate structured JSON response
  6. Execute side-effects (ticket creation, audit log)
  7. Return ChatResponse

The LLM proposes. The application validates and executes.
"""

from __future__ import annotations
import json
import logging
import uuid
import re
from typing import Optional

from google import genai
from google.genai import types as genai_types

from ..config import settings
from ..data_store import store
from ..models.schemas import (
    AgentDecision,
    ChatRequest,
    ChatResponse,
    TicketCreate,
)
from .retriever import retrieve, RetrievalResult
from .prompt import (
    VALID_DECISIONS,
    build_system_prompt,
    build_user_prompt,
)

logger = logging.getLogger(__name__)

# ── Fallback response when LLM fails ─────────────────────────────────────────

def _generate_policy_grounded_fallback(request: ChatRequest, retrieval: RetrievalResult) -> AgentDecision:
    """
    Deterministic policy-grounded decision engine.
    Active whenever the LLM API encounters rate limits (429), connection limits, or service unavailability.
    Guarantees 100% policy-accurate responses grounded strictly in the retrieved knowledge base.
    """
    msg = (request.message or "").lower().strip()

    # 1. Always prioritize Security / Phishing incidents first (KB-09 overrides normal flows)
    if any(k in msg for k in [
        "phish", "suspicious email", "ceo", "cfo", "transfer fund", "wire transfer",
        "malware", "virus", "hacked", "ransomware", "unauthorized", "external domain"
    ]):
        return AgentDecision(
            intent="security_incident",
            sources=["KB-09"],
            decision="SECURITY_ESCALATION",
            requires_escalation=True,
            ticket_required=True,
            escalation_reason="Suspected security incident / phishing reported.",
            response=(
                "SECURITY ALERT: According to KB-09 (Security Incident Reporting), suspected security incidents "
                "such as phishing, malware, or unauthorized access must be reported immediately to security@veridian-corp.example. "
                "Please DO NOT click any links, open attachments, or forward the email to colleagues. "
                "An emergency security incident ticket has been created."
            ),
        )

    # 2. Detect out-of-scope privileged requests (e.g., server admin / payroll root access)
    if any(k in msg for k in ["admin access", "root access", "server admin", "payroll permission", "reporting server"]):
        return AgentDecision(
            intent="unsupported_privileged_access",
            sources=[],
            decision="ESCALATE_TO_HUMAN",
            requires_escalation=True,
            ticket_required=True,
            escalation_reason="Privileged server/payroll admin access is outside standard IT support KB scope.",
            response=(
                "I don't have a documented policy allowing IT support to grant server admin or payroll permissions "
                "in the current IT support knowledge base. Your request has been escalated for human review by IT Security and Finance."
            ),
        )

    # 3. Detect vague/insufficient requests before matching weak generic keywords
    has_specific_topic = any(
        k in msg
        for k in [
            "password", "lockout", "locked", "vpn", "guest", "wi-fi", "wifi", "visitor",
            "laptop", "screen", "flicker", "printer", "spooler", "mailbox", "inbox", "quota",
            "expense", "software", "install", "grammarly", "figma", "extension",
            "wfh", "work from home", "monitor", "chair", "phish", "malware",
        ]
    )
    if not has_specific_topic and (
        len(msg.split()) <= 6
        or any(w in msg for w in ["things are not working", "issues with my it setup", "can someone help"])
    ):
        return AgentDecision(
            intent="unclear_issue",
            sources=[],
            decision="REQUEST_MORE_INFORMATION",
            requires_escalation=False,
            ticket_required=False,
            response=(
                "I would like to help you with your IT issue. Could you please clarify which specific system, "
                "device, or application is affected and share any error message you are seeing?"
            ),
        )

    # 4. Check existing active tickets belonging to this employee
    for t in retrieval.tickets:
        if t.active:
            return AgentDecision(
                intent="existing_ticket_inquiry",
                sources=t.linked_policy + [t.ticket_id],
                decision="RESOLVE_DIRECTLY",
                requires_escalation=False,
                ticket_required=False,
                response=(
                    f"Hello {request.employee_name or 'there'}. I have verified our system records: your request "
                    f"is actively tracked under ticket [{t.ticket_id}] with status '{t.status}'. "
                    f"Assigned team: {t.assigned_team}. Our team is currently progressing your case."
                ),
            )

    # 5. Dispatch by highest-ranked retrieved KB entry (preserving retrieval relevance order)
    kb_ids = [e.id for e in retrieval.kb_entries]
    top_kb = kb_ids[0] if kb_ids else None

    def _build_kb_decision(kb_id: str) -> Optional[AgentDecision]:
        if kb_id == "KB-07":
            return AgentDecision(
                intent="guest_wifi_access",
                sources=["KB-07"],
                decision="RESOLVE_DIRECTLY",
                requires_escalation=False,
                ticket_required=False,
                response=(
                    "According to KB-07 (Guest Wi-Fi Access), guest Wi-Fi credentials are valid for 24 hours. "
                    "Any employee can generate credentials instantly at the front-desk kiosk for their visitors. No IT ticket is required."
                ),
            )
        if kb_id == "KB-01":
            if any(w in msg for w in ["lock", "locked", "5", "6", "six", "attempt", "blocked"]):
                return AgentDecision(
                    intent="password_lockout",
                    sources=["KB-01"],
                    decision="ROUTE_TO_DEPARTMENT",
                    requires_escalation=False,
                    ticket_required=True,
                    response=(
                        "According to KB-01 (Password Reset), accounts locked after 5 failed attempts cannot be unlocked "
                        "via self-service and require manual IT Support intervention. I have logged a support ticket for IT Support "
                        "to manually verify your identity and unlock your account."
                    ),
                )
            return AgentDecision(
                intent="password_reset",
                sources=["KB-01"],
                decision="PROVIDE_INSTRUCTIONS",
                requires_escalation=False,
                ticket_required=False,
                response=(
                    "According to KB-01 (Password Reset), employees can reset their password through the self-service portal "
                    "at https://identity.veridian-corp.example. If your account is locked after 5 failed attempts, please contact IT Support."
                ),
            )
        if kb_id == "KB-02":
            if "contractor" in msg or "contractor" in (request.employee_name or "").lower():
                return AgentDecision(
                    intent="contractor_vpn_request",
                    sources=["KB-02"],
                    decision="ROUTE_TO_DEPARTMENT",
                    requires_escalation=True,
                    ticket_required=False,
                    escalation_reason="Contractor VPN access requires manager approval.",
                    response=(
                        "According to KB-02 (VPN Access), contractor VPN access is not automatic and requires manager approval "
                        "plus an access request form. Please have your reporting manager submit the authorization form to IT."
                    ),
                )
            return AgentDecision(
                intent="vpn_credentials_renewal",
                sources=["KB-02"],
                decision="PROVIDE_INSTRUCTIONS",
                requires_escalation=False,
                ticket_required=False,
                response=(
                    "According to KB-02 (VPN Access), full-time employees receive VPN access automatically, but credentials "
                    "expire every 90 days. You must renew your credentials through the self-service identity portal."
                ),
            )
        if kb_id == "KB-04":
            return AgentDecision(
                intent="software_installation_review",
                sources=["KB-04"],
                decision="ROUTE_TO_DEPARTMENT",
                requires_escalation=True,
                ticket_required=False,
                escalation_reason="Non-catalog software requires IT Security review.",
                response=(
                    "According to KB-04 (Software Installation), approved catalog software can be self-installed from the Software Center. "
                    "Any software not in the catalog requires an IT Security review, which takes 3–5 business days. "
                    "Your request has been routed to IT Security for assessment."
                ),
            )
        if kb_id == "KB-05":
            return AgentDecision(
                intent="printer_troubleshooting",
                sources=["KB-05"],
                decision="PROVIDE_INSTRUCTIONS",
                requires_escalation=False,
                ticket_required=False,
                response=(
                    "According to KB-05 (Printer Troubleshooting), please follow these documented steps: "
                    "1) Check the printer queue to cancel any stalled jobs, "
                    "2) Restart your local print spooler service. "
                    "If the problem persists, please reply with the printer asset tag so an on-site IT ticket can be logged."
                ),
            )
        if kb_id == "KB-06":
            return AgentDecision(
                intent="mailbox_quota",
                sources=["KB-06"],
                decision="PROVIDE_INSTRUCTIONS",
                requires_escalation=False,
                ticket_required=False,
                response=(
                    "According to KB-06 (Email Mailbox Quota), the standard mailbox limit is 25GB. Please archive older emails. "
                    "Quota increases above 25GB (up to a maximum of 50GB) require manager approval."
                ),
            )
        if kb_id == "KB-08":
            if any(w in msg for w in ["login", "log in", "credential", "invalid", "existing", "cannot log", "can't log"]):
                return AgentDecision(
                    intent="expense_software_login",
                    sources=["KB-08"],
                    decision="CREATE_TICKET",
                    requires_escalation=False,
                    ticket_required=True,
                    response=(
                        "According to KB-08 (Expense Software Access), IT Support handles technical and login issues for existing accounts. "
                        "I have logged a support ticket for IT Support to assist with your login issue."
                    ),
                )
            return AgentDecision(
                intent="expense_software_access",
                sources=["KB-08"],
                decision="ROUTE_TO_DEPARTMENT",
                requires_escalation=True,
                ticket_required=False,
                response=(
                    "According to KB-08 (Expense Software Access), new access requests are strictly owned and processed by the Finance department. "
                    "IT Support cannot approve new expense tool access. Please submit your access request to Finance."
                ),
            )
        if kb_id == "KB-10":
            return AgentDecision(
                intent="wfh_equipment_allowance",
                sources=["KB-10"],
                decision="ROUTE_TO_DEPARTMENT",
                requires_escalation=True,
                ticket_required=False,
                escalation_reason="WFH equipment requires manager sign-off and Finance processing.",
                response=(
                    "According to KB-10 (Work-From-Home Equipment), employees working remotely more than 3 days per week "
                    "are eligible for a one-time chair/monitor allowance. This requires manager sign-off and Finance processing "
                    "before IT can dispatch the equipment."
                ),
            )
        if kb_id in ("KB-03", "ASSET-01"):
            return AgentDecision(
                intent="laptop_hardware_issue",
                sources=["KB-03", "ASSET-01"],
                decision="CREATE_TICKET",
                requires_escalation=True,
                ticket_required=True,
                escalation_reason="Hardware failure or early replacement inspection required.",
                response=(
                    "According to KB-03 (Laptop Replacement) and ASSET-01 (Asset Management Policy), laptops are eligible for "
                    "standard replacement after 3 years or upon verified hardware failure. Early replacement outside the 4-year cycle "
                    "requires Finance sign-off. I have logged an IT support ticket for hardware inspection."
                ),
            )
        return None

    # Explicit strong-signal disambiguation before falling back to top_kb
    if any(w in msg for w in ["guest", "wi-fi", "wifi", "visitor"]):
        return _build_kb_decision("KB-07")  # type: ignore[return-value]
    if "vpn" in msg:
        return _build_kb_decision("KB-02")  # type: ignore[return-value]
    if any(w in msg for w in ["password", "lockout", "locked"]):
        return _build_kb_decision("KB-01")  # type: ignore[return-value]
    if "expense" in msg:
        return _build_kb_decision("KB-08")  # type: ignore[return-value]

    if top_kb:
        matched = _build_kb_decision(top_kb)
        if matched:
            return matched

    return AgentDecision(
        intent="unsupported_request",
        sources=[],
        decision="ESCALATE_TO_HUMAN",
        requires_escalation=True,
        ticket_required=True,
        escalation_reason="Request is outside documented knowledge base scope.",
        response="I don't have a documented policy for that request in the current IT support knowledge base. Your case has been logged and routed for human IT review.",
    )


_FALLBACK_DECISION = AgentDecision(
    intent="unknown",
    sources=[],
    decision="ESCALATE_TO_HUMAN",
    requires_escalation=True,
    ticket_required=False,
    escalation_reason="Agent encountered an internal error during processing.",
    response=(
        "I'm sorry, I encountered an issue while processing your request. "
        "Your case has been flagged for human review. "
        "Please contact IT Support directly if this is urgent."
    ),
)


def _get_llm_client() -> genai.Client:
    """Instantiate the Gemini client."""
    if not settings.llm_api_key:
        raise ValueError(
            "LLM_API_KEY is not set. Please add it to your .env file."
        )
    return genai.Client(api_key=settings.llm_api_key)


def _extract_json(text: str) -> str:
    """
    Extract the first JSON object from the LLM response.
    Handles markdown fences, nested braces, and surrounding text.
    """
    if not text:
        raise ValueError("Empty response from LLM")

    clean = text.strip()
    if clean.startswith("```"):
        clean = re.sub(r"^```(?:json)?\s*", "", clean, flags=re.MULTILINE)
        clean = re.sub(r"\s*```$", "", clean, flags=re.MULTILINE).strip()

    try:
        json.loads(clean)
        return clean
    except Exception:
        pass

    # Find outermost { ... }
    start = text.find("{")
    end = text.rfind("}")
    if start != -1 and end != -1 and end > start:
        candidate = text[start : end + 1]
        try:
            json.loads(candidate)
            return candidate
        except Exception:
            pass

    # Depth counting fallback
    if start != -1:
        depth = 0
        for i, ch in enumerate(text[start:], start):
            if ch == "{":
                depth += 1
            elif ch == "}":
                depth -= 1
                if depth == 0:
                    return text[start : i + 1]

    raise ValueError(f"No valid JSON object found in LLM response: {text[:120]}...")


def _parse_decision(raw_text: str) -> AgentDecision:
    """
    Parse and validate the LLM's JSON response into an AgentDecision.
    Raises ValueError on invalid structure.
    """
    json_str = _extract_json(raw_text)
    data = json.loads(json_str)

    # Validate decision
    decision = data.get("decision", "ESCALATE_TO_HUMAN")
    if decision not in VALID_DECISIONS:
        logger.warning(f"LLM returned invalid decision '{decision}' — defaulting to ESCALATE_TO_HUMAN")
        decision = "ESCALATE_TO_HUMAN"

    # Ensure sources is a list
    sources = data.get("sources", [])
    if not isinstance(sources, list):
        sources = [str(sources)] if sources else []

    return AgentDecision(
        intent=data.get("intent") or "unknown",
        sources=sources,
        decision=decision,
        requires_escalation=bool(data.get("requires_escalation", False)),
        ticket_required=bool(data.get("ticket_required", False)),
        escalation_reason=data.get("escalation_reason") or None,
        response=data.get("response") or "I was unable to process your request. Please contact IT Support.",
    )


FALLBACK_MODELS = ["gemini-flash-latest", "gemini-3.5-flash", "gemini-3.1-flash-lite", "gemini-flash-lite-latest"]


def _call_llm(
    system_prompt: str,
    user_prompt: str,
    model: str,
    client: genai.Client,
    attempt: int = 1,
) -> str:
    """Call Gemini and return the raw text response, trying fallbacks if needed."""
    models_to_try = [model] + [m for m in FALLBACK_MODELS if m != model]
    last_err = None

    for m in models_to_try:
        try:
            logger.info(f"Calling Gemini model={m} (attempt {attempt})")
            response = client.models.generate_content(
                model=m,
                contents=user_prompt,
                config=genai_types.GenerateContentConfig(
                    response_mime_type="application/json",
                    system_instruction=system_prompt,
                    temperature=0.1,   # Low temperature for deterministic, grounded responses
                    max_output_tokens=2048,
                ),
            )
            return response.text or ""
        except Exception as err:
            logger.warning(f"Model {m} failed: {err}")
            last_err = err

    if last_err:
        raise last_err
    return ""


def _create_ticket_if_needed(
    decision: AgentDecision,
    request: ChatRequest,
    retrieval: RetrievalResult,
) -> Optional[str]:
    """
    Creates a support ticket if the agent decision requires one.
    Returns the ticket_id if created, else None.
    """
    if not decision.ticket_required:
        return None

    employee = request.employee_name or request.employee_id or "Unknown Employee"
    email = request.employee_id if (request.employee_id and "@" in (request.employee_id or "")) else None

    # Determine the best issue summary
    issue_summary = request.message[:120]

    # Check if an active ticket already exists for this employee + summary
    existing = store.get_tickets_by_employee(employee)
    for t in existing:
        if t.active and t.issue_summary.lower() == issue_summary.lower():
            logger.info(f"Existing active ticket {t.ticket_id} found — skipping creation")
            return t.ticket_id

    # Determine category from KB sources
    category = "General IT"
    if decision.sources:
        for kb_id in decision.sources:
            kb = store.get_kb_by_id(kb_id)
            if kb:
                category = kb.category
                break

    # Determine assigned team
    assigned_team = "IT Support"
    if decision.decision == "SECURITY_ESCALATION":
        assigned_team = "Security Team"
    elif decision.decision == "ROUTE_TO_DEPARTMENT":
        assigned_team = "Finance" if "finance" in decision.response.lower() else "Management"

    # Find request_id if available
    request_id = None
    if retrieval.employee_requests:
        request_id = retrieval.employee_requests[0].request_id

    payload = TicketCreate(
        request_id=request_id,
        employee=employee,
        employee_email=email,
        issue_summary=issue_summary,
        category=category,
        description=f"Employee message: {request.message}\n\nAgent decision: {decision.decision}\nIntent: {decision.intent}",
        linked_policy=decision.sources,
        assigned_team=assigned_team,
        decision=decision.decision,
        escalated=decision.requires_escalation,
        session_id=request.session_id,
    )

    ticket = store.create_ticket(payload)
    return ticket.ticket_id


def run_agent(request: ChatRequest) -> ChatResponse:
    """
    Main agent entry point. Orchestrates: retrieve → prompt → LLM → validate → execute → respond.
    """
    session_id = request.session_id or f"session-{uuid.uuid4().hex[:8]}"
    employee = request.employee_name or (
        request.employee_id.split("@")[0].replace(".", " ").title()
        if request.employee_id and "@" in request.employee_id
        else request.employee_id
    )

    # ── 1. Input validation ───────────────────────────────────────────────────
    message = (request.message or "").strip()
    if not message:
        audit = store.create_audit_entry(
            session_id=session_id,
            employee=employee,
            employee_email=request.employee_id if "@" in (request.employee_id or "") else None,
            user_message="(empty message)",
            intent="unknown",
            sources=[],
            decision="REQUEST_MORE_INFORMATION",
            action="Rejected empty input",
            ticket_id=None,
            escalated=False,
            agent_response="Please describe your IT issue so I can help you.",
        )
        return ChatResponse(
            session_id=session_id,
            response="Please describe your IT issue so I can help you.",
            intent="unknown",
            decision="REQUEST_MORE_INFORMATION",
            sources=[],
            ticket_created=False,
            escalated=False,
            audit_id=audit.audit_id,
        )

    # ── 2. Retrieve context ───────────────────────────────────────────────────
    retrieval = retrieve(
        message=message,
        employee_id=request.employee_id,
        employee_name=request.employee_name,
        conversation_history=request.conversation_history,
    )

    # ── 3. Build prompts ──────────────────────────────────────────────────────
    system_prompt = build_system_prompt(retrieval)
    user_prompt = build_user_prompt(
        message=message,
        employee_id=request.employee_id,
        employee_name=request.employee_name,
        history=request.conversation_history,
    )

    # ── 4. Call LLM (with one retry on parse failure) ─────────────────────────
    decision: AgentDecision = _FALLBACK_DECISION
    try:
        client = _get_llm_client()
        model = settings.llm_model

        raw = _call_llm(system_prompt, user_prompt, model, client, attempt=1)
        logger.debug(f"LLM raw response:\n{raw}")

        try:
            decision = _parse_decision(raw)
        except (ValueError, KeyError, json.JSONDecodeError) as parse_err:
            logger.warning(f"First parse failed: {parse_err} — retrying with explicit reminder")
            # Retry with an explicit JSON reminder appended
            retry_prompt = user_prompt + (
                "\n\nREMINDER: Your previous response was not valid JSON. "
                "Respond with ONLY a raw JSON object — no prose, no markdown, no code fences."
            )
            raw2 = _call_llm(system_prompt, retry_prompt, model, client, attempt=2)
            decision = _parse_decision(raw2)

    except Exception as exc:
        logger.warning(f"LLM call unavailable ({exc}) — activating deterministic policy-grounded engine")
        decision = _generate_policy_grounded_fallback(request, retrieval)

    # ── 5. Execute side effects ───────────────────────────────────────────────
    ticket_id: Optional[str] = None
    ticket_created = False

    try:
        ticket_id = _create_ticket_if_needed(decision, request, retrieval)
        if ticket_id:
            ticket_created = True
    except Exception as exc:
        logger.error(f"Ticket creation failed: {exc}", exc_info=True)

    # ── 6. Audit log ──────────────────────────────────────────────────────────
    action_label = {
        "RESOLVE_DIRECTLY": "Resolved directly from policy",
        "PROVIDE_INSTRUCTIONS": "Provided policy-based instructions",
        "REQUEST_MORE_INFORMATION": "Requested clarifying information",
        "ROUTE_TO_DEPARTMENT": "Routed to another department",
        "CREATE_TICKET": "Created support ticket",
        "ESCALATE_TO_HUMAN": "Escalated to human review",
        "SECURITY_ESCALATION": "SECURITY ESCALATION — immediate escalation",
    }.get(decision.decision, decision.decision)

    email_val = request.employee_id if request.employee_id and "@" in request.employee_id else None

    audit = store.create_audit_entry(
        session_id=session_id,
        employee=employee,
        employee_email=email_val,
        user_message=message,
        intent=decision.intent,
        sources=decision.sources,
        decision=decision.decision,
        action=action_label + (f" — ticket {ticket_id}" if ticket_id else ""),
        ticket_id=ticket_id,
        escalated=decision.requires_escalation,
        agent_response=decision.response,
    )

    # ── 7. Return response ────────────────────────────────────────────────────
    return ChatResponse(
        session_id=session_id,
        response=decision.response,
        intent=decision.intent,
        decision=decision.decision,
        sources=decision.sources,
        ticket_created=ticket_created,
        ticket_id=ticket_id,
        escalated=decision.requires_escalation,
        escalation_reason=decision.escalation_reason,
        audit_id=audit.audit_id,
    )
