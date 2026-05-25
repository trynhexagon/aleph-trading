# TradingAgents 本机部署笔记 · 全过程记录

> 部署日期:2026-05-16
> 框架:`https://github.com/TauricResearch/TradingAgents` v0.2.5
> 完整任务:用本机 PPIO API key(Opus 4.6 模型)→ Kimi fallback;完成 1-2 个验证实例,**已成功**

---

## 一、最终成功配置(Kimi/Moonshot fallback)

经 6 次 PPIO 调试均失败后,采用 Kimi(Moonshot)作为 fallback,首次运行即成功。

| 项 | 值 |
|---|---|
| LLM Provider(TradingAgents)| `openrouter`(走 Chat Completions 路径,不走 OpenAI Responses API)|
| Backend Base URL | `https://api.moonshot.cn/v1` |
| Deep Think LLM | `kimi-k2-0905-preview`(128K 上下文)|
| Quick Think LLM | `moonshot-v1-128k`(128K 上下文)|
| Env Var | `OPENROUTER_API_KEY=<kimi_key>` |
| 启动脚本 | `<root>/run_with_kimi.sh` |

---

## 二、关键路径

| 项 | 路径 |
|---|---|
| 项目根目录 | `/Users/tryn.guo/Documents/Onwer-proj/TradingAgents` |
| Python venv | `<root>/.venv/`(Python 3.12.0)|
| 启动脚本(Kimi · ✅ 成功)| `<root>/run_with_kimi.sh` |
| 启动脚本(PPIO · ❌ 卡 sentiment/researcher 阶段)| `<root>/run_with_ppio.sh` |
| 验证脚本 | `<root>/run_validation_ppio.py`(含 sniffer + retry wrapper + dumper 三层 patch)|
| 验证结果 | `<root>/validation_runs/` |
| 持续学习记忆 | `~/.tradingagents/memory/trading_memory.md`(每次跑后追加)|
| 完整 state log(含所有 analyst report + debate)| `~/.tradingagents/logs/<TICKER>/TradingAgentsStrategy_logs/full_states_log_<DATE>.json` |
| 数据 cache | `~/.tradingagents/cache/` |

---

## 三、首次验证运行结果(2026-05-16)

### 3.1 结果摘要(decision)

| Ticker | 决策 | 耗时 | 文件 |
|--------|------|------|------|
| NVDA(2026-05-09)| **Buy** | 209.4s | `validation_runs/NVDA_2026-05-09_decision.json` |
| AAPL(2026-05-09)| **Hold** | 204.9s | `validation_runs/AAPL_2026-05-09_decision.json` |
| 合计 2 ticker | 全成功 | ~7 分钟 | `validation_runs/validation_summary.json` |

### 3.2 NVDA 决策详情(`trading_memory.md` 节选)

- **Rating**:Buy
- **Executive Summary**:三 analyst 共识 — AI/datacenter growth + 80% GPU 份额 + 101% ROE 压过 RSI 超买短期风险;采用 Research Manager 建议的 4% active weight + 20% trailing stop;分 3 批入场(<2% intraday dip / 新高 / 10-day MA 确认)
- **Investment Thesis**:
  - Aggressive Analyst:50-day SMA 上行 + MACD 正 + Forward PEG 0.75 优于任何大盘股
  - Conservative Analyst:警示 RSI 高位 + 高 PE,但承认基本面稳健
  - Neutral Analyst:CUDA lock-in + 80% datacenter share 提供防御性护城河
- **Time Horizon**:3-6 个月

### 3.3 AAPL 决策详情

- **Rating**:Hold
- **Executive Summary**:维持 benchmark 权重 + 30-delta covered call 收 1.2-1.4% 月度权利金;周收盘 >$205 加 25 bps,<$185 同量减仓,200-day SMA(~$180)击穿则全清。Q4 earnings + 中国销量数据是下一个 catalyst
- **Price Target**:200.0
- **Time Horizon**:3-6 个月

### 3.4 完整 debate 路径(state log 关键 sections)

每个 ticker 的 `full_states_log_2026-05-09.json` 含 11 个字段:

```
company_of_interest, trade_date,
market_report, sentiment_report, news_report, fundamentals_report,
investment_debate_state {bull_history, bear_history, history, current_response, judge_decision},
trader_investment_decision,
risk_debate_state {aggressive_history, conservative_history, neutral_history, history, judge_decision},
investment_plan, final_trade_decision
```

NVDA full state log = 51 KB,AAPL ~ 同等规模。

---

## 四、PPIO 6 次失败调试全过程

为什么 PPIO(用户 GOAL 明确指定的 Opus 4.6 路径)失败,而 Kimi 一次通过 — 这部分是核心经验。

