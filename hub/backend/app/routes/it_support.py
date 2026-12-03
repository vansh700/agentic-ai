"""Agent 2 (Veridian IT Support) gateway routes mounted at /api/it."""
from __future__ import annotations

from fastapi import APIRouter

from ..loader import import_veridian

health = import_veridian("routes.health")
knowledge_base = import_veridian("routes.knowledge_base")
requests = import_veridian("routes.requests")
tickets = import_veridian("routes.tickets")
audit = import_veridian("routes.audit")
chat = import_veridian("routes.chat")

router = APIRouter(prefix="/api/it")

router.include_router(health.router, tags=["Agent 2: IT Support"])
router.include_router(knowledge_base.router, tags=["Agent 2: IT Support"])
router.include_router(requests.router, tags=["Agent 2: IT Support"])
router.include_router(tickets.router, tags=["Agent 2: IT Support"])
router.include_router(audit.router, tags=["Agent 2: IT Support"])
router.include_router(chat.router, tags=["Agent 2: IT Support"])
