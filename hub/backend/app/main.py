"""Unified FastAPI Gateway for Enterprise AI Operations Hub."""
from __future__ import annotations

import logging
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles

from .config import CORS_ORIGINS, ENVIRONMENT, HUB_DIR
from .loader import import_expense, import_veridian, load_agents
from .routes import expense, it_support, platform
from .services.expense_service import init_expense_audit_table

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)-8s | %(name)s | %(message)s",
)
logger = logging.getLogger("ops_hub")


@asynccontextmanager
async def lifespan(app: FastAPI):
    load_agents()
    expense_db = import_expense("db")
    veridian_store = import_veridian("data_store").store

    expense_db.init_db()
    init_expense_audit_table()
    veridian_store.load()
    logger.info(
        "Enterprise AI Operations Hub started (env=%s, expense_db=%s)",
        ENVIRONMENT,
        expense_db.get_db_path(),
    )
    yield
    logger.info("Enterprise AI Operations Hub shutting down.")


app = FastAPI(
    title="Enterprise AI Operations Hub",
    version="1.0.0",
    description=(
        "Unified Enterprise Operations Automation Gateway routing requests independently "
        "to Agent 1 (Expense Processing & Compliance) and Agent 2 (Veridian IT Support)."
    ),
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_origin_regex=r"^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.error("Unhandled exception on %s %s: %s", request.method, request.url, exc, exc_info=True)
    return JSONResponse(
        status_code=500,
        content={
            "detail": "An internal error occurred in the Operations Hub gateway. Please try again.",
            "path": str(request.url.path),
        },
    )


app.include_router(platform.router)
app.include_router(expense.router)
app.include_router(it_support.router)

_FRONTEND_DIST = HUB_DIR / "frontend" / "dist"
if (_FRONTEND_DIST / "assets").is_dir():
    app.mount("/assets", StaticFiles(directory=str(_FRONTEND_DIST / "assets")), name="hub-assets")


@app.get("/", include_in_schema=False)
def root():
    index_html = _FRONTEND_DIST / "index.html"
    if index_html.is_file():
        return FileResponse(str(index_html), media_type="text/html")
    return {
        "service": "Enterprise AI Operations Hub",
        "version": "1.0.0",
        "docs": "/docs",
        "health": "/api/platform/health",
        "agents": {
            "expense": "/api/expense",
            "it_support": "/api/it",
        },
    }
