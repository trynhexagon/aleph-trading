"""Mock fixtures — shapes mirror Aleph UI JSX exactly so the frontend can plug
in with zero translation. Used as fallback when LLM key missing OR when an
endpoint is in MVP-mock mode (reviewers / debate fallback).
"""
from __future__ import annotations


def mock_proposal(ticker: str, base_date: str) -> dict:
    return {
        "domain_definition": (
            f"## {ticker} @ {base_date} · 投研立项\n\n"
            f"**问题领域**：判断 {ticker} 在未来 1-3 个月窗口的多空格局，"
            f"重点厘清算力 capex 持续性、估值合理性、地缘约束（出口管制）三条主线。"
            f"分析对象同时覆盖基本面、技术面、情绪面与宏观新闻面，得出可执行的仓位建议。\n\n"
            f"**核心张力**：成长股估值溢价是否已透支远期增长？多头叙事的可证伪点在哪？"
        ),
        "first_principle_questions": [
            "AI 算力 capex 的天花板在哪里？已使用了多少？",
            "现有护城河（CUDA / 软件生态）在 inference 场景仍然成立吗？",
            "hyperscaler 自研芯片对市场份额的实际侵蚀速率是多少？",
            "出口管制对中国区营收的最差情形 vs 已定价情形差几个百分点？",
            "当前估值是否已经反映了未来 4 个季度的连续超预期？",
        ],
    }


def mock_debate_messages(session_id: str) -> list[dict]:
    """12 message fixture — bull/bear/neutral mix, mirrors screens-debate.jsx."""
    bulls = [
        ("market_analyst", "Analyst · 价格行为", "17:18:42",
         "NVDA 自 4 月低点反弹 +18.4%，放量突破 50EMA 并站稳 6 个交易日。20D ATR 收敛至 4 月波动率分位 31%，典型 K-line breakout 形态。",
         "ok", 0.74, 3),
        ("fundamentals_analyst", "Analyst · 财务/估值", "17:18:51",
         "FY25Q1 营收 $26.04B · YoY +262% · data center 占比 87%。毛利率 78.4% GAAP 创历史新高。前向 P/E 31.2x vs 5 年均值 52x。",
         "pending", 0.82, 5),
        ("bull_researcher", "Researcher · 多头", "17:19:08",
         "三大主线：(1) Blackwell 出货爬坡领先预期；(2) CUDA/NIM 订阅占比攀升；(3) AMD MI300X 仅占 NVDA 1/40。",
         "ok", 0.79, 8),
        ("bull_researcher", "Researcher · 多头 round 2", "17:19:42",
         "回应空头 H20 管制质疑：中国区收入占比已从 25% → 17%，本土客户加单 H100 + DGX Cloud，ASP 反而 +12%。",
         "ok", 0.71, 4),
        ("trader", "Trader · 执行建议", "17:20:14",
         "分 3 批买入 · 基准价 $904.20 · 区间 $880-$925。止损 $832（-8%）。目标 $1,180（+30.5%）。仓位上限 6%。",
         "pending", 0.68, 2),
        ("aggressive_risk", "Risk · 激进派", "17:20:38",
         "Sharpe (TTM) 2.41 · 组合相关性 0.62。即使 -15% drawdown，组合 VaR(95%) 仅扩大 1.4pp。风险可承受。",
         "ok", 0.66, 3),
    ]
    bears = [
        ("news_analyst", "Analyst · 新闻/事件", "17:18:45",
         "过去 14 天 5 条预警：(1) CFO 5/14 减持 8.2 万股 $73M；(2) Anthropic 多元化采购 TPUv5；(3) H20 升级管制草案泄露；(4) Coreweave 推迟 IPO；(5) AMD 收购 ZT Systems。",
         "ok", 0.72, 5),
        ("fundamentals_analyst", "Analyst · 反方视角", "17:18:58",
         "毛利 78% 在历史区间处于顶端，历史均值 64%。H100 折旧加速到 4 年。DSO 从 28 天 → 41 天，客户付款节奏放缓。",
         "warn", 0.69, 6),
        ("bear_researcher", "Researcher · 空头", "17:19:15",
         "多头叙事三处致命假设：ROCm 6 兼容率 92.4%；hyperscaler 自研 ASIC 占 capex ~35%；CUDA 锁定在 inference 已被 OpenXLA+vLLM 实质突破。",
         "pending", 0.77, 7),
        ("bear_researcher", "Researcher · 空头 round 2", "17:19:48",
         "反击中国区已定价：若 B200 管制落地将下探至 8-10%，差额 ~$4.2B 营收/年无法从北美完全替补。",
         "warn", 0.74, 4),
        ("social_analyst", "Analyst · 情绪", "17:20:09",
         "Reddit r/wallstreetbets NVDA 提及占比 22% · 历史峰值。Put/Call 5D 均值 0.58 · 极度多头。反向指标：散户 +2σ 后 3 月回报中位 -7.8%。",
         "ok", 0.61, 2),
        ("conservative_risk", "Risk · 保守派 LIVE", "17:20:51",
         "6% 仓位叠加现有半导体 31% 后达 37%，突破 sector_concentration 35% 上限。必须减持其他半导体或本仓位下调至 4%。",
         "pending", 0.63, 3),
    ]
    out: list[dict] = []
    import uuid
    for name, role, ts, body, verify, conf, ev in bulls:
        out.append({
            "msg_id": str(uuid.uuid4()), "session_id": session_id,
            "agent_id": name, "agent_role": role, "side": "bull",
            "timestamp": ts, "body": body, "verify": verify,
            "confidence": conf, "evidence_count": ev, "streaming": False,
        })
    for name, role, ts, body, verify, conf, ev in bears:
        out.append({
            "msg_id": str(uuid.uuid4()), "session_id": session_id,
            "agent_id": name, "agent_role": role, "side": "bear",
            "timestamp": ts, "body": body, "verify": verify,
            "confidence": conf, "evidence_count": ev, "streaming": False,
        })
    return out


