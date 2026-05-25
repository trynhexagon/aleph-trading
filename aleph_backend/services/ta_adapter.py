"""TradingAgents adapter.

Wraps `TradingAgentsGraph.graph.stream(...)` into an async generator of
Aleph-shaped debate messages. Falls back to mock data when:

- the TradingAgents package isn't importable (e.g. dev box without deps)
- `ALEPH_MOCK_MODE=1` env is set
- the user has no LLM key configured

Design notes:
- The TradingAgents graph is synchronous, so we run it in a thread pool
  executor and bridge chunks back via an asyncio.Queue. The streaming
  endpoint reads from that queue and emits SSE events.
- We diff `bull_history` / `bear_history` between successive chunks to
  extract "the latest message". History is a multi-paragraph string with
  speaker prefixes (e.g. "Bull Analyst: ...\n\nBear Analyst: ...").
"""
from __future__ import annotations

import asyncio
import os
import uuid
from datetime import datetime
from typing import AsyncIterator, Optional

from services import mock_data


def mock_mode_enabled() -> bool:
    if os.getenv("ALEPH_MOCK_MODE") == "1":
        return True
    if not os.getenv("OPENAI_API_KEY") and not os.getenv("ANTHROPIC_API_KEY"):
        return True
    return False


def _try_import_engine():
    """Return TradingAgentsGraph class or None if not importable."""
    try:
        from tradingagents.graph.trading_graph import TradingAgentsGraph  # type: ignore
        from tradingagents.default_config import DEFAULT_CONFIG  # type: ignore
        return TradingAgentsGraph, DEFAULT_CONFIG
    except Exception:
        return None


def _depth_to_rounds(depth: str) -> int:
    return {"quick": 1, "standard": 1, "deep": 2}.get(depth, 1)


def _now_hms() -> str:
    return datetime.now().strftime("%H:%M:%S")


def _make_msg(session_id: str, agent_id: str, role: str, side: str, body: str,
              conf: float = 0.7, verify: str = "pending", ev: int = 0) -> dict:
    return {
        "msg_id": str(uuid.uuid4()),
        "session_id": session_id,
        "agent_id": agent_id,
        "agent_role": role,
        "side": side,
        "timestamp": _now_hms(),
        "body": body[:2000],
        "verify": verify,
        "confidence": conf,
        "evidence_count": ev,
        "streaming": False,
    }


