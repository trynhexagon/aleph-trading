"""§2.7 publish + exports."""
from __future__ import annotations

import asyncio
import json
import os
from pathlib import Path

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from sse_starlette.sse import EventSourceResponse

from services import publish_service, session_store

router = APIRouter()


class PublishRequest(BaseModel):
    destinations: dict[str, bool] = {"pkm": True}


@router.post("/sessions/{session_id}/publish")
async def publish(session_id: str, req: PublishRequest):
    sess = session_store.get(session_id)
    if not sess or not sess.decision:
        raise HTTPException(404, "session or decision not found")

    async def gen():
        results = []
        for dest, enabled in req.destinations.items():
            if not enabled:
                continue
            yield {"event": "dest_progress",
                   "data": json.dumps({"destination": dest, "status": "publishing"})}
            await asyncio.sleep(0.15)
            if publish_service.is_supported(dest):
                result = publish_service.publish_pkm(
                    session_id, sess.ticker, sess.base_date,
                    sess.decision.get("markdown", "(empty)"),
                )
                results.append(result)
                yield {"event": "dest_done", "data": json.dumps(result, ensure_ascii=False)}
            else:
                msg = {"destination": dest, "status": "skipped",
                       "reason": "not implemented in MVP"}
                results.append(msg)
                yield {"event": "dest_done", "data": json.dumps(msg, ensure_ascii=False)}
        sess.publish_result = {"results": results}
        session_store.update(session_id, current_stage="publish", status="done")
        yield {"event": "all_done", "data": json.dumps({"published_count": len([r for r in results if r.get('status') == 'done'])})}

    return EventSourceResponse(gen())


@router.get("/sessions/{session_id}/exports")
def list_exports(session_id: str):
    sess = session_store.get(session_id)
    if not sess:
        raise HTTPException(404, f"session {session_id} not found")
    root = Path(os.path.expanduser(os.getenv("ALEPH_PKM_ROOT", "~/PKM/aleph")))
    if not root.exists():
        return []
    out = []
    for fp in root.glob(f"*_{session_id[:8]}.md"):
        out.append({
            "filename": fp.name,
            "size": fp.stat().st_size,
            "format": "md",
            "url": str(fp),
        })
    return out
