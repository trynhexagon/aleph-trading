"""§2.2 proposal endpoints (介入点 #1)."""
from __future__ import annotations

import asyncio
import json

from fastapi import APIRouter, HTTPException
from sse_starlette.sse import EventSourceResponse

from models import ProposalConfirmRequest
from services import proposal_service, session_store

router = APIRouter()


@router.post("/sessions/{session_id}/proposal/generate")
async def generate(session_id: str):
    sess = session_store.get(session_id)
    if not sess:
        raise HTTPException(404, f"session {session_id} not found")

    async def gen():
        yield {"event": "generating", "data": json.dumps({"progress": 30, "stage": "analyzing"})}
        await asyncio.sleep(0.2)
        yield {"event": "generating", "data": json.dumps({"progress": 70, "stage": "drafting"})}
        await asyncio.sleep(0.2)
        proposal = proposal_service.generate(session_id, sess.ticker, sess.base_date)
        session_store.update(session_id, proposal=proposal, status="awaiting_intervention",
                              current_stage="proposal")
        yield {"event": "done", "data": json.dumps(proposal, ensure_ascii=False)}

    return EventSourceResponse(gen())


@router.post("/sessions/{session_id}/proposal/confirm")
def confirm(session_id: str, req: ProposalConfirmRequest):
    sess = session_store.get(session_id)
    if not sess or not sess.proposal:
        raise HTTPException(404, "session or proposal not found")
    if req.proposal_id != sess.proposal["proposal_id"]:
        raise HTTPException(400, "proposal_id mismatch")
    sess.proposal["confirmed"] = bool(req.approved)
    sess.proposal["edits"] = req.edits
    session_store.update(session_id, current_stage="debate", status="running")
    session_store.add_checkpoint(session_id, title="立项审稿确认",
                                  tag="intervention_1", entities={"debates": 0, "reviews": 0})
    return {"confirmed": True, "next_stage": "debate"}
