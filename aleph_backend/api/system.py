"""§2.9 system endpoints + §2.10 LLM config (v0.1.1)."""
from __future__ import annotations

import os
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from config import (
    LLMConfig,
    PROVIDER_PRESETS,
    get_active_config,
    save_config,
)

router = APIRouter()


@router.get("/health")
def health() -> dict:
    cfg = get_active_config()
    return {
        "status": "ok",
        "version": "0.1.1",
        "llm_configured": not cfg.is_mock(),
        "llm_provider_preset": cfg.provider_preset,
        "mock_mode": cfg.is_mock(),
    }


@router.get("/config/providers")
def list_providers() -> dict:
    """列出全部 provider preset（含 base_url / 推荐 model / key 格式提示）"""
    return {"presets": PROVIDER_PRESETS}


@router.get("/config/llm")
def get_llm_config() -> dict:
    """获取当前 LLM 配置（key 已脱敏）"""
    cfg = get_active_config()
    return {
        "provider_preset": cfg.provider_preset,
        "api_key_masked": cfg.display_key(),
        "api_key_present": bool(cfg.api_key),
        "base_url": cfg.base_url,
        "deep_think_model": cfg.deep_think_model,
        "quick_think_model": cfg.quick_think_model,
        "is_mock": cfg.is_mock(),
        "preset_label": PROVIDER_PRESETS.get(cfg.provider_preset, {}).get("label", "未知"),
    }


class UpdateLLMConfigRequest(BaseModel):
    provider_preset: str
    api_key: str
    base_url: str | None = None  # 可选，留空自动用 preset 默认
    deep_think_model: str | None = None
    quick_think_model: str | None = None


@router.post("/config/llm")
def update_llm_config(req: UpdateLLMConfigRequest) -> dict:
    """更新并持久化 LLM 配置（写到 .env.local.json，gitignored）"""
    if req.provider_preset not in PROVIDER_PRESETS:
        raise HTTPException(400, f"unknown provider_preset: {req.provider_preset}")

    preset = PROVIDER_PRESETS[req.provider_preset]
    cfg = LLMConfig(
        provider_preset=req.provider_preset,
        api_key=req.api_key.strip(),
        base_url=req.base_url or preset["base_url"],
        deep_think_model=req.deep_think_model or preset["default_model"],
        quick_think_model=req.quick_think_model or req.deep_think_model or preset["default_model"],
    )
    save_config(cfg)
    return {
        "saved": True,
        "is_mock": cfg.is_mock(),
        "provider_preset": cfg.provider_preset,
        "preset_label": preset["label"],
        "api_key_masked": cfg.display_key(),
        "base_url": cfg.base_url,
        "deep_think_model": cfg.deep_think_model,
    }


@router.post("/config/llm/test")
def test_llm_config() -> dict:
    """快速 ping 当前配置 — 发一个 1 token 请求验证 key 有效"""
    cfg = get_active_config()
    if cfg.is_mock():
        return {"ok": False, "error": "mock mode / no api key configured"}

    try:
        import httpx
        url = cfg.base_url.rstrip("/") + "/chat/completions"
        headers = {
            "Authorization": f"Bearer {cfg.api_key}",
            "Content-Type": "application/json",
        }
        body = {
            "model": cfg.deep_think_model or PROVIDER_PRESETS[cfg.provider_preset]["default_model"],
            "messages": [{"role": "user", "content": "ping"}],
            "max_tokens": 1,
        }
        r = httpx.post(url, headers=headers, json=body, timeout=15.0)
        if r.status_code == 200:
            return {"ok": True, "status": 200, "preset_label": PROVIDER_PRESETS[cfg.provider_preset]["label"]}
        return {"ok": False, "status": r.status_code, "error": r.text[:500]}
    except Exception as e:
        return {"ok": False, "error": f"{type(e).__name__}: {e}"}


@router.get("/config/risk-rules")
def risk_rules() -> dict:
    """Static risk-rules.yaml stub. Phase 2: read from real config file."""
    return {
        "reviewer_weights": {
            "thesis": 0.20,
            "data": 0.30,
            "bear": 0.15,
            "risk": 0.20,
            "compliance": 0.10,
            "meta": 0.05,
        },
        "thresholds": {
            "pass_max": 0.60,
            "advisory_max": 0.85,
        },
        "position_limits": {
            "single_position_pct": 6.0,
            "sector_concentration_pct": 35.0,
        },
    }
