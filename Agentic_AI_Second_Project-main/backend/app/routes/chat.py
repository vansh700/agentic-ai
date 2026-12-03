"""
/api/chat — Live LLM agent endpoint (Phase 4).

Delegates to the agent orchestrator which runs:
  retrieve → prompt → Gemini LLM → validate → ticket → audit → respond
"""

import logging
from fastapi import APIRouter, HTTPException
from app.models.schemas import ChatRequest, ChatResponse
from app.agent.orchestrator import run_agent

logger = logging.getLogger(__name__)
router = APIRouter()


@router.post("/chat", response_model=ChatResponse, tags=["Chat"])
def chat(payload: ChatRequest) -> ChatResponse:
    """
    Main chat endpoint. Accepts an employee's natural-language IT issue,
    runs the full agent pipeline, and returns a structured decision + response.
    """
    if not payload.message or not payload.message.strip():
        raise HTTPException(status_code=422, detail="Message cannot be empty.")

    try:
        return run_agent(payload)
    except ValueError as exc:
        # Configuration error (e.g. missing API key)
        logger.error(f"Configuration error in chat endpoint: {exc}")
        raise HTTPException(status_code=503, detail=str(exc))
    except Exception as exc:
        # Orchestrator already handles LLM failures internally with a fallback.
        # This catches anything that slips through.
        logger.error(f"Unexpected error in chat endpoint: {exc}", exc_info=True)
        raise HTTPException(
            status_code=500,
            detail="An unexpected error occurred. Please try again or contact IT Support.",
        )
