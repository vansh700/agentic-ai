"""
Veridian IT Support Agent — FastAPI Application Entry Point

Endpoints:
- /api/health
- /api/knowledge-base
- /api/requests
- /api/tickets
- /api/audit
- /api/chat
"""

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.config import settings
from app.data_store import store
from app.routes import health, knowledge_base, requests, tickets, audit, chat

# ─── Logging ───────────────────────────────────────────────────────────────────

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)-8s | %(name)s | %(message)s",
)
logger = logging.getLogger(__name__)


# ─── Lifespan ─────────────────────────────────────────────────────────────────

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Load all data at startup. Release resources on shutdown."""
    logger.info("=" * 60)
    logger.info(f"  {settings.app_name} v{settings.app_version}")
    logger.info(f"  Environment: {settings.environment}")
    logger.info("=" * 60)
    store.load()
    logger.info("Data store ready. Server starting...")
    yield
    logger.info("Server shutting down.")


# ─── App ───────────────────────────────────────────────────────────────────────

app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    description=(
        "Internal Employee IT Support Agent for Veridian Corp. "
        "Policy-grounded, auditable, and demo-ready."
    ),
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)


# ─── CORS ──────────────────────────────────────────────────────────────────────

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_origin_regex=r"^https?:\/\/.*$",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ─── Global Error Handler ─────────────────────────────────────────────────────

@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    """
    Catches unhandled exceptions and returns a safe error response.
    Never exposes raw stack traces to the client.
    """
    logger.error(f"Unhandled exception on {request.method} {request.url}: {exc}", exc_info=True)
    return JSONResponse(
        status_code=500,
        content={
            "detail": "An internal error occurred. Please try again or contact IT support.",
            "path": str(request.url),
        },
    )


# ─── Routes ────────────────────────────────────────────────────────────────────

API_PREFIX = "/api"

# Primary /api prefixed routes (e.g. /api/chat, /api/health)
app.include_router(health.router,         prefix=API_PREFIX)
app.include_router(knowledge_base.router, prefix=API_PREFIX)
app.include_router(requests.router,       prefix=API_PREFIX)
app.include_router(tickets.router,        prefix=API_PREFIX)
app.include_router(audit.router,          prefix=API_PREFIX)
app.include_router(chat.router,           prefix=API_PREFIX)

# Direct routes without /api prefix as fallback (e.g. /chat, /health)
# Ensures frontend calls succeed even if VITE_API_URL is configured without /api
app.include_router(health.router)
app.include_router(knowledge_base.router)
app.include_router(requests.router)
app.include_router(tickets.router)
app.include_router(audit.router)
app.include_router(chat.router)


# ─── Root ──────────────────────────────────────────────────────────────────────

@app.get("/", tags=["Root"])
def root():
    return {
        "app": settings.app_name,
        "version": settings.app_version,
        "docs": "/docs",
        "health": "/api/health",
    }
