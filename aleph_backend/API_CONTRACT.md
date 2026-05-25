# Aleph Backend · API Contract v01

> **MVP 范围**：覆盖 Aleph UI 10 屏所需 20 endpoint；用 FastAPI + SSE，单进程内存 session store（生产再上 SQLite/Postgres）
> **TradingAgents 集成**：包 `tradingagents.graph.TradingAgentsGraph.graph.stream()` 做 LangGraph chunk → SSE event 转发
> **Reviewer 6 个 + 介入点 #1/#2/#3** MVP 用 mock（与前端约定的固定假数据），介入点 #4 决策审稿是真实的
> **认证**：MVP 跳过；CORS 全开

---

## 0. 通用约定

- 全部 endpoint base path：`/api/v1`
- 所有 JSON body 用 snake_case
- 时间用 ISO 8601 UTC（如 `2026-05-25T17:18:42Z`）
- SSE 格式：`event: <type>\ndata: <json>\n\n`
- 错误码：4xx 客户端 / 5xx 服务端，body `{"error": {"code", "message", "detail"}}`
- 健康端点：`GET /api/v1/health` 返回 `{"status": "ok", "version": "0.1.0"}`

---

## 1. 数据模型（Pydantic）

### Session
```python
class Session(BaseModel):
    session_id: str  # uuid4
    ticker: str
    base_date: str  # YYYY-MM-DD
    analysts: list[str]  # ['market', 'news', 'fundamentals', 'social']
    depth: Literal['quick', 'standard', 'deep']
    llm_provider: str  # 'openai' / 'kimi' / 'ollama'
    status: Literal['created', 'running', 'awaiting_intervention', 'done', 'failed']
    created_at: datetime
    updated_at: datetime
    current_stage: Literal['proposal', 'debate', 'review', 'guardian', 'decision', 'publish'] | None
```

### Proposal
```python
class Proposal(BaseModel):
    proposal_id: str
    session_id: str
    domain_definition: str  # ~200 字 markdown
    first_principle_questions: list[str]  # 5 个
    confirmed: bool = False
    edits: dict | None = None
```

### DebateMessage
```python
class DebateMessage(BaseModel):
    msg_id: str
    session_id: str
    agent_id: str  # 'market_analyst' / 'bull_researcher_r1' / ...
    agent_role: str  # '价格行为' / '宏观看多' / ...
    side: Literal['bull', 'bear', 'neutral']
    timestamp: str  # HH:MM:SS
    body: str  # markdown
    verify: Literal['ok', 'warn', 'fail', 'pending'] = 'pending'
    confidence: float | None  # 0-1
    evidence_count: int = 0
    streaming: bool = False  # 是否还在流
```

### ReviewerReport
```python
class ReviewerReport(BaseModel):
    reviewer_id: str  # 'thesis' / 'data' / 'bear' / 'risk' / 'compliance' / 'meta'
    session_id: str
    status: Literal['pass', 'warn', 'fail']
    severity: float  # 0-1
    runtime_ms: int
    findings: list[str]
    badge: str | None  # 如 'ZERO-TRUST'
    zt_log: list[dict]  # [{time, tag, msg}]
```

### GuardianVerdict
```python
class GuardianVerdict(BaseModel):
    verdict: Literal['PASS', 'BLOCK', 'ADVISORY']
    severity: float
    weighting: list[dict]  # [{reviewer, weight, score, weighted, status}]
    advisory: list[dict]  # [{id, title, source}]
    guardian_reasoning: str
```

### Decision
```python
class Decision(BaseModel):
    decision_id: str
    session_id: str
    action: Literal['BUY', 'HOLD', 'SELL']
    confidence: float
    horizon: Literal['short', 'medium', 'long']
    target_price: float | None
    stop_loss: float | None
    position_pct: float | None
    key_arguments: list[dict]  # [{point, source_agent}]
    risks: list[dict]
    action_items: list[dict]
    user_verdict: Literal['accepted', 'rejected', 'edited'] | None = None
```

### Checkpoint
```python
class Checkpoint(BaseModel):
    cp_id: str
    session_id: str
    timestamp: datetime
    title: str
    tag: str  # 'auto' / 'intervention_1' / 'intervention_2' / ...
    entities: dict  # {debates: n, reviews: n, tokens: n, cost}
    is_active: bool
```

---

## 2. Endpoints

### §2.1 会话管理（3）

#### `POST /api/v1/sessions`
**创建新会话**

