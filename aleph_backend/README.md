# Aleph Backend (MVP)

FastAPI bridge between the Aleph desktop UI and the TradingAgents engine.
See `API_CONTRACT.md` for the full endpoint contract (20 endpoints, 9 groups).

## Quick start (5 min)

```bash
cd aleph_backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt

# Optional — point at a real LLM (otherwise runs in mock mode)
export OPENAI_API_KEY=sk-...
export OPENAI_BASE_URL=https://api.openai.com/v1   # or kimi / ollama
export LLM_MODEL=gpt-4o-mini

# Force mock for offline dev
export ALEPH_MOCK_MODE=1

python main.py    # listens on :8787
```

Health check: `curl http://localhost:8787/api/v1/health`
OpenAPI docs: <http://localhost:8787/docs>

## Curl smoke (5 calls)

```bash
# 1. health
curl -s localhost:8787/api/v1/health

# 2. create session
SID=$(curl -s -X POST localhost:8787/api/v1/sessions \
  -H 'content-type: application/json' \
  -d '{"ticker":"NVDA","base_date":"2026-05-25","depth":"standard","llm_provider":"openai","analysts":["market","news","fundamentals","social"]}' \
  | python -c 'import sys,json;print(json.load(sys.stdin)["session_id"])')
echo $SID

# 3. proposal SSE
curl -N -X POST localhost:8787/api/v1/sessions/$SID/proposal/generate

# 4. debate SSE
curl -N -X POST localhost:8787/api/v1/sessions/$SID/debate/start \
  -H 'content-type: application/json' -d '{"round":1}'

# 5. fetch session snapshot
curl -s localhost:8787/api/v1/sessions/$SID | jq .
```

## Test

```bash
ALEPH_MOCK_MODE=1 pytest tests/test_smoke.py -v
```

`test_full_happy_path` walks the entire 12-step pipeline.

## TradingAgents integration limits

| Endpoint | MVP | Phase 2 |
|---|---|---|
| `proposal/generate` | mock 200-字 + 5 问 | thesis agent LLM call |
| `debate/start` | wraps real `graph.stream()` when key present; else mock | LangGraph `interrupt()` for true #2 |
| `debate/challenge` | mock rebuttal | inject into running graph state |
| `reviews/start` | 6 reviewer fixture (mirrors UI JSX) | real reviewer subgraphs |
| `guardian/evaluate` | weighted severity from reviewer scores | risk-rules.yaml engine |
| `decision/synthesize` | uses `process_signal(final_state)` when available | streaming LLM render |
| `publish` | local markdown (`~/PKM/aleph/`) only | Telegram / Notion / Linear / git |

## Known limits / Phase 2 TODO

- In-memory session store (restart = lose all). Swap with SQLite.
- No auth. CORS wide open.
- SSE relay does **not** use `LangGraph.interrupt()` yet, so介入点 #2 is best-effort (state freeze at user click, not at LLM boundary).
- `final_state` from real engine is not yet stashed onto the Session model — `decision/synthesize` falls back to mock-derived markdown if engine path returns blank.
- Reviewer mock data is hard-coded NVDA-flavored; replace with template + slot filling.

## Layout

```
aleph_backend/
├── app.py / main.py            # FastAPI + uvicorn entry
├── api/*.py                    # 9 routers (= 9 groups in API_CONTRACT)
├── models/*.py                 # pydantic v2 models per §1
├── services/
│   ├── session_store.py        # in-memory store + checkpoints
│   ├── ta_adapter.py           # TradingAgents bridge (sync→async SSE)
│   ├── mock_data.py            # UI-faithful fixtures
│   ├── proposal_service.py
│   ├── reviewer_mock.py
│   ├── guardian_service.py
│   ├── decision_service.py
│   └── publish_service.py
└── tests/test_smoke.py         # 1 e2e walk + health check
```