def mock_reviewers(session_id: str) -> list[dict]:
    """6 reviewer fixture — mirrors screens-flow.jsx reviewers array."""
    return [
        {"reviewer_id": "thesis", "session_id": session_id, "status": "pass",
         "severity": 0.30, "runtime_ms": 12100,
         "findings": [
             "逻辑链完整性 4/5：三条主线均有 ≥3 条证据，但 CUDA 护城河推论缺中间假设 'ROCm 6 主流框架兼容率'。",
             "未发现明显的 circular reasoning 或自圆其说模式。",
         ], "badge": None, "zt_log": []},
        {"reviewer_id": "data", "session_id": session_id, "status": "warn",
         "severity": 0.55, "runtime_ms": 28400,
         "findings": [
             "独立重拉 FY25Q1 财报：营收 $26.04B vs 10-Q EDGAR $26.044B · 一致。",
             "3 处差异：data_center 占比 / 毛利率口径 / TTM FCF 引用日期，建议复核。",
         ], "badge": "ZERO-TRUST", "zt_log": _mock_zt_log()},
        {"reviewer_id": "bear", "session_id": session_id, "status": "pass",
         "severity": 0.25, "runtime_ms": 18900,
         "findings": [
             "独立运行 bear 视角（与辩论 bear_researcher 完全隔离）。",
             "覆盖了原辩论缺失的 '游戏业务 vs 数据中心结构性背离' 维度。",
         ], "badge": "INDEPENDENT", "zt_log": []},
        {"reviewer_id": "risk", "session_id": session_id, "status": "warn",
         "severity": 0.62, "runtime_ms": 9400,
         "findings": [
             "仓位上限触发：若按建议 8% 仓位，sector_concentration 35% 上限将被突破（半导体已 31%）。",
             "建议：single_position_pct ≤ 6% 或减持其他半导体。",
         ], "badge": None, "zt_log": []},
        {"reviewer_id": "compliance", "session_id": session_id, "status": "pass",
         "severity": 0.10, "runtime_ms": 4100,
         "findings": [
             "合规扫描通过：未检出 '投资建议 / 保证收益 / 内幕信息' 等关键词。",
             "免责声明已嵌入决策卡 footer。",
         ], "badge": None, "zt_log": []},
        {"reviewer_id": "meta", "session_id": session_id, "status": "pass",
         "severity": 0.45, "runtime_ms": 6200,
         "findings": [
             "植入 3 个 benchmark bug · 3/3 被前置 reviewer 正确识别。",
             "评审本身可信度 0.94 · 高于阈值 0.85。",
         ], "badge": None, "zt_log": []},
    ]


