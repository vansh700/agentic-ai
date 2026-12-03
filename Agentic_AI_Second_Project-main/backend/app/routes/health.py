"""
/api/health — Application health check endpoint.
"""

from datetime import datetime, timezone
from fastapi import APIRouter
from ..models.schemas import HealthResponse
from ..data_store import store
from ..config import settings

router = APIRouter()


@router.get("/health", response_model=HealthResponse, tags=["Health"])
def health_check():
    """
    Returns the health status of the application and confirms
    that all data sources have been loaded successfully.
    """
    return HealthResponse(
        status="ok",
        version=settings.app_version,
        environment=settings.environment,
        data_loaded=store.get_load_status(),
        timestamp=datetime.now(timezone.utc).isoformat(),
    )
