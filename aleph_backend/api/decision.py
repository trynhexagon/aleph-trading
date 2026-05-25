"""§2.6 decision (介入点 #4 真实)."""
from __future__ import annotations

import asyncio
import json
from datetime import datetime, timezone

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from sse_starlette.sse import EventSourceResponse

from models import DecisionSubmitRequest
from services import decision_service, session_store

router = APIRouter()


class SynthRequest(BaseModel):
    selected_horizon: str = "medium"


@router.post("/sessions/{session_id}/decision/synthesize")
async def synthesize(session_id: str, req: SynthRequest):
    sess = session_store.get(session_id)
    if not sess:
        raise HTTPException(404, f"session {session_id} not found")

    async def gen():
        yield {"event": "partial", "data": json.dumps({"stage": "analyzing", "content": "聚合辩论 + 评审..."})}
        await asyncio.sleep(0.2)
        yield {"event": "partial", "data": json.dumps({"stage": "drafting", "content": "起草决策卡..."})}
        await asyncio.sleep(0.2)
        decision = decision_service.synthesize(session_id, sess.ticker, req.selected_horizon)
        sess.decision = decision
        session_store.update(session_id, current_stage="decision", status="awaiting_intervention")
        session_store.add_checkpoint(session_id, title=f"决策草稿 {decision['action']}",
                                      tag="auto", entities={"decision": True})
        yield {"event": "done", "data": json.dumps(decision, ensure_ascii=False)}

    return EventSourceResponse(gen())


@router.post("/sessions/{session_id}/decision/submit")
def submit(session_id: str, req: DecisionSubmitRequest):
    sess = session_store.get(session_id)
    if not sess or not sess.decision:
        raise HTTPException(404, "session or decision not found")
    if req.decision_id != sess.decision["decision_id"]:
        raise HTTPException(400, "decision_id mismatch")
    sess.decision["user_verdict"] = req.verdict
    if req.edited_markdown:
        sess.decision["markdown"] = req.edited_markdown
    if req.reject_reason:
        sess.decision["reject_reason"] = req.reject_reason
    next_stage = "publish" if req.verdict in {"accepted", "edited"} else None
    session_store.update(session_id, current_stage=next_stage or "decision",
                          status="running" if next_stage else "failed")
    audit = {
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "verdict": req.verdict,
    }
    session_store.add_checkpoint(session_id, title=f"决策审稿 {req.verdict}",
                                  tag="intervention_4", entities={"verdict": req.verdict})
    return {"accepted": True, "next_stage": next_stage, "audit_log": audit}