def _mock_zt_log() -> list[dict]:
    return [
        {"time": "+00.0s", "tag": "fetch", "msg": "data-reviewer 重新调用 SEC EDGAR · NVDA 10-Q FY25Q1"},
        {"time": "+02.3s", "tag": "fetch", "msg": "data-reviewer 拉取 yfinance OHLCV · 14d 滚动均价"},
        {"time": "+04.8s", "tag": "ok", "msg": "revenue $26.044B 与分析师 $26.04B 一致"},
        {"time": "+07.1s", "tag": "diff", "msg": "data_center 占比口径差异：87% vs EDGAR 原文 86.8%"},
        {"time": "+09.4s", "tag": "diff", "msg": "FCF 引用日期错位"},
        {"time": "+11.0s", "tag": "diff", "msg": "毛利率口径混用 GAAP vs Non-GAAP"},
        {"time": "+13.6s", "tag": "fetch", "msg": "risk-reviewer 加载 risk-rules.yaml"},
        {"time": "+14.2s", "tag": "diff", "msg": "半导体仓位 31% · 上限 35% · headroom 4pp"},
        {"time": "+17.8s", "tag": "ok", "msg": "meta-reviewer 植入 bug 3/3 检出"},
    ]


def mock_guardian(reviewers: list[dict]) -> dict:
    """Compute weighted severity per risk-rules.yaml (simplified)."""
    weights = {"thesis": 0.20, "data": 0.30, "bear": 0.15,
               "risk": 0.20, "compliance": 0.10, "meta": 0.05}
    weighting = []
    total = 0.0
    for r in reviewers:
        w = weights.get(r["reviewer_id"], 0.0)
        contrib = round(w * r["severity"], 3)
        total += contrib
        weighting.append({
            "reviewer": f'{r["reviewer_id"]}-reviewer',
            "weight": w,
            "score": r["severity"],
            "weighted": contrib,
            "status": r["status"].upper(),
        })
    total = round(total, 3)
    if total < 0.60:
        verdict = "PASS"
    elif total < 0.85:
        verdict = "ADVISORY"
    else:
        verdict = "BLOCK"
    advisory = [
        {"id": "A1", "title": "data-reviewer 3 处口径差异，建议在决策卡注明",
         "source": "data-reviewer"},
        {"id": "A2", "title": "risk-reviewer sector_concentration 接近上限",
         "source": "risk-reviewer"},
    ] if any(r["status"] == "warn" for r in reviewers) else []
    reasoning = (
        "data-reviewer.severity = 0.55 > floor(medium=0.50) → 但均为口径错位，非实质数据错。\n"
        "risk-reviewer.severity = 0.62 ≈ ceil(medium=0.60) → 降为 advisory。\n"
        f"compliance 通过 · 无投资建议词汇。\nverdict = {verdict} · with-advisory({len(advisory)})"
    )
    return {
        "verdict": verdict,
        "severity": total,
        "weighting": weighting,
        "advisory": advisory,
        "guardian_reasoning": reasoning,
    }


def mock_decision(session_id: str, ticker: str, horizon: str = "medium") -> dict:
    import uuid
    return {
        "decision_id": str(uuid.uuid4()),
        "session_id": session_id,
        "action": "BUY",
        "confidence": 0.78,
        "horizon": horizon,
        "target_price": 1180.0,
        "stop_loss": 832.0,
        "position_pct": 6.0,
        "key_arguments": [
            {"point": "Blackwell 出货爬坡领先预期 6-8 周", "source_agent": "bull_researcher"},
            {"point": "FY25Q1 营收 $26.04B YoY +262%", "source_agent": "fundamentals_analyst"},
            {"point": "前向 P/E 31.2x 低于 5 年均值 52x", "source_agent": "fundamentals_analyst"},
        ],
        "risks": [
            {"id": "R1", "title": "出口管制升级导致中国区进一步下探", "source": "bear_researcher"},
            {"id": "R2", "title": "sector_concentration 接近 35% 上限", "source": "risk-reviewer"},
            {"id": "R3", "title": "散户情绪 +2σ 反向指标", "source": "social_analyst"},
        ],
        "action_items": [
            {"id": "T1", "title": "分 3 批建仓 · 基准 $904.20"},
            {"id": "T2", "title": "止损 $832 · 目标 $1180"},
            {"id": "T3", "title": "若 sector 仓位再加，须减持 AMD/AVGO"},
        ],
        "markdown": (
            f"# {ticker} · BUY · medium\n\n"
            f"**confidence**: 0.78  |  **target**: $1,180  |  **stop**: $832  |  **position**: 6%\n\n"
            f"## 关键论据\n- Blackwell 爬坡领先\n- FY25Q1 营收 +262%\n- 估值低于历史均值\n\n"
            f"## 风险\n- 出口管制\n- sector 集中度\n- 散户情绪反向\n\n"
            f"## 行动项\n- 分 3 批建仓\n- 止损/目标位\n- 仓位管理\n"
        ),
    }
