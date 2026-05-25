"""Session + checkpoint pydantic models (API_CONTRACT §1 / §2.1 / §2.8)."""
from __future__ import annotations

from datetime import datetime
from typing import Literal, Optional

from pydantic import BaseModel, Field


SessionStatus = Literal["created", "running", "awaiting_intervention", "done", "failed"]
StageName = Literal["proposal", "debate", "review", "guardian", "decision", "publish"]


class CreateSessionRequest(BaseModel):
    ticker: str
    base_date: str
    analysts: list[str] = Field(default_factory=lambda: ["market", "news", "fundamentals", "social"])
    depth: Literal["quick", "standard", "deep"] = "standard"
    llm_provider: str = "openai"


class CreateSessionResponse(BaseModel):
    session_id: str
    status: SessionStatus
    estimated_time_sec: int
    estimated_cost_usd: float


class Session(BaseModel):
    session_id: str
    ticker: str
    base_date: str
    analysts: list[str]
    depth: Literal["quick", "standard", "deep"]
    llm_provider: str
    status: SessionStatus = "created"
    created_at: datetime
    updated_at: datetime
    current_stage: Optional[StageName] = None
    # Nested data attached lazily.
    proposal: Optional[dict] = None
    debates: list[dict] = Field(default_factory=list)
    reviews: list[dict] = Field(default_factory=list)
    guardian: Optional[dict] = None
    decision: Optional[dict] = None
    publish_result: Optional[dict] = None


class Checkpoint(BaseModel):
    cp_id: str
    session_id: str
    timestamp: datetime
    title: str
    tag: str
    entities: dict
    is_active: bool = False