Request:
```json
{
  "ticker": "NVDA",
  "base_date": "2026-05-25",
  "analysts": ["market", "news", "fundamentals", "social"],
  "depth": "standard",
  "llm_provider": "openai"
}
```

Response 200:
```json
{
  "session_id": "uuid",
  "status": "created",
  "estimated_time_sec": 180,
  "estimated_cost_usd": 0.25
}
```

#### `GET /api/v1/sessions/{session_id}`
**查询完整状态**

Response 200: 完整 `Session` + 嵌套 `proposal` / `debates[]` / `reviews[]` / `guardian` / `decision`

#### `GET /api/v1/sessions/{session_id}/checkpoints`
**时间旅行节点列表**

Response 200: `list[Checkpoint]`

---

### §2.2 投研立项（介入点 #1）

#### `POST /api/v1/sessions/{session_id}/proposal/generate`
**生成立项卡（SSE）**

Response Content-Type: `text/event-stream`
```
event: generating
data: {"progress": 30, "stage": "analyzing"}

event: generating
data: {"progress": 70, "stage": "drafting"}

event: done
data: {"proposal_id": "...", "domain_definition": "...", "first_principle_questions": ["q1", "q2", ...]}
```

#### `POST /api/v1/sessions/{session_id}/proposal/confirm`
**用户审稿确认**

Request:
```json
{
  "proposal_id": "...",
  "approved": true,
  "edits": {
    "questions": ["q1 修订", "q2 ...", ...]
  }
}
```

Response 200:
```json
{
  "confirmed": true,
  "next_stage": "debate"
}
```

---

### §2.3 12-Agent 辩论（介入点 #2）

#### `POST /api/v1/sessions/{session_id}/debate/start`
**启动辩论流（SSE）**

Request:
```json
{
  "round": 1
}
```

Response SSE:
```
event: agent_msg
data: {"msg_id":"...","agent_id":"market_analyst","agent_role":"价格行为","side":"bull","timestamp":"17:18:42","body":"...","verify":"pending","confidence":0.74,"evidence_count":3,"streaming":false}

event: agent_msg
data: {"agent_id":"news_analyst","side":"bear",...}

... (12 messages)

event: round_done
data: {"round": 1, "summary": "..."}
```

#### `POST /api/v1/sessions/{session_id}/debate/challenge`
**插入挑战（介入点 #2 操作）**

Request:
```json
{
  "challenge_text": "请补充季节性维度",
  "target_agents": ["bull_researcher_r1"],
  "pause_before": true
}
```

Response SSE: 同 `debate/start`，但只包含被挑战 agent 的新 msgs

#### `POST /api/v1/sessions/{session_id}/debate/summary`
**实时共识仪表（中栏）**

Response 200:
```json
{
  "bull_pct": 58,
  "neutral_pct": 6,
  "bear_pct": 36,
  "main_disagreement": "估值合理性",
  "blind_spots": ["监管", "竞争"],
  "guardian_alert": null
}
```

---

### §2.4 零信任评审（2）

#### `POST /api/v1/sessions/{session_id}/reviews/start`
**6 reviewer 并行（SSE）**

Response SSE:
```
event: reviewer_progress
data: {"reviewer_id":"data","status":"running","progress":50}

event: reviewer_done
data: {"reviewer_id":"data","status":"warn","severity":0.55,"runtime_ms":12300,"findings":["..."], "badge":"ZERO-TRUST","zt_log":[{"time":"+02.3s","tag":"fetch","msg":"..."}]}

... (6 reviewers)

event: all_done
data: {"total_severity": 0.42}
```

#### `GET /api/v1/sessions/{session_id}/reviews/summary`
Response: 同 §2.3 summary 形态，含 `total_severity` / `pass_count` / `predicted_verdict`

---

### §2.5 风控判决（介入点 #3）

#### `POST /api/v1/sessions/{session_id}/guardian/evaluate`
Response 200: 完整 `GuardianVerdict`

#### `POST /api/v1/sessions/{session_id}/guardian/override`
**强制 override + 留痕**

Request:
```json
{
  "original_verdict": "BLOCK",
  "override_reason": "已与客户确认 ...",
  "user_confirm": true
}
```

Response 200:
```json
{
  "accepted": true,
  "audit_trail": {"timestamp": "...", "user_id": "..."}
}
```

---

### §2.6 决策合成（介入点 #4）

#### `POST /api/v1/sessions/{session_id}/decision/synthesize`
**SSE 流式生成**

Request: `{"selected_horizon": "medium"}`

