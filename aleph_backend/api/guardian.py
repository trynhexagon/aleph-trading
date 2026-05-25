"""§2.5 guardian (介入点 #3 半 mock)."""
from __future__ import annotations

from datetime import datetime, timezone

from fastapi import APIRouter, HTTPException

from models import GuardianOverrideRequest
from services import guardian_service, session_store

router = APIRouter()


@router.post("/sessions/{session_id}/guardian/evaluate")
def evaluate(session_id: str):
    sess = session_store.get(session_id)
    if not sess:
        raise HTTPException(404, f"session {session_id} not found")
    if not sess.reviews:
        raise HTTPException(409, "reviewers must run before guardian")
    verdict = guardian_service.evaluate(sess.reviews)
    sess.guardian = verdict
    session_store.update(session_id, current_stage="guardian")
    session_store.add_checkpoint(session_id, title=f"guardian {verdict['verdict']} · {verdict['severity']}",
                                  tag="auto", entities={"reviews": len(sess.reviews)})
    return verdict


@router.post("/sessions/{session_id}/guardian/override")
def override(session_id: str, req: GuardianOverrideRequest):
    sess = session_store.get(session_id)
    if not sess:
        raise HTTPException(404, f"session {session_id} not found")
    if not req.user_confirm:
        raise HTTPException(400, "override requires user_confirm=true")
    if not req.override_reason or len(req.override_reason) < 5:
        raise HTTPException(400, "override_reason too short (min 5 chars)")
    audit = {
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "user_id": "local",
        "original_verdict": req.original_verdict,
        "reason": req.override_reason,
    }
    if sess.guardian:
        sess.guardian["override"] = audit
    session_store.add_checkpoint(session_id, title="guardian override",
                                  tag="intervention_3", entities={"override": True})
    return {"accepted": True, "audit_trail": audit}
