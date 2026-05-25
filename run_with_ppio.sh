#!/usr/bin/env bash
# 启动 TradingAgents 验证,把 PPIO key 从 Keychain 取出并设置必要的环境变量

set -euo pipefail

cd "$(dirname "$0")"

PPIO_KEY=$(security find-generic-password -a "$USER" -s ppio_api_key -w 2>/dev/null)
if [ -z "$PPIO_KEY" ]; then
    echo "❌ PPIO key not found in Keychain (service=ppio_api_key)" >&2
    exit 1
fi

export ANTHROPIC_API_KEY="$PPIO_KEY"
export TRADINGAGENTS_LLM_PROVIDER=anthropic
export TRADINGAGENTS_DEEP_THINK_LLM=pa/claude-opus-4-6
export TRADINGAGENTS_QUICK_THINK_LLM=pa/claude-opus-4-6
export TRADINGAGENTS_LLM_BACKEND_URL=https://api.ppio.com/anthropic
export TRADINGAGENTS_MAX_DEBATE_ROUNDS=1
export TRADINGAGENTS_MAX_RISK_ROUNDS=1

echo "[env] ANTHROPIC_API_KEY     = ${PPIO_KEY:0:8}...${PPIO_KEY: -4}"
echo "[env] TRADINGAGENTS_LLM_PROVIDER     = $TRADINGAGENTS_LLM_PROVIDER"
echo "[env] TRADINGAGENTS_DEEP_THINK_LLM   = $TRADINGAGENTS_DEEP_THINK_LLM"
echo "[env] TRADINGAGENTS_QUICK_THINK_LLM  = $TRADINGAGENTS_QUICK_THINK_LLM"
echo "[env] TRADINGAGENTS_LLM_BACKEND_URL  = $TRADINGAGENTS_LLM_BACKEND_URL"
echo ""

exec ./.venv/bin/python run_validation_ppio.py "$@"
