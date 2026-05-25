from __future__ import annotations

from typing import Literal, Optional

from pydantic import BaseModel, Field


class ReviewerReport(BaseModel):
    reviewer_id: str
    session_id: str
    status: Literal["pass", "warn", "fail"]
    severity: float
    runtime_ms: int
    findings: list[str] = Field(default_factory=list)
    badge: Optional[str] = None
    zt_log: list[dict] = Field(default_factory=list)


class ReviewSummary(BaseModel):
    total_severity: float
    pass_count: int
    warn_count: int
    fail_count: int
    predicted_verdict: Literal["PASS", "BLOCK", "ADVISORY"]
