"""End-to-end smoke test: create session → proposal → confirm → debate → reviews
→ guardian → decision → submit → publish.

Forces mock mode so TradingAgents engine isn't imported.
"""
from __future__ import annotations

import os
import sys
from pathlib import Path

os.environ["ALEPH_MOCK_MODE"] = "1"
os.environ["ALEPH_PKM_ROOT"] = str(Path("/tmp/aleph-test-pkm"))

# allow running from anywhere
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from fastapi.testclient import TestClient  # noqa: E402
from app import app  # noqa: E402

client = TestClient(app)


def _sse_events(resp_text: str) -> list[tuple[str, str]]:
    """Parse SSE stream text into [(event, data), ...]."""
    out = []
    cur_event, cur_data = None, []
    for line in resp_text.splitlines():
        if line.startswith("event:"):
            cur_event = line[6:].strip()
        elif line.startswith("data:"):
            cur_data.append(line[5:].strip())
        elif line == "":
            if cur_event:
                out.append((cur_event, "\n".join(cur_data)))
            cur_event, cur_data = None, []
    return out


def test_health():
    r = client.get("/api/v1/health")
    assert r.status_code == 200
    assert r.json()["status"] == "ok"


def test_full_happy_path():
    # 1. create session
    r = client.post("/api/v1/sessions", json={
        "ticker": "NVDA", "base_date": "2026-05-25",
        "analysts": ["market", "news"], "depth": "standard",
        "llm_provider": "openai",
    })
    assert r.status_code == 200, r.text
    sid = r.json()["session_id"]

    # 2. proposal generate (SSE)
    with client.stream("POST", f"/api/v1/sessions/{sid}/proposal/generate") as resp:
        text = "".join(resp.iter_text())
    events = _sse_events(text)
    assert any(e == "done" for e, _ in events)

    sess = client.get(f"/api/v1/sessions/{sid}").json()
    pid = sess["proposal"]["proposal_id"]

    # 3. proposal confirm
    r = client.post(f"/api/v1/sessions/{sid}/proposal/confirm", json={
        "proposal_id": pid, "approved": True,
    })
    assert r.status_code == 200

    # 4. debate start (SSE)
    with client.stream("POST", f"/api/v1/sessions/{sid}/debate/start", json={"round": 1}) as resp:
        text = "".join(resp.iter_text())
    events = _sse_events(text)
    agent_msgs = [e for e, _ in events if e == "agent_msg"]
    assert len(agent_msgs) >= 6  # at least bullSide

    # 5. debate summary
    r = client.post(f"/api/v1/sessions/{sid}/debate/summary")
    assert r.status_code == 200
    assert "bull_pct" in r.json()

    # 6. reviews start
    with client.stream("POST", f"/api/v1/sessions/{sid}/reviews/start") as resp:
        text = "".join(resp.iter_text())
    events = _sse_events(text)
    assert sum(1 for e, _ in events if e == "reviewer_done") == 6

    # 7. guardian evaluate
    r = client.post(f"/api/v1/sessions/{sid}/guardian/evaluate")
    assert r.status_code == 200
    assert r.json()["verdict"] in {"PASS", "ADVISORY", "BLOCK"}

    # 8. decision synthesize
    with client.stream("POST", f"/api/v1/sessions/{sid}/decision/synthesize",
                       json={"selected_horizon": "medium"}) as resp:
        text = "".join(resp.iter_text())
    events = _sse_events(text)
    assert any(e == "done" for e, _ in events)

    sess = client.get(f"/api/v1/sessions/{sid}").json()
    did = sess["decision"]["decision_id"]

    # 9. decision submit
    r = client.post(f"/api/v1/sessions/{sid}/decision/submit", json={
        "decision_id": did, "verdict": "accepted",
    })
    assert r.status_code == 200
    assert r.json()["next_stage"] == "publish"

    # 10. publish
    with client.stream("POST", f"/api/v1/sessions/{sid}/publish",
                       json={"destinations": {"pkm": True, "telegram": True}}) as resp:
        text = "".join(resp.iter_text())
    events = _sse_events(text)
    assert any(e == "all_done" for e, _ in events)

    # 11. exports
    r = client.get(f"/api/v1/sessions/{sid}/exports")
    assert r.status_code == 200
    assert len(r.json()) >= 1

    # 12. checkpoints
    r = client.get(f"/api/v1/sessions/{sid}/checkpoints")
    assert r.status_code == 200
    assert len(r.json()) >= 4  # create + intervention_1 + auto + decision + ...
