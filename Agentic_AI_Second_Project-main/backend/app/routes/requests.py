"""
/api/requests — Employee request read endpoints.
"""

from typing import Optional
from fastapi import APIRouter, HTTPException, Query
from app.models.schemas import EmployeeRequest
from app.data_store import store

router = APIRouter()


@router.get("/requests", response_model=list[EmployeeRequest], tags=["Employee Requests"])
def list_requests(
    employee: Optional[str] = Query(default=None, description="Filter by employee name or email"),
    category: Optional[str] = Query(default=None, description="Filter by category"),
    status: Optional[str] = Query(default=None, description="Filter by current_status"),
):
    """
    Returns all employee requests from the data pack.
    Optionally filter by employee name/email, category, or status.
    """
    results = store.get_all_requests()

    if employee:
        results = store.get_requests_by_employee(employee)

    if category:
        cat_lower = category.lower()
        results = [r for r in results if cat_lower in r.category.lower()]

    if status:
        stat_lower = status.lower()
        results = [r for r in results if stat_lower in r.current_status.lower()]

    return results


@router.get("/requests/{request_id}", response_model=EmployeeRequest, tags=["Employee Requests"])
def get_request(request_id: str):
    """
    Returns a single employee request by ID (e.g. REQ-01).
    """
    req = store.get_request_by_id(request_id.upper())
    if not req:
        raise HTTPException(status_code=404, detail=f"Request '{request_id}' not found.")
    return req
