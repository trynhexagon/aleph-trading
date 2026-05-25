"""Decision synthesis. Delegates heavy lifting to ta_adapter."""
from __future__ import annotations

from services import ta_adapter


def synthesize(session_id: str, ticker: str, horizon: str = "medium",
                final_state: dict | None = None) -> dict:
    return ta_adapter.synthesize_decision(final_state, session_id, ticker, horizon)
