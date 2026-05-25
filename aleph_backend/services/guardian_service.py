"""Guardian: weight reviewer severity → verdict."""
from __future__ import annotations

from services import mock_data


def evaluate(reviewers: list[dict]) -> dict:
    return mock_data.mock_guardian(reviewers)
