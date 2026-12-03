"""
/api/tickets — Ticket read and create endpoints.
"""

from typing import Optional
from fastapi import APIRouter, HTTPException, Query
from ..models.schemas import Ticket, TicketCreate, TicketUpdate
from ..data_store import store

router = APIRouter()


@router.get("/tickets", response_model=list[Ticket], tags=["Tickets"])
def list_tickets(
    active_only: Optional[bool] = Query(default=None, description="Filter to active tickets only"),
    employee: Optional[str] = Query(default=None, description="Filter by employee name or email"),
    status: Optional[str] = Query(default=None, description="Filter by ticket status"),
):
    """
    Returns all tickets (seeded from data pack + runtime-created tickets).
    Optionally filter by active status, employee, or ticket status.
    """
    if employee:
        results = store.get_tickets_by_employee(employee)
    elif active_only is True:
        results = store.get_active_tickets()
    elif active_only is False:
        results = store.get_closed_tickets()
    else:
        results = store.get_all_tickets()

    if status:
        stat_lower = status.lower()
        results = [t for t in results if stat_lower in t.status.lower()]

    return results


@router.get("/tickets/{ticket_id}", response_model=Ticket, tags=["Tickets"])
def get_ticket(ticket_id: str):
    """
    Returns a single ticket by ID (e.g. TKT-001).
    """
    ticket = store.get_ticket_by_id(ticket_id.upper())
    if not ticket:
        raise HTTPException(status_code=404, detail=f"Ticket '{ticket_id}' not found.")
    return ticket


@router.post("/tickets", response_model=Ticket, status_code=201, tags=["Tickets"])
def create_ticket(payload: TicketCreate):
    """
    Creates a new support ticket.
    Note: ticket_id is a prototype identifier, not a real enterprise ticket ID.
    The agent layer calls this endpoint when the decision engine determines a ticket is required.
    """
    # Validate decision value
    valid_decisions = {
        "RESOLVE_DIRECTLY", "PROVIDE_INSTRUCTIONS", "REQUEST_MORE_INFORMATION",
        "ROUTE_TO_DEPARTMENT", "CREATE_TICKET", "ESCALATE_TO_HUMAN", "SECURITY_ESCALATION",
    }
    if payload.decision not in valid_decisions:
        raise HTTPException(
            status_code=422,
            detail=f"Invalid decision value '{payload.decision}'. Must be one of: {sorted(valid_decisions)}"
        )

    # Check for duplicate: same employee + same issue summary
    existing = store.get_tickets_by_employee(payload.employee)
    for t in existing:
        if t.active and t.issue_summary.lower() == payload.issue_summary.lower():
            raise HTTPException(
                status_code=409,
                detail=f"An active ticket for '{payload.employee}' with this issue summary already exists: {t.ticket_id}",
            )

    ticket = store.create_ticket(payload)
    return ticket


@router.patch("/tickets/{ticket_id}", response_model=Ticket, tags=["Tickets"])
def update_ticket(ticket_id: str, payload: TicketUpdate):
    """Update a prototype ticket's status or operational notes."""
    if not payload.status or not payload.status.strip():
        raise HTTPException(status_code=422, detail="Ticket status cannot be empty.")
    updated = store.update_ticket_status(ticket_id.upper(), payload.status.strip(), payload.notes)
    if not updated:
        raise HTTPException(status_code=404, detail=f"Ticket '{ticket_id}' not found.")
    return updated