### 4.1 PPIO 接入参数(连通性 100% 验证通过)

| 参数 | 值 |
|---|---|
| Base URL | `https://api.ppio.com/anthropic` |
| Model id | `pa/claude-opus-4-6`(其他可用:`pa/claude-opus-4-7` / `pa/claude-sonnet-4-6`;**Haiku 系列均无**)|
| API key | macOS Keychain · service=`ppio_api_key` |
| Provider | `anthropic`(TradingAgents 走 langchain-anthropic)|

冒烟测试(单调用):**100% 通过**,17-21 秒响应。

### 4.2 失败模式

PPIO **在 TradingAgents LangGraph 流水线下确定性失败**,即使是同样的 payload 在隔离测试(直接 `anthropic.Anthropic(...)` 或 `langchain_anthropic.ChatAnthropic`)能 3-6 次连续成功:

- **Sonnet 4.6**:在 sentiment_analyst 的 12-14K system message 阶段断连
- **Opus 4.6**:在 Bull/Bear researcher 的 53-55K user message 阶段断连

### 4.3 6 次重跑 + 4 层 patch 全部失败

| 尝试 | Patch | 结果 |
|------|------|------|
| #1 | 无 patch | sentiment 阶段 fail |
| #2 | timeout=300 + max_retries=5(SDK 内置)| 仍 fail |
| #3 | 手动 retry wrapper(8 次指数退避)| 8 次都断连 |
| #4 | + payload sniffer(打印 model/sys_len/msgs/tools)| 仍 fail,sniff 显示 sys_len=14K/14K |
| #5 | + payload dumper(JSON 落盘)| 仍 fail,14 个 dump 文件 |
| #6 | 改全 Opus 4.6(用户指令)| sniff #5 成功(14K sentiment),sniff #13 在 55K Bear analyst 阶段 fail |

### 4.4 隔离验证:dump payload 直接发 PPIO **全成功**

把 #13 失败 dump(53.9K Bear analyst user message)取出,3 种方式直接发 PPIO:

| 方式 | 结果 |
|------|------|
| `anthropic.Anthropic` non-streaming | ✅ 14-17s × 2 次 |
| `anthropic.Anthropic` streaming | ✅ 14-21s × 2 次 |
| `langchain_anthropic.ChatAnthropic` streaming | ✅ 16s × 2 次 |

**结论**:PPIO 服务端不是因内容拒绝,**问题在 TradingAgents/LangGraph 上下文里 anthropic SDK 的 HTTP 客户端复用 socket / 某种 connection state**,本机无法绕过。可能根因:
- LangGraph 内部多 agent 同时调度时共享 anthropic client connection pool
- PPIO 服务端对某种 keep-alive 模式不兼容
- 多次连续请求触发 PPIO 软限流(silent disconnect 而非显式 429)

### 4.5 失败 dump 文件保留(用于后续 PPIO 侧报问题)

`validation_runs/failing_payload_call*.json` 14 个文件,可发给 PPIO 客服 / 开 issue 用。

---

## 五、Kimi 一次通过的原因(假设)

| 维度 | PPIO | Kimi |
|------|------|------|
| Provider 路径 | anthropic(走 langchain-anthropic + anthropic SDK)| openrouter(走 langchain-openai + openai SDK)|
| HTTP 客户端 | anthropic SDK 内部 httpx | openai SDK 内部 httpx |
| 上下文窗口 | 200K(Claude 标称)| 128K(Moonshot)|
| 验证耗时 | N/A(从未跑完)| 2 ticker 各 ~205 秒(7 分钟) |

可能 Kimi 服务端对 langchain-openai 的 HTTP 模式更友好,或对持续 burst 请求容忍度更高。**实际原因待 PPIO 侧澄清**。

---

## 六、复跑指南

### 6.1 一键启动验证(Kimi 路径,✅ 推荐)
```bash
cd /Users/tryn.guo/Documents/Onwer-proj/TradingAgents
./run_with_kimi.sh
```

### 6.2 PPIO 路径(❌ 当前不稳定,仅供后续 PPIO 修复后重试)
```bash
cd /Users/tryn.guo/Documents/Onwer-proj/TradingAgents
./run_with_ppio.sh
```

### 6.3 跑其他标的
修改 `run_validation_ppio.py` 的 `TARGETS` 列表(脚本名带 ppio,但兼容任意 backend):
```python
TARGETS = [
    ("NVDA", "2026-05-09"),
    ("AAPL", "2026-05-09"),
    # 添加更多:
    # ("TSLA", "2026-05-09"),
    # ("MSFT", "2026-05-09"),
]
```

