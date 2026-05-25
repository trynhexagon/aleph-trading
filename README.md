<div align="center">

# 🜀 Aleph

**A multi-agent LLM workbench for equity research — desktop UI, FastAPI backend, ten providers, one graph.**

[![License: Apache 2.0](https://img.shields.io/badge/License-Apache_2.0-blue.svg)](LICENSE)
[![Python](https://img.shields.io/badge/Python-3.10%2B-3776AB?logo=python&logoColor=white)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.110%2B-009688?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![LangGraph](https://img.shields.io/badge/LangGraph-0.4%2B-1C3C3C)](https://langchain-ai.github.io/langgraph/)
[![Upstream: TradingAgents](https://img.shields.io/badge/Upstream-TauricResearch%2FTradingAgents-14C290)](https://github.com/TauricResearch/TradingAgents)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](CONTRIBUTING.md)

[Quick Start](#quick-start) · [Architecture](#architecture) · [Providers](#supported-llm-providers) · [Roadmap](#roadmap) · [Acknowledgements](#acknowledgements)

</div>

---

## Why Aleph

[`TradingAgents`](https://github.com/TauricResearch/TradingAgents) is a beautiful research artifact: a multi-agent LangGraph that debates market, news, fundamentals, sentiment, and risk before issuing a trade view. It runs in a Python REPL or CLI.

Aleph turns that research code into **something you can actually click**:

- A **FastAPI service** (`aleph_backend/`) that wraps the graph behind 20 REST/SSE endpoints — sessions, streaming proposals, multi-round debates, risk panels, history, replay.
- A **desktop-style web UI** (`aleph/`) for picking the ticker, tweaking analyst rosters, watching agents reason live, and reading the final memo.
- **Ten LLM providers** out of the box — OpenAI, Anthropic, Google, DeepSeek, OpenRouter, plus China-friendly stacks: PPIO, Kimi/Moonshot, DashScope, Zhipu, MiniMax. Switch with one env var.
- **Mock mode** for offline development — no key, no spend, deterministic responses, full UI walkthrough.
- **PPIO-first** validation harness (`run_validation_ppio.py`) for low-cost rehearsals before hitting frontier models.

If you wanted to put TradingAgents in front of a portfolio manager, an analyst, or yourself on a phone over Tailscale — that is what Aleph is.

> **Aleph is research software.** Outputs are model-generated narratives, not investment advice. See [SECURITY.md](SECURITY.md) and [LICENSE](LICENSE).

---

## Demo

<!--
  Drop a 10–20 s GIF of the desktop UI here. Until then, this block
  shows what the workflow looks like.
-->

```
┌─ Ticker ──── NVDA ─────────────┐    ┌─ Analysts ──────────────────────┐
│ Date    2026-05-25             │    │ ☑ market   ☑ news               │
│ Depth   ☑ standard ☐ deep      │    │ ☑ fundamentals  ☑ social        │
└────────────────────────────────┘    └─────────────────────────────────┘

┌─ Live debate ──────────────────────────────────────────────────────────┐
│ [bull]   Q1 datacenter revenue ↑ 73 % YoY, supply unlocked …           │
│ [bear]   Inventory build at hyperscalers is now visible in CSP guides …│
│ [risk]   Aggressive scenario assumes margin holding above 60 % …       │
└────────────────────────────────────────────────────────────────────────┘

┌─ Final memo ───────────────────────────────────────────────────────────┐
│ Recommendation: HOLD, scale-in on -8 % drawdown                        │
│ Confidence:    medium                                                  │
│ Top risks:     1) capacity overshoot   2) China export rule update     │
└────────────────────────────────────────────────────────────────────────┘
```

(Replace this block with an actual screenshot or GIF — see `assets/`.)

---

## Quick Start

### Option A — backend only (5 min)

```bash
# 1. clone
git clone https://github.com/<owner>/aleph-trading.git
cd aleph-trading

# 2. install (uses uv if available, else pip)
uv sync || pip install -e .

# 3. configure — copy the template, then fill in YOUR keys
cp .env.example .env
$EDITOR .env

# 4. run the backend
cd aleph_backend && python main.py     # http://localhost:8787
```

Smoke test:

```bash
curl -s localhost:8787/api/v1/health
open http://localhost:8787/docs        # OpenAPI explorer
```

### Option B — full UI + backend

```bash
# In one terminal:
cd aleph_backend && python main.py

# In another:
cd aleph
python -m http.server 8000             # then open http://localhost:8000
```

The UI talks to the backend at `:8787` by default; override with
`ALEPH_API_BASE` in the URL hash.

### Option C — no key, no spend (mock mode)

```bash
export ALEPH_MOCK_MODE=1
python main.py
```

Mock mode returns deterministic agent responses, runs the full UI end-to-end,
and is the recommended way to develop UI changes.

---

## Supported LLM Providers

| Provider | Env var | Notes |
|---|---|---|
| OpenAI | `OPENAI_API_KEY` | Default. Any OpenAI-compatible base URL works. |
| **PPIO** | `OPENAI_API_KEY` + `OPENAI_BASE_URL=https://api.ppinfra.com/v3/openai` | Cheapest path for rehearsal runs; see `run_with_ppio.sh`. |
| **Kimi / Moonshot** | `OPENAI_API_KEY` + base URL `https://api.moonshot.cn/v1` | Strong CN-context model. |
| Anthropic | `ANTHROPIC_API_KEY` | Claude models. |
| Google | `GOOGLE_API_KEY` | Gemini. |
| DeepSeek | `DEEPSEEK_API_KEY` | Cost-efficient reasoning. |
| DashScope | `DASHSCOPE_API_KEY` / `DASHSCOPE_CN_API_KEY` | Qwen family. |
| Zhipu | `ZHIPU_API_KEY` / `ZHIPU_CN_API_KEY` | GLM. |
| MiniMax | `MINIMAX_API_KEY` / `MINIMAX_CN_API_KEY` | abab series. |
| OpenRouter | `OPENROUTER_API_KEY` | Aggregator. |
| Ollama (local) | `OLLAMA_BASE_URL` | Self-hosted models. |

Provider, model, and base URL can also be set programmatically via the
backend `/api/v1/config/llm` endpoint — convenient for swapping providers
without restarting.

---

## Architecture

```
┌─────────────────────────────────────────────────────────────────────────┐
│                            Aleph desktop UI                             │
│           (aleph/ — vanilla JS + atoms.jsx, served as static)           │
└──────────────────────────────────────┬──────────────────────────────────┘
                                       │  REST + SSE
                                       ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                       aleph_backend (FastAPI :8787)                     │
│   /sessions  /proposal  /debate  /risk  /history  /runs  /config  …     │
│             20 endpoints · 9 groups · OpenAPI at /docs                  │
└──────────────────────────────────────┬──────────────────────────────────┘
                                       │
                                       ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                     tradingagents/ (LangGraph)                          │
│                                                                         │
│   ┌─ analysts ─┐    ┌─ research/debate ─┐    ┌─ risk panel ─┐           │
│   │ market     │    │ bull       bear   │    │ aggressive   │           │
│   │ news       ├───►│ debate     judge  ├───►│ neutral      ├──► memo   │
│   │ fundamental│    │ memory     reflect│    │ conservative │           │
│   │ social     │    └───────────────────┘    └──────────────┘           │
│   └────────────┘                                                        │
└──────────────────────────────────────┬──────────────────────────────────┘
                                       │
                                       ▼
                  ┌──────────────────────────────────────┐
                  │   LLM clients (10 providers)          │
                  │   Yahoo · Reddit · StockTwits · Finn  │
                  └──────────────────────────────────────┘
```

Full REST/SSE contract: [`aleph_backend/API_CONTRACT.md`](aleph_backend/API_CONTRACT.md).

---

## Project Layout

```
aleph-trading/
├── tradingagents/         # Upstream graph: agents, dataflows, LLM clients
├── aleph_backend/         # FastAPI service wrapping the graph (Aleph)
├── aleph/                 # Desktop-style web UI (Aleph)
├── cli/                   # CLI extensions
├── tests/                 # Unit + integration tests
├── scripts/               # Dev utilities
├── assets/                # Logos, screenshots
├── pyproject.toml
├── docker-compose.yml
├── LICENSE                # Apache 2.0 (inherited from upstream)
├── NOTICE                 # Upstream attribution per Apache 2.0 §4(d)
└── README.md              # this file
```

---

## Roadmap

- [x] FastAPI backend wrapping the LangGraph (`aleph_backend/`, v0.1)
- [x] Desktop-style UI served from `/ui/` (v0.1.2)
- [x] PPIO provider integration + validation harness
- [x] Mock mode for offline development
- [ ] Multi-ticker portfolio view
- [ ] Persistent run history (SQLite default, Postgres optional)
- [ ] Backtester integration (`backtrader`)
- [ ] Pluggable data sources beyond US equities
- [ ] Container build + one-command deploy
- [ ] Browser-extension companion for in-context lookups

PRs and ideas welcome — see [CONTRIBUTING.md](CONTRIBUTING.md).

---

## Acknowledgements

Aleph builds on top of the open-source [`TradingAgents`](https://github.com/TauricResearch/TradingAgents) project by **TauricResearch** and a wider community of contributors. The core agent graph, the multi-analyst debate pattern, and the reflection loop are upstream work — please cite the
[TradingAgents paper (arXiv:2412.20138)](https://arxiv.org/abs/2412.20138) if
this code helps your research.

Aleph contributes a service layer (FastAPI), a UI, additional provider
integrations, and a validation harness on top.

The upstream README is preserved as [README_UPSTREAM.md](README_UPSTREAM.md);
new contributions should target Aleph-specific surfaces unless they make
sense to upstream as well.

---

## License

Apache License 2.0 — see [LICENSE](LICENSE) for full text and [NOTICE](NOTICE)
for attribution.

> Aleph is research / analytical tooling. It is **not** investment advice and
> the maintainers accept no liability for losses incurred from acting on its
> outputs.
