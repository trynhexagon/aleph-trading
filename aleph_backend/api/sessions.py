"""§2.1 sessions endpoints."""
from __future__ import annotations

from fastapi import APIRouter, HTTPException

from models import CreateSessionRequest, CreateSessionResponse, Session
from services import session_store

router = APIRouter()


_DEPTH_EST = {"quick": (60, 0.08), "standard": (180, 0.25), "deep": (480, 0.70)}


@router.post("/sessions", response_model=CreateSessionResponse)
def create_session(req: CreateSessionRequest) -> CreateSessionResponse:
    sess = session_store.create(
        ticker=req.ticker,
        base_date=req.base_date,
        analysts=req.analysts,
        depth=req.depth,
        llm_provider=req.llm_provider,
    )
    eta, cost = _DEPTH_EST.get(req.depth, (180, 0.25))
    return CreateSessionResponse(
        session_id=sess.session_id,
        status=sess.status,
        estimated_time_sec=eta,
        estimated_cost_usd=cost,
    )


@router.get("/sessions/{session_id}", response_model=Session)
def get_session(session_id: str) -> Session:
    sess = session_store.get(session_id)
    if not sess:
        raise HTTPException(404, f"session {session_id} not found")
    return sess


@router.get("/sessions/{session_id}/checkpoints")
def get_checkpoints(session_id: str):
    sess = session_store.get(session_id)
    if not sess:
        raise HTTPException(404, f"session {session_id} not found")
    return session_store.list_checkpoints(session_id)
