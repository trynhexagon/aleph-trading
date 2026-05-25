"""Aleph LLM 配置管理 — 持久化到 .env.local（gitignored），运行时从环境 + 本地配置混合读取"""
from __future__ import annotations
import json
import os
from pathlib import Path
from typing import Optional
from pydantic import BaseModel

CONFIG_FILE = Path(__file__).parent / ".env.local.json"


# Provider 预设：每个含 default base_url + model 推荐
PROVIDER_PRESETS = {
    "ppio_openai": {
        "label": "派欧云 (PPIO) · OpenAI 兼容",
        "base_url": "https://api.ppinfra.com/v3/openai",
        "models": [
            "deepseek/deepseek-v3-0324",
            "deepseek/deepseek-r1-0528",
            "qwen/qwen3-235b-a22b-instruct-2507",
            "moonshotai/kimi-k2-instruct",
        ],
        "default_model": "deepseek/deepseek-v3-0324",
        "key_env": "OPENAI_API_KEY",
        "provider_id": "openai",  # TradingAgents 内部 provider 名
        "key_format_hint": "sk_xxx 或 sk-xxx",
    },
    "ppio_anthropic": {
        "label": "派欧云 (PPIO) · Anthropic 兼容",
        "base_url": "https://api.ppio.com/anthropic",
        "models": ["pa/claude-opus-4-7", "pa/claude-opus-4-6", "pa/claude-sonnet-4-6"],
        "default_model": "pa/claude-opus-4-7",
        "key_env": "ANTHROPIC_API_KEY",
        "provider_id": "anthropic",
        "key_format_hint": "sk_xxx",
    },
    "kimi": {
        "label": "Moonshot Kimi · OpenAI 兼容",
        "base_url": "https://api.moonshot.cn/v1",
        "models": ["moonshot-v1-32k", "moonshot-v1-128k", "kimi-k2-0905-preview"],
        "default_model": "moonshot-v1-32k",
        "key_env": "OPENAI_API_KEY",
        "provider_id": "openai",
        "key_format_hint": "sk-xxx",
    },
    "deepseek": {
        "label": "DeepSeek 官方",
        "base_url": "https://api.deepseek.com/v1",
        "models": ["deepseek-chat", "deepseek-reasoner"],
        "default_model": "deepseek-chat",
        "key_env": "OPENAI_API_KEY",
        "provider_id": "openai",
        "key_format_hint": "sk-xxx",
    },
    "openai": {
        "label": "OpenAI 官方",
        "base_url": "https://api.openai.com/v1",
        "models": ["gpt-4o", "gpt-4o-mini", "o1-mini"],
        "default_model": "gpt-4o-mini",
        "key_env": "OPENAI_API_KEY",
        "provider_id": "openai",
        "key_format_hint": "sk-xxx",
    },
    "ollama": {
        "label": "Ollama 本地（无 key）",
        "base_url": "http://localhost:11434/v1",
        "models": ["llama3.1", "qwen2.5", "deepseek-r1"],
        "default_model": "llama3.1",
        "key_env": "OPENAI_API_KEY",
        "provider_id": "openai",
        "key_format_hint": "无需 key，留空或填 ollama",
    },
}


class LLMConfig(BaseModel):
    """运行时 LLM 配置"""
    provider_preset: str = "ppio_openai"  # 用户选的 preset key
    api_key: str = ""
    base_url: str = ""
    deep_think_model: str = ""
    quick_think_model: str = ""

    def is_mock(self) -> bool:
        """无 key 或 mock 模式时返回 True"""
        if os.environ.get("ALEPH_MOCK_MODE") == "1":
            return True
        return not (self.api_key and self.api_key.strip())

    def display_key(self) -> str:
        """脱敏展示 key（用于 UI 反显）"""
        if not self.api_key:
            return ""
        if len(self.api_key) <= 10:
            return "***"
        return f"{self.api_key[:6]}...{self.api_key[-4:]}"

    def to_tradingagents_env(self) -> dict:
        """转成 TradingAgents 环境变量字典（用于 propagate 前 export）"""
        preset = PROVIDER_PRESETS.get(self.provider_preset, PROVIDER_PRESETS["ppio_openai"])
        return {
            preset["key_env"]: self.api_key,
            "OPENAI_API_KEY": self.api_key,  # TradingAgents fallback
            "OPENAI_BASE_URL": self.base_url or preset["base_url"],
            "TRADINGAGENTS_LLM_PROVIDER": preset["provider_id"],
            "TRADINGAGENTS_LLM_BACKEND_URL": self.base_url or preset["base_url"],
            "TRADINGAGENTS_DEEP_THINK_LLM": self.deep_think_model or preset["default_model"],
            "TRADINGAGENTS_QUICK_THINK_LLM": self.quick_think_model or preset["default_model"],
        }


def load_config() -> LLMConfig:
    """从 .env.local.json 加载；缺失则从环境变量初始化"""
    if CONFIG_FILE.exists():
        try:
            data = json.loads(CONFIG_FILE.read_text(encoding="utf-8"))
            return LLMConfig(**data)
        except Exception:
            pass
    # 从环境变量初始化（兼容已有 .env / shell export）
    preset_key = "ppio_openai"
    api_key = os.environ.get("OPENAI_API_KEY", "")
    base_url = os.environ.get("OPENAI_BASE_URL", PROVIDER_PRESETS[preset_key]["base_url"])
    model = os.environ.get("TRADINGAGENTS_DEEP_THINK_LLM", PROVIDER_PRESETS[preset_key]["default_model"])
    return LLMConfig(
        provider_preset=preset_key,
        api_key=api_key,
        base_url=base_url,
        deep_think_model=model,
        quick_think_model=os.environ.get("TRADINGAGENTS_QUICK_THINK_LLM", model),
    )


def save_config(cfg: LLMConfig) -> None:
    """持久化到 .env.local.json（gitignored）"""
    CONFIG_FILE.write_text(
        json.dumps(cfg.model_dump(), indent=2, ensure_ascii=False),
        encoding="utf-8",
    )


def get_active_config() -> LLMConfig:
    """全局单例（每次调用从文件 reload，支持热更新）"""
    return load_config()
