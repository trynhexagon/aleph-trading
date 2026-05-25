"""§2.4 reviewers (MVP: 6 reviewer mock)."""
from __future__ import annotations

import asyncio
import json

from fastapi import APIRouter, HTTPException
from sse_starlette.sse import EventSourceResponse

from services import reviewer_mock, session_store

router = APIRouter()


@router.post("/sessions/{session_id}/reviews/start")
async def start_reviews(session_id: str):
    sess = session_store.get(session_id)
    if not sess:
        raise HTTPException(404, f"session {session_id} not found")
    reviewers = reviewer_mock.run_all(session_id)
    sess.reviews = reviewers
    session_store.update(session_id, current_stage="review")

    async def gen():
        for r in reviewers:
            # progress event
            yield {"event": "reviewer_progress",
                   "data": json.dumps({"reviewer_id": r["reviewer_id"],
                                       "status": "running", "progress": 50})}
            await asyncio.sleep(0.2)
            yield {"event": "reviewer_done", "data": json.dumps(r, ensure_ascii=False)}
            await asyncio.sleep(0.1)
        total = reviewer_mock.summary(reviewers)
        session_store.add_checkpoint(session_id, title="6 reviewer 完成",
                                      tag="auto", entities={"reviews": len(reviewers)})
        yield {"event": "all_done", "data": json.dumps(total, ensure_ascii=False)}

    return EventSourceResponse(gen())


@router.get("/sessions/{session_id}/reviews/summary")
def review_summary(session_id: str):
    sess = session_store.get(session_id)
    if not sess:
        raise HTTPException(404, f"session {session_id} not found")
    if not sess.reviews:
        raise HTTPException(409, "reviews not yet run")
    return reviewer_mock.summary(sess.reviews)
