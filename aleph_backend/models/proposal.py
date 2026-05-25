from __future__ import annotations

from typing import Optional

from pydantic import BaseModel, Field


class Proposal(BaseModel):
    proposal_id: str
    session_id: str
    domain_definition: str
    first_principle_questions: list[str] = Field(default_factory=list)
    confirmed: bool = False
    edits: Optional[dict] = None


class ProposalConfirmRequest(BaseModel):
    proposal_id: str
    approved: bool = True
    edits: Optional[dict] = None
