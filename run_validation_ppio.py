"""TradingAgents validation script with PPIO Anthropic backend.

Runs 1-2 tickers through the full multi-agent pipeline and saves decisions + token usage.
"""
import json
import os
import sys
import time
from datetime import datetime

from tradingagents.default_config import DEFAULT_CONFIG
from tradingagents.graph import trading_graph as _tg
from tradingagents.graph.trading_graph import TradingAgentsGraph

# --- Inject timeout + max_retries for PPIO upstream stability ---
_original_get_provider_kwargs = _tg.TradingAgentsGraph._get_provider_kwargs
def _patched_get_provider_kwargs(self):
    kwargs = _original_get_provider_kwargs(self)
    if self.config.get("llm_provider", "").lower() == "anthropic":
        kwargs.setdefault("timeout", 300)
        kwargs.setdefault("max_retries", 5)
    return kwargs
_tg.TradingAgentsGraph._get_provider_kwargs = _patched_get_provider_kwargs
print("[patch] Anthropic LLM kwargs: timeout=300, max_retries=5")

# --- Aggressive retry wrapper for PPIO transient disconnects ---
# PPIO's Anthropic-compatible endpoint sometimes returns RemoteProtocolError
# (mapped to anthropic.APIConnectionError). The SDK's built-in retries
# don't always catch this. We wrap invoke() with manual retry + exponential
# backoff to guarantee progress.
import time as _time
import anthropic as _anth
from tradingagents.llm_clients import anthropic_client as _anth_client

_OriginalNCA = _anth_client.NormalizedChatAnthropic

class _RetryingNCA(_OriginalNCA):
    def invoke(self, input, config=None, **kwargs):
        max_attempts = 8
        backoff = 2.0
        last_err = None
        for attempt in range(1, max_attempts + 1):
            try:
                return super().invoke(input, config, **kwargs)
            except (_anth.APIConnectionError, _anth.APITimeoutError) as e:
                last_err = e
                if attempt < max_attempts:
                    print(f"[retry] APIConnectionError on attempt {attempt}/{max_attempts}; "
                          f"sleeping {backoff:.1f}s then retrying", flush=True)
                    _time.sleep(backoff)
                    backoff = min(backoff * 1.7, 30.0)
                else:
                    raise
        raise last_err

_anth_client.NormalizedChatAnthropic = _RetryingNCA
print("[patch] NormalizedChatAnthropic wrapped with 8-attempt retry on APIConnectionError")

# --- Payload sniffer: log every Anthropic API call's request body shape ---
# This will let us pinpoint which Sentiment Analyst payload makes PPIO drop.
import json as _json
from anthropic.resources.messages import messages as _msgs_mod

_orig_create = _msgs_mod.Messages.create
_call_count = [0]
def _sniffed_create(self, **kwargs):
    _call_count[0] += 1
    n = _call_count[0]
    # Summary
    model = kwargs.get("model")
    max_tokens = kwargs.get("max_tokens")
    sys_arg = kwargs.get("system")
    sys_len = len(sys_arg) if isinstance(sys_arg, str) else (sum(len(b.get("text","")) for b in sys_arg) if isinstance(sys_arg, list) else 0)
    msgs = kwargs.get("messages", [])
    tools = kwargs.get("tools")
    other_keys = [k for k in kwargs if k not in ("model","max_tokens","system","messages","tools")]
    msg_summary = []
    for m in msgs:
        role = m.get("role") if isinstance(m, dict) else getattr(m, "role", "?")
        c = m.get("content") if isinstance(m, dict) else getattr(m, "content", "")
        if isinstance(c, str):
            cl = len(c)
        elif isinstance(c, list):
            cl = sum(len(b.get("text","")) if isinstance(b, dict) else len(str(b)) for b in c)
        else:
            cl = -1
        msg_summary.append(f"{role}:{cl}c")
    print(f"[sniff #{n}] model={model} max_tokens={max_tokens} sys_len={sys_len} msgs=[{', '.join(msg_summary)}] tools={'yes' if tools else 'no'} extra={other_keys}", flush=True)
    try:
        return _orig_create(self, **kwargs)
    except Exception as e:
        print(f"[sniff #{n}] ❌ {type(e).__name__}: {str(e)[:200]}", flush=True)
        raise
_msgs_mod.Messages.create = _sniffed_create
print("[patch] anthropic.Messages.create wrapped with payload sniffer")

