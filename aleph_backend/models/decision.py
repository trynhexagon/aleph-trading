from __future__ import annotations

from typing import Literal, Optional

from pydantic import BaseModel, Field


class GuardianVerdict(BaseModel):
    verdict: Literal["PASS", "BLOCK", "ADVISORY"]
    severity: float
    weighting: list[dict] = Field(default_factory=list)
    advisory: list[dict] = Field(default_factory=list)
    guardian_reasoning: str = ""


class GuardianOverrideRequest(BaseModel):
    original_verdict: Literal["PASS", "BLOCK", "ADVISORY"]
    override_reason: str
    user_confirm: bool = False


class Decision(BaseModel):
    decision_id: str
    session_id: str
    action: Literal["BUY", "HOLD", "SELL"]
    confidence: float
    horizon: Literal["short", "medium", "long"]
    target_price: Optional[float] = None
    stop_loss: Optional[float] = None
    position_pct: Optional[float] = None
    key_arguments: list[dict] = Field(default_factory=list)
    risks: list[dict] = Field(default_factory=list)
    action_items: list[dict] = Field(default_factory=list)
    user_verdict: Optional[Literal["accepted", "rejected", "edited"]] = None
    markdown: Optional[str] = None


class DecisionSubmitRequest(BaseModel):
    decision_id: str
    verdict: Literal["accepted", "rejected", "edited"]
    edited_markdown: Optional[str] = None
    reject_reason: Optional[str] = None