async def stream_debate(
    session_id: str,
    ticker: str,
    base_date: str,
    analysts: list[str],
    depth: str,
) -> AsyncIterator[dict]:
    """Yield Aleph debate-message dicts.

    Each yielded dict is intended to become one SSE `agent_msg` event.
    """
    if mock_mode_enabled():
        async for msg in _stream_mock(session_id):
            yield msg
        return

    bundle = _try_import_engine()
    if bundle is None:
        async for msg in _stream_mock(session_id):
            yield msg
        return

    TradingAgentsGraph, DEFAULT_CONFIG = bundle

    config = DEFAULT_CONFIG.copy()
    config["max_debate_rounds"] = _depth_to_rounds(depth)
    config["max_risk_discuss_rounds"] = _depth_to_rounds(depth)
    if os.getenv("OPENAI_BASE_URL"):
        config["backend_url"] = os.getenv("OPENAI_BASE_URL")
    if os.getenv("LLM_MODEL"):
        config["quick_think_llm"] = os.getenv("LLM_MODEL")
        config["deep_think_llm"] = os.getenv("LLM_MODEL")

    selected = [a for a in ["market", "social", "news", "fundamentals"] if a in analysts]
    if not selected:
        selected = ["market", "news"]

    loop = asyncio.get_event_loop()
    queue: asyncio.Queue = asyncio.Queue()
    sentinel = object()

    def _run_graph_blocking():
        try:
            graph = TradingAgentsGraph(selected, config=config, debug=False)
            init_state = graph.propagator.create_initial_state(ticker, base_date)
            args = graph.propagator.get_graph_args()
            prev_bull, prev_bear = "", ""
            prev_reports = {"market_report": "", "news_report": "",
                            "fundamentals_report": "", "sentiment_report": ""}
            for chunk in graph.graph.stream(init_state, **args):
                # analyst reports
                for key in prev_reports:
                    val = chunk.get(key)
                    if val and val != prev_reports[key]:
                        prev_reports[key] = val
                        side = "neutral"
                        role_map = {"market_report": ("market_analyst", "Analyst · 价格行为", "bull"),
                                    "news_report": ("news_analyst", "Analyst · 新闻/事件", "bear"),
                                    "fundamentals_report": ("fundamentals_analyst", "Analyst · 财务/估值", "bull"),
                                    "sentiment_report": ("social_analyst", "Analyst · 情绪", "bear")}
                        aid, role, side = role_map.get(key, ("analyst", "Analyst", "neutral"))
                        body = val if len(val) < 2000 else val[:1800] + "..."
                        loop.call_soon_threadsafe(
                            queue.put_nowait,
                            _make_msg(session_id, aid, role, side, body, conf=0.72)
                        )
                # debate (bull / bear)
                ids = chunk.get("investment_debate_state") or {}
                bh = ids.get("bull_history", "") or ""
                if bh and bh != prev_bull:
                    delta = bh[len(prev_bull):].strip()
                    prev_bull = bh
                    if delta:
                        loop.call_soon_threadsafe(
                            queue.put_nowait,
                            _make_msg(session_id, "bull_researcher", "Researcher · 多头",
                                      "bull", delta, conf=0.79)
                        )
                eh = ids.get("bear_history", "") or ""
                if eh and eh != prev_bear:
                    delta = eh[len(prev_bear):].strip()
                    prev_bear = eh
                    if delta:
                        loop.call_soon_threadsafe(
                            queue.put_nowait,
                            _make_msg(session_id, "bear_researcher", "Researcher · 空头",
                                      "bear", delta, conf=0.77)
                        )
                # trader plan
                if chunk.get("trader_investment_plan"):
                    plan = chunk["trader_investment_plan"]
                    loop.call_soon_threadsafe(
                        queue.put_nowait,
                        _make_msg(session_id, "trader", "Trader · 执行建议",
                                  "neutral", plan, conf=0.68, verify="pending")
                    )
                # final decision
                if chunk.get("final_trade_decision"):
                    fd = chunk["final_trade_decision"]
                    loop.call_soon_threadsafe(
                        queue.put_nowait,
                        _make_msg(session_id, "portfolio_manager", "PM · 最终判决",
                                  "neutral", fd, conf=0.80, verify="ok")
                    )
        except Exception as e:  # pragma: no cover - hard to test live engine
            loop.call_soon_threadsafe(
                queue.put_nowait,
                _make_msg(session_id, "system", "System", "neutral",
                          f"[error] engine failed: {type(e).__name__}: {e}",
                          conf=0.0, verify="fail")
            )
        finally:
            loop.call_soon_threadsafe(queue.put_nowait, sentinel)

    fut = loop.run_in_executor(None, _run_graph_blocking)
    try:
        while True:
            item = await queue.get()
            if item is sentinel:
                break
            yield item
    finally:
        await fut


async def _stream_mock(session_id: str) -> AsyncIterator[dict]:
    """Yield 12 mock messages with small delays so SSE feels live."""
    for m in mock_data.mock_debate_messages(session_id):
        await asyncio.sleep(0.15)
        yield m


def synthesize_decision(final_state: Optional[dict], session_id: str, ticker: str,
                         horizon: str = "medium") -> dict:
    """Build Decision dict. If real final_state present, use process_signal."""
    if final_state is None or mock_mode_enabled():
        return mock_data.mock_decision(session_id, ticker, horizon)
    bundle = _try_import_engine()
    if bundle is None:
        return mock_data.mock_decision(session_id, ticker, horizon)
    TradingAgentsGraph, _ = bundle
    try:
        graph = TradingAgentsGraph(["market"], debug=False)
        signal = graph.process_signal(final_state.get("final_trade_decision", ""))
    except Exception:
        signal = "HOLD"
    action = signal.strip().upper() if signal.strip().upper() in {"BUY", "HOLD", "SELL"} else "HOLD"
    base = mock_data.mock_decision(session_id, ticker, horizon)
    base["action"] = action
    base["markdown"] = (
        f"# {ticker} · {action} · {horizon}\n\n"
        f"{final_state.get('final_trade_decision', '')[:2000]}\n"
    )
    return base