# --- Failing-payload dumper: on APIConnectionError, save full payload to disk ---
import os as _os, traceback as _tb
_dump_dir = _os.path.expanduser("~/Documents/Onwer-proj/TradingAgents/validation_runs")
_os.makedirs(_dump_dir, exist_ok=True)
_orig_create_2 = _msgs_mod.Messages.create  # the sniffer-wrapped one
def _dumping_create(self, **kwargs):
    try:
        return _orig_create_2(self, **kwargs)
    except _anth.APIConnectionError as e:
        # Dump kwargs to disk on FIRST disconnect (only once per ticker)
        dump_path = _os.path.join(_dump_dir, f"failing_payload_call{_call_count[0]}.json")
        if not _os.path.exists(dump_path):
            try:
                # Serialize messages safely
                serial_msgs = []
                for m in kwargs.get("messages", []):
                    if isinstance(m, dict):
                        serial_msgs.append(m)
                    else:
                        serial_msgs.append({"role": getattr(m, "role", "?"), "content": str(getattr(m, "content", ""))})
                payload = {
                    "model": kwargs.get("model"),
                    "max_tokens": kwargs.get("max_tokens"),
                    "system": kwargs.get("system"),
                    "messages": serial_msgs,
                    "tools": kwargs.get("tools"),
                    "other_keys": [k for k in kwargs if k not in ("model","max_tokens","system","messages","tools")],
                }
                with open(dump_path, "w", encoding="utf-8") as f:
                    _json.dump(payload, f, ensure_ascii=False, indent=2)
                print(f"[dump] failing payload saved → {dump_path}", flush=True)
            except Exception as dump_err:
                print(f"[dump] FAILED to save payload: {dump_err}", flush=True)
        raise
_msgs_mod.Messages.create = _dumping_create
print("[patch] failing payload dumper installed")

OUTPUT_DIR = os.path.expanduser("~/Documents/Onwer-proj/TradingAgents/validation_runs")
os.makedirs(OUTPUT_DIR, exist_ok=True)

# Tickers to validate.
# NVDA + AAPL = liquid, well-covered by yfinance, classic test cases.
# Date should be a past trading day with full historical context.
TARGETS = [
    ("NVDA",  "2026-05-15"),
    ("TSLA",  "2026-05-15"),
    ("AAPL",  "2026-05-15"),
    ("MSFT",  "2026-05-15"),
    ("GOOGL", "2026-05-15"),
]

def run_one(ticker: str, date: str):
    print(f"\n{'='*70}")
    print(f"  TICKER: {ticker}  |  DATE: {date}")
    print(f"  deep_think  = {DEFAULT_CONFIG['deep_think_llm']}")
    print(f"  quick_think = {DEFAULT_CONFIG['quick_think_llm']}")
    print(f"  backend_url = {DEFAULT_CONFIG['backend_url']}")
    print(f"  llm_provider= {DEFAULT_CONFIG['llm_provider']}")
    print(f"{'='*70}\n", flush=True)

    config = DEFAULT_CONFIG.copy()

    t0 = time.time()
    ta = TradingAgentsGraph(debug=False, config=config)
    final_state, decision = ta.propagate(ticker, date)
    elapsed = time.time() - t0

    out_path = os.path.join(OUTPUT_DIR, f"{ticker}_{date}_decision.json")
    payload = {
        "ticker": ticker,
        "date": date,
        "decision": str(decision),
        "elapsed_seconds": elapsed,
        "config": {
            "llm_provider": config["llm_provider"],
            "deep_think_llm": config["deep_think_llm"],
            "quick_think_llm": config["quick_think_llm"],
            "backend_url": config["backend_url"],
        },
        "timestamp": datetime.now().isoformat(),
    }
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, indent=2)
    print(f"\n[✓] {ticker} done in {elapsed:.1f}s")
    print(f"[✓] Decision saved → {out_path}")
    print(f"\n--- DECISION ({ticker}) ---")
    print(decision)
    print(f"--- END DECISION ---\n", flush=True)

    return payload


def main():
    print(f"\n{'#'*70}")
    print(f"# TradingAgents Validation Run | Start: {datetime.now().isoformat()}")
    print(f"# Tickers: {[t[0] for t in TARGETS]}")
    print(f"{'#'*70}", flush=True)

    results = []
    for ticker, date in TARGETS:
        try:
            r = run_one(ticker, date)
            results.append(r)
        except Exception as e:
            import traceback
            print(f"[✗] {ticker} FAILED: {type(e).__name__}: {e}")
            traceback.print_exc()
            results.append({"ticker": ticker, "date": date, "error": str(e)})
            # Continue with next ticker
            continue

    summary_path = os.path.join(OUTPUT_DIR, "validation_summary.json")
    with open(summary_path, "w", encoding="utf-8") as f:
        json.dump(results, f, ensure_ascii=False, indent=2)
    print(f"\n{'#'*70}")
    print(f"# Validation complete. Summary → {summary_path}")
    print(f"{'#'*70}\n")


if __name__ == "__main__":
    main()