### 6.4 用官方 CLI(交互模式)
```bash
cd /Users/tryn.guo/Documents/Onwer-proj/TradingAgents
source .venv/bin/activate
# 先 export 环境变量(参考 run_with_kimi.sh)
tradingagents analyze
```

---

## 七、运行细节

### 7.1 单次完整流水线 Agent 序列(实测 NVDA)

```
Market Analyst (with tools) →
  Sentiment Analyst (in-prompt data, no tools) →
    News Analyst (with tools) →
      Fundamentals Analyst (with tools) →
        Bull Researcher → Bear Researcher → Research Manager(deep think)→
          Trader (quick think) →
            Aggressive / Conservative / Neutral 风险辩论 →
              Portfolio Manager(deep think,最终决策)
```

LangGraph 在每个 analyst 之后插入 `Msg Clear` 节点(清空 messages 并塞 "Continue" placeholder),保证 Anthropic 兼容。

### 7.2 速度对比

| 阶段 | Kimi 实测(单 ticker)|
|------|------------------|
| 4 个 Analyst | ~80 秒 |
| Bull / Bear / Research Manager debate | ~50 秒 |
| Trader + 3 风险 analyst + Portfolio Manager | ~75 秒 |
| 总计 | ~205 秒 |

### 7.3 内存 / 持续学习

`~/.tradingagents/memory/trading_memory.md` 每次跑后追加新条目;下一次同 ticker 跑时会读历史决策 + 用 yfinance 算实际收益(alpha vs SPY)作 reflection 回灌到 Portfolio Manager prompt。

---

## 八、关键技术决策(带 Why)

| 决策 | Why |
|------|----|
| Python 3.12 venv(README 推荐 3.13)| pyproject 要求 ≥3.10 即可,本机有 3.12 已就位 |
| `pa/claude-opus-4-6` 不是 `claude-opus-4-6` | PPIO 严格按 `pa/` 前缀路由;原生 ID 返回 404 |
| Sonnet 4.6 作 quick_think(后回滚)| 初期为省成本;用户纠正 → 全 Opus;但 Opus 也 fail → 改用 Kimi |
| 用 `provider=openrouter` 接 Moonshot | openrouter 是 TradingAgents 内置走 Chat Completions 的第三方路径,与 Moonshot OpenAI-compatible API 天然兼容(不走 OpenAI Responses API)|
| `MAX_DEBATE_ROUNDS=1` / `MAX_RISK_ROUNDS=1` | 缩短跑通时间 + 减少 token 用量;后续可调高 |
| 保留 PPIO 6 次失败 dump | 后续可发 PPIO 侧诊断,且作为"PPIO 兼容性问题"证据 |

---

## 九、下一步可探索

| 优先级 | 项 |
|--------|----|
| P1 | 把 Kimi 跑通经验沉淀:同一 ticker 多次跑,观察 reflection 机制是否生效 |
| P1 | 增加更多 ticker:TSLA / MSFT / AMD / PLTR 等 |
| P2 | 接入 A 股数据(yfinance 对 A 股 .SS/.SZ 支持差,需要替换 AKShare/Tushare)|
| P2 | 与 OpenClaw `signal-agent` 集成(每日 cron 调用 TradingAgents 跑监控 ticker)|
| P3 | PPIO 兼容性问题报 issue / 寻找 anthropic SDK + LangGraph 上下文规避方案 |
| P3 | 论文 2412.20138 提到的 51% 准确率提升:复跑历史数据集 backtest |

---

## 十、关联文档

- 项目源 README:`README.md`
- 触发文档(微信公众号文章): `https://mp.weixin.qq.com/s/F4h6YdzOGDgZuyt0koPwPg`
- GitHub:`https://github.com/TauricResearch/TradingAgents`
- 论文:`https://arxiv.org/abs/2412.20138`
- **上游 meta 追踪**:`~/Documents/Onwer-proj/owner-work-flow/docs/20260516_CC_Agent框架推导方法论_探索追踪_v02.md`(中性 meta,不含 P specific)
- 启动脚本:`run_with_kimi.sh`(✅)/ `run_with_ppio.sh`(待 PPIO 修复)
- 验证脚本:`run_validation_ppio.py`(含 4 层 patch:provider kwargs / retry wrapper / sniffer / dumper)
- 配置脚本备份:`PPIO_DEPLOYMENT_NOTES.md.bak.20260516`(v1 简短版)

---

**部署时间总结**:从开始(10:31)到 Kimi 成功(16:58)= 6 小时 27 分钟,其中 PPIO 调试占 ~6 小时,Kimi 接入到完成占 ~25 分钟。
