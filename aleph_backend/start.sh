#!/bin/bash
# Aleph backend 一键启动 (mock 模式默认)
set -e
cd "$(dirname "$0")"

MODE="${1:-mock}"

if [ "$MODE" = "mock" ]; then
    echo "🎭 启动 mock 模式 (无 LLM key 需求)"
    export ALEPH_MOCK_MODE=1
elif [ "$MODE" = "real" ]; then
    echo "🚀 启动真接 TradingAgents 模式"
    if [ -z "$OPENAI_API_KEY" ]; then
        echo "⚠️  未检测到 OPENAI_API_KEY，自动降级 mock"
        export ALEPH_MOCK_MODE=1
    fi
else
    echo "用法: ./start.sh [mock|real]"
    exit 1
fi

echo "🌐 监听 http://127.0.0.1:8787"
echo "📖 UI: open '../aleph/Aleph Desktop.html'"
echo "📄 API 文档: http://127.0.0.1:8787/docs"
echo ""

exec .venv/bin/python -m uvicorn app:app --host 0.0.0.0 --port 8787 --reload
