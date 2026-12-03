"""
/api/knowledge-base — Knowledge base read endpoints.
"""

from typing import Optional
from fastapi import APIRouter, HTTPException, Query
from app.models.schemas import KnowledgeBaseEntry
from app.data_store import store

router = APIRouter()


@router.get("/knowledge-base", response_model=list[KnowledgeBaseEntry], tags=["Knowledge Base"])
def list_knowledge_base(
    category: Optional[str] = Query(default=None, description="Filter by category keyword"),
    search: Optional[str] = Query(default=None, description="Keyword search across title, policy, and keywords"),
):
    """
    Returns all knowledge base policies.
    Optionally filter by category or search by keyword.
    """
    if search:
        return store.search_kb(search)
    if category:
        return store.get_kb_by_category(category)
    return store.get_all_kb()


@router.get("/knowledge-base/{kb_id}", response_model=KnowledgeBaseEntry, tags=["Knowledge Base"])
def get_knowledge_base_entry(kb_id: str):
    """
    Returns a single knowledge base entry by ID (e.g. KB-01, ASSET-01).
    """
    entry = store.get_kb_by_id(kb_id.upper())
    if not entry:
        raise HTTPException(status_code=404, detail=f"Knowledge base entry '{kb_id}' not found.")
    return entry
