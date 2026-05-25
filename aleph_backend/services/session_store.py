"""In-memory session store + simple checkpoint tracking.

MVP only — restart loses everything. Phase 2 swaps with SQLite.
Concurrency: single asyncio event loop, dict mutations are atomic enough for
our usage; no explicit locking.
"""
from __future__ import annotations

import asyncio
import uuid
from datetime import datetime, timezone
from typing import Optional

from models.session import Checkpoint, Session


_sessions: dict[str, Session] = {}
_checkpoints: dict[str, list[Checkpoint]] = {}
# session_id -> asyncio.Queue used by SSE relays
_queues: dict[str, asyncio.Queue] = {}
# session_id -> background task handle (graph runner)
_tasks: dict[str, asyncio.Task] = {}


def _now() -> datetime:
    return datetime.now(timezone.utc)


def create(
    ticker: str,
    base_date: str,
    analysts: list[str],
    depth: str,
    llm_provider: str,
) -> Session:
    sid = str(uuid.uuid4())
    sess = Session(
        session_id=sid,
        ticker=ticker.upper(),
        base_date=base_date,
        analysts=analysts,
        depth=depth,  # type: ignore[arg-type]
        llm_provider=llm_provider,
        created_at=_now(),
        updated_at=_now(),
        current_stage="proposal",
    )
    _sessions[sid] = sess
    _checkpoints[sid] = []
    add_checkpoint(sid, title="会话创建", tag="auto", entities={"debates": 0, "reviews": 0})
    return sess


def get(session_id: str) -> Optional[Session]:
    return _sessions.get(session_id)


def update(session_id: str, **fields) -> Optional[Session]:
    sess = _sessions.get(session_id)
    if not sess:
        return None
    for k, v in fields.items():
        setattr(sess, k, v)
    sess.updated_at = _now()
    return sess


def list_all() -> list[Session]:
    return list(_sessions.values())


def add_checkpoint(
    session_id: str, *, title: str, tag: str, entities: dict
) -> Checkpoint:
    cp = Checkpoint(
        cp_id=str(uuid.uuid4()),
        session_id=session_id,
        timestamp=_now(),
        title=title,
        tag=tag,
        entities=entities,
        is_active=True,
    )
    # deactivate previous
    for prev in _checkpoints.get(session_id, []):
        prev.is_active = False
    _checkpoints.setdefault(session_id, []).append(cp)
    return cp


def list_checkpoints(session_id: str) -> list[Checkpoint]:
    return _checkpoints.get(session_id, [])


def get_queue(session_id: str) -> asyncio.Queue:
    q = _queues.get(session_id)
    if q is None:
        q = asyncio.Queue()
        _queues[session_id] = q
    return q


def set_task(session_id: str, task: asyncio.Task) -> None:
    _tasks[session_id] = task


def get_task(session_id: str) -> Optional[asyncio.Task]:
    return _tasks.get(session_id)
