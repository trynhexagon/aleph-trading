from __future__ import annotations

from typing import Literal, Optional

from pydantic import BaseModel


class DebateMessage(BaseModel):
    msg_id: str
    session_id: str
    agent_id: str
    agent_role: str
    side: Literal["bull", "bear", "neutral"]
    timestamp: str  # HH:MM:SS
    body: str
    verify: Literal["ok", "warn", "fail", "pending"] = "pending"
    confidence: Optional[float] = None
    evidence_count: int = 0
    streaming: bool = False


class DebateStartRequest(BaseModel):
    round: int = 1


class DebateChallengeRequest(BaseModel):
    challenge_text: str
    target_agents: list[str] = []
    pause_before: bool = True


class DebateSummary(BaseModel):
    bull_pct: int
    neutral_pct: int
    bear_pct: int
    main_disagreement: str
    blind_spots: list[str] = []
    guardian_alert: Optional[str] = None