Response SSE:
```
event: partial
data: {"stage":"analyzing","content":"..."}

event: done
data: {"decision_id":"...","action":"BUY","confidence":0.78,"target_price":1180,...}
```

#### `POST /api/v1/sessions/{session_id}/decision/submit`
**用户最终拍板**

Request:
```json
{
  "decision_id": "...",
  "verdict": "accepted",
  "edited_markdown": null,
  "reject_reason": null
}
```

Response 200: `{"accepted": true, "next_stage": "publish", "audit_log": {...}}`

---

### §2.7 沉淀 + 发布（2）

#### `POST /api/v1/sessions/{session_id}/publish`
Request: `{"destinations": {"pkm": true, "telegram": false, ...}}`

Response SSE:
```
event: dest_progress
data: {"destination":"pkm","status":"publishing"}

event: dest_done
data: {"destination":"pkm","status":"done","file_url":"~/PKM/aleph/2026-05-25_NVDA.md"}

... (per dest)

event: all_done
data: {"published_count": 1}
```

#### `GET /api/v1/sessions/{session_id}/exports`
Response: `[{"filename": "decision.md", "size": 4200, "format": "md", "url": "..."}, ...]`

---

### §2.8 时间旅行 + 对比（2）

#### `GET /api/v1/sessions/{session_id}/checkpoint/{cp_id}/replay` (SSE)
重放 messages

#### `POST /api/v1/sessions/compare`
Request: `{"session_ids": ["...", "...", "..."]}`
Response: `{"shared": {...}, "diverged": {...}}`

---

### §2.9 全局（2）

#### `GET /api/v1/health`
`{"status":"ok","version":"0.1.0"}`

#### `GET /api/v1/config/risk-rules`
返回当前 risk-rules.yaml 配置

---

## 3. TradingAgents 集成映射

| Aleph API | 对应 TradingAgents 实现 |
|-----------|--------------------|
| `proposal/generate` | MVP: mock (LLM 生成 200 字 + 5 问)；Phase 2: 接 thesis agent |
| `debate/start` (SSE) | wrap `TradingAgentsGraph.graph.stream(init_state, **args)` → 每个 chunk 提取 agent msg → SSE relay |
| `debate/challenge` | MVP: mock；Phase 2: 接 LangGraph interrupt + state inject |
| `reviews/start` | MVP: mock 6 reviewer 固定数据；Phase 2: 真接 reviewer 子 agent |
| `guardian/evaluate` | MVP: 基于 review severity 加权 + risk-rules.yaml 规则 |
| `decision/synthesize` | 用 `final_state.final_trade_decision` + `process_signal()`；流式调 LLM 合成 markdown |
| `publish` | 调 `save_report_to_disk` + 多 destination handler |

---

## 4. SSE relay 关键代码模式

```python
async def debate_stream_generator(session_id: str):
    """把 TradingAgents graph.stream() 转换成 SSE events"""
    session = get_session(session_id)
    graph = build_graph(session)
    init_state = build_init_state(session)
    args = build_args()

    for chunk in graph.graph.stream(init_state, **args):
        # chunk 是 dict 形态的 partial state
        if 'investment_debate_state' in chunk:
            ds = chunk['investment_debate_state']
            if ds.get('bull_history'):
                msg = extract_latest_msg(ds['bull_history'], 'bull')
                yield format_sse('agent_msg', msg)
            if ds.get('bear_history'):
                msg = extract_latest_msg(ds['bear_history'], 'bear')
                yield format_sse('agent_msg', msg)
        if 'market_report' in chunk:
            yield format_sse('agent_msg', wrap_analyst_msg('market', chunk['market_report']))
        # ... 其他 stage
    yield format_sse('round_done', {'round': 1})
```

---

## 5. Phase 2 + 待办

| 项 | MVP | Phase 2 |
|---|-----|---------|
| 6 reviewer | mock | 真实接（每个 reviewer 是独立 LangGraph subgraph）|
| 介入点 #2 真中断 | 跑完再审 | LangGraph `interrupt()` 原语 |
| 决策合成流式 | propagate 完再合成 | 流式 LLM call |
| 多 session 持久化 | 内存 | SQLite |
| Auth | 跳过 | OAuth + JWT |
| Replay | mock | LangGraph SqliteSaver checkpoint 回放 |

---

**版本**：v01
**完成度**：MVP 闭环可跑（介入点 #1/#4 真实，#2/#3 半 mock，6 reviewer mock）
