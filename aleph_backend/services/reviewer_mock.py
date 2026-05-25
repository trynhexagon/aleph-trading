"""6 reviewer mock pipeline (MVP)."""
from __future__ import annotations

from services import mock_data


def run_all(session_id: str) -> list[dict]:
    return mock_data.mock_reviewers(session_id)


def summary(reviewers: list[dict]) -> dict:
    pass_n = sum(1 for r in reviewers if r["status"] == "pass")
    warn_n = sum(1 for r in reviewers if r["status"] == "warn")
    fail_n = sum(1 for r in reviewers if r["status"] == "fail")
    # use same weighting as guardian for a comparable severity
    g = mock_data.mock_guardian(reviewers)
    return {
        "total_severity": g["severity"],
        "pass_count": pass_n,
        "warn_count": warn_n,
        "fail_count": fail_n,
        "predicted_verdict": g["verdict"],
    }
