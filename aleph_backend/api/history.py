"""§2.8 checkpoint replay + compare."""
from __future__ import annotations

import asyncio
import json

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from sse_starlette.sse import EventSourceResponse

from services import session_store

router = APIRouter()


@router.get("/sessions/{session_id}/checkpoint/{cp_id}/replay")
async def replay(session_id: str, cp_id: str):
    sess = session_store.get(session_id)
    if not sess:
        raise HTTPException(404, f"session {session_id} not found")
    cps = session_store.list_checkpoints(session_id)
    if not any(c.cp_id == cp_id for c in cps):
        raise HTTPException(404, f"checkpoint {cp_id} not found")

    async def gen():
        # MVP: replay the debate messages we've stored, one by one
        for m in sess.debates:
            yield {"event": "agent_msg", "data": json.dumps(m, ensure_ascii=False)}
            await asyncio.sleep(0.05)
        yield {"event": "replay_done", "data": json.dumps({"cp_id": cp_id})}

    return EventSourceResponse(gen())


class CompareRequest(BaseModel):
    session_ids: list[str]


@router.post("/sessions/compare")
def compare(req: CompareRequest):
    if len(req.session_ids) < 2:
        raise HTTPException(400, "need at least 2 session_ids")
    sessions = [session_store.get(sid) for sid in req.session_ids]
    if any(s is None for s in sessions):
        raise HTTPException(404, "one or more sessions not found")
    actions = [s.decision["action"] if s.decision else None for s in sessions]  # type: ignore[union-attr]
    shared = {"tickers": list({s.ticker for s in sessions})}  # type: ignore[union-attr]
    diverged = {"actions": dict(zip(req.session_ids, actions))}
    return {"shared": shared, "diverged": diverged}
