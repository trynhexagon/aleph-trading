"""§2.3 debate endpoints (介入点 #2 半 mock)."""
from __future__ import annotations

import json

from fastapi import APIRouter, HTTPException
from sse_starlette.sse import EventSourceResponse

from models import DebateChallengeRequest, DebateStartRequest, DebateSummary
from services import session_store, ta_adapter

router = APIRouter()


@router.post("/sessions/{session_id}/debate/start")
async def start_debate(session_id: str, req: DebateStartRequest):
    sess = session_store.get(session_id)
    if not sess:
        raise HTTPException(404, f"session {session_id} not found")

    async def gen():
        debates_seen = 0
        async for msg in ta_adapter.stream_debate(
            session_id, sess.ticker, sess.base_date, sess.analysts, sess.depth
        ):
            sess.debates.append(msg)
            debates_seen += 1
            yield {"event": "agent_msg", "data": json.dumps(msg, ensure_ascii=False)}
        session_store.add_checkpoint(session_id, title=f"辩论 round {req.round} 完成",
                                      tag="auto", entities={"debates": debates_seen, "reviews": 0})
        yield {"event": "round_done", "data": json.dumps({"round": req.round, "summary": "12 agents finished"})}

    return EventSourceResponse(gen())


@router.post("/sessions/{session_id}/debate/challenge")
async def challenge(session_id: str, req: DebateChallengeRequest):
    sess = session_store.get(session_id)
    if not sess:
        raise HTTPException(404, f"session {session_id} not found")

    async def gen():
        # MVP: fake a single rebuttal per target agent
        import uuid
        from datetime import datetime
        for aid in (req.target_agents or ["bull_researcher"]):
            msg = {
                "msg_id": str(uuid.uuid4()),
                "session_id": session_id,
                "agent_id": aid,
                "agent_role": "Researcher (challenged)",
                "side": "bull" if "bull" in aid else "bear",
                "timestamp": datetime.now().strftime("%H:%M:%S"),
                "body": f"[挑战回应] 针对 '{req.challenge_text}' 的补充论证。MVP mock 数据。",
                "verify": "pending",
                "confidence": 0.65,
                "evidence_count": 1,
                "streaming": False,
            }
            sess.debates.append(msg)
            yield {"event": "agent_msg", "data": json.dumps(msg, ensure_ascii=False)}
        yield {"event": "round_done", "data": json.dumps({"challenge": "applied"})}

    return EventSourceResponse(gen())


@router.post("/sessions/{session_id}/debate/summary", response_model=DebateSummary)
def debate_summary(session_id: str) -> DebateSummary:
    sess = session_store.get(session_id)
    if not sess:
        raise HTTPException(404, f"session {session_id} not found")
    bull = sum(1 for m in sess.debates if m.get("side") == "bull")
    bear = sum(1 for m in sess.debates if m.get("side") == "bear")
    neu = sum(1 for m in sess.debates if m.get("side") == "neutral")
    total = max(1, bull + bear + neu)
    return DebateSummary(
        bull_pct=round(bull * 100 / total),
        neutral_pct=round(neu * 100 / total),
        bear_pct=round(bear * 100 / total),
        main_disagreement="估值合理性 vs sector 集中度",
        blind_spots=["监管动态", "竞争对手 ASIC 渗透"],
        guardian_alert=None,
    )
