"""
Pydantic models / schemas for the Veridian IT Support Agent.
These define the shape of data flowing through the API.
"""

from __future__ import annotations
from typing import Any, Optional
from datetime import datetime
from pydantic import BaseModel, Field


# ─── Knowledge Base ────────────────────────────────────────────────────────────

class KnowledgeBaseEntry(BaseModel):
    id: str
    category: str
    title: str
    policy: str
    rules: list[str]
    escalation: Optional[str] = None
    routing: Optional[str] = None
    self_service: bool = False
    source: str
    keywords: list[str]


# ─── Employee Requests ─────────────────────────────────────────────────────────

class EmployeeRequest(BaseModel):
    request_id: str
    employee_name: str
    employee_email: str
    date_opened: str
    original_request: str
    current_status: str
    initial_action: str
    category: str
    linked_policy: list[str]


# ─── Tickets ───────────────────────────────────────────────────────────────────

class Ticket(BaseModel):
    ticket_id: str
    request_id: Optional[str] = None
    employee: str
    employee_email: Optional[str] = None
    issue_summary: str
    category: Optional[str] = None
    description: Optional[str] = None
    status: str
    active: bool
    linked_policy: list[str]
    assigned_team: Optional[str] = None
    decision: Optional[str] = None
    escalated: Optional[bool] = None
    created_at: Optional[str] = None
    resolved_at: Optional[str] = None
    notes: Optional[str] = None


class TicketCreate(BaseModel):
    """Schema for creating a new ticket via the API."""
    request_id: Optional[str] = None
    employee: str
    employee_email: Optional[str] = None
    issue_summary: str
    category: str
    description: str
    linked_policy: list[str] = Field(default_factory=list)
    assigned_team: str = "IT Support"
    decision: str
    escalated: bool = False
    session_id: Optional[str] = None


class TicketUpdate(BaseModel):
    """Schema for updating prototype ticket status and operational notes."""
    status: str
    notes: Optional[str] = None


# ─── Chat (Phase 4 stub) ───────────────────────────────────────────────────────

class ChatMessage(BaseModel):
    role: str  # "employee" | "agent"
    content: str
    timestamp: Optional[str] = None


class ChatRequest(BaseModel):
    message: str
    employee_id: Optional[str] = None
    employee_name: Optional[str] = None
    session_id: Optional[str] = None
    conversation_history: list[ChatMessage] = Field(default_factory=list)


class AgentDecision(BaseModel):
    intent: Optional[str] = None
    sources: list[str] = Field(default_factory=list)
    decision: str
    requires_escalation: bool = False
    ticket_required: bool = False
    ticket_id: Optional[str] = None
    escalation_reason: Optional[str] = None
    response: str


class ChatResponse(BaseModel):
    session_id: str
    response: str
    intent: Optional[str] = None
    decision: Optional[str] = None
    sources: list[str] = Field(default_factory=list)
    ticket_created: bool = False
    ticket_id: Optional[str] = None
    escalated: bool = False
    escalation_reason: Optional[str] = None
    audit_id: Optional[str] = None


# ─── Audit ─────────────────────────────────────────────────────────────────────

class AuditEntry(BaseModel):
    audit_id: str
    timestamp: str
    session_id: str
    employee: Optional[str] = None
    employee_email: Optional[str] = None
    user_message: str
    intent: Optional[str] = None
    sources: list[str] = Field(default_factory=list)
    decision: str
    action: str
    ticket_id: Optional[str] = None
    escalated: bool = False
    agent_response: str


# ─── Health ────────────────────────────────────────────────────────────────────

class HealthResponse(BaseModel):
    status: str
    version: str
    environment: str
    data_loaded: dict[str, Any]
    timestamp: str
