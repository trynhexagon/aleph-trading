"""Proposal generation. MVP returns mock; later swaps with LLM call."""
from __future__ import annotations

import uuid

from services import mock_data


def generate(session_id: str, ticker: str, base_date: str) -> dict:
    proposal_dict = mock_data.mock_proposal(ticker, base_date)
    return {
        "proposal_id": str(uuid.uuid4()),
        "session_id": session_id,
        "domain_definition": proposal_dict["domain_definition"],
        "first_principle_questions": proposal_dict["first_principle_questions"],
        "confirmed": False,
        "edits": None,
    }
