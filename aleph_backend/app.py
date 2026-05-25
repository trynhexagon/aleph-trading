"""FastAPI app factory for Aleph backend.

Mounts every router under `/api/v1` and enables permissive CORS for the
MVP. The router modules are intentionally small and self-contained so they
can be wired/unwired independently while the contract is still settling.
"""
from __future__ import annotations

from pathlib import Path
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, RedirectResponse
from fastapi.staticfiles import StaticFiles

from api import (
    debate,
    decision,
    guardian,
    history,
    proposal,
    publish,
    reviews,
    sessions,
    system,
)

app = FastAPI(
    title="Aleph Backend",
    version="0.1.0",
    description="FastAPI bridge between Aleph desktop UI and TradingAgents engine (MVP).",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

PREFIX = "/api/v1"

app.include_router(system.router, prefix=PREFIX, tags=["system"])
app.include_router(sessions.router, prefix=PREFIX, tags=["sessions"])
app.include_router(proposal.router, prefix=PREFIX, tags=["proposal"])
app.include_router(debate.router, prefix=PREFIX, tags=["debate"])
app.include_router(reviews.router, prefix=PREFIX, tags=["reviews"])
app.include_router(guardian.router, prefix=PREFIX, tags=["guardian"])
app.include_router(decision.router, prefix=PREFIX, tags=["decision"])
app.include_router(publish.router, prefix=PREFIX, tags=["publish"])
app.include_router(history.router, prefix=PREFIX, tags=["history"])


# Mount Aleph UI as static at /ui/ (file:// 替代方案，v0.1.2)
_ALEPH_UI_DIR = Path(__file__).parent.parent / "aleph"
if _ALEPH_UI_DIR.exists():
    app.mount("/ui/static", StaticFiles(directory=str(_ALEPH_UI_DIR)), name="aleph-ui-assets")

    @app.get("/ui", include_in_schema=False)
    @app.get("/ui/", include_in_schema=False)
    def ui_index() -> FileResponse:
        return FileResponse(str(_ALEPH_UI_DIR / "Aleph Desktop.html"))

    @app.get("/ui/{filename:path}", include_in_schema=False)
    def ui_asset(filename: str) -> FileResponse:
        # Catch-all: ui/aleph.css / ui/app.jsx / ui/screenshots/foo.png 等
        f = _ALEPH_UI_DIR / filename
        if not f.exists() or not f.is_file():
            return FileResponse(str(_ALEPH_UI_DIR / "Aleph Desktop.html"))  # SPA fallback
        return FileResponse(str(f))


@app.get("/", include_in_schema=False)
def root() -> RedirectResponse:
    return RedirectResponse(url="/ui/")
