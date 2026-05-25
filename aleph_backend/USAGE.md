# Aleph · 启动 / 使用 / 调试指南

> **状态**：MVP 闭环可跑（2026-05-25 端到端验证通过 · 10 步完整链路 ✓）
> **架构**：FastAPI backend (port 8787) + Aleph 静态 HTML UI（file://）
> **运行模式**：mock 模式（无 LLM key 需求）/ 真接 TradingAgents 模式（需 LLM key）

---

## ⚡ 5 分钟启动（mock 模式 · 最快验证 UI）

```bash
# 1. 启动后端（mock 模式，无 LLM 依赖，<5 秒启动）
cd /Users/tryn.guo/Documents/Onwer-proj/TradingAgents/aleph_backend
ALEPH_MOCK_MODE=1 .venv/bin/python main.py
# 看到 "Uvicorn running on http://0.0.0.0:8787" 即成功

# 2. 另开终端，验证健康
curl http://127.0.0.1:8787/api/v1/health
# → {"status":"ok","version":"0.1.0"}

# 3. 浏览器打开 UI（file:// 即可）
open "/Users/tryn.guo/Documents/Onwer-proj/TradingAgents/aleph/Aleph Desktop.html"
# 顶部无橙色 banner = backend 已连通
# 输入 NVDA → 看完整 10 步闭环
```

**MVP 默认就是 mock 模式**（不调真 LLM），适合：
- 演示 UI 全流程
- 验收 UX 设计
- 给设计师 / 投资人 demo

---

## 🚀 真接 TradingAgents 模式（需 LLM key）

```bash
# 1. 安装 TradingAgents 主体（editable）
cd /Users/tryn.guo/Documents/Onwer-proj/TradingAgents
.venv/bin/pip install -e .

# 2. 配 LLM key
export OPENAI_API_KEY=sk-...
export OPENAI_BASE_URL=https://api.moonshot.cn/v1  # Kimi 兼容
export LLM_PROVIDER=openai
export LLM_MODEL=moonshot-v1-32k

# 3. 启动（不设 ALEPH_MOCK_MODE）
cd aleph_backend
.venv/bin/python main.py
```

此模式下：
- `proposal/generate` 真调 LLM 生成 200 字定义 + 5 问
- `debate/start` 真跑 TradingAgents 12-Agent 链（约 90 秒）
- `decision/synthesize` 真合成（基于 final_state）
- 6 reviewer 仍是 mock（Phase 2 接入真实 reviewer）

---

## 🧪 验证完整闭环（自动化 e2e）

```bash
cd /Users/tryn.guo/Documents/Onwer-proj/TradingAgents/aleph_backend
ALEPH_MOCK_MODE=1 .venv/bin/python -c "
import json
from fastapi.testclient import TestClient
from app import app
c = TestClient(app)

# 10 步链路
r = c.post('/api/v1/sessions', json={'ticker':'NVDA','base_date':'2026-05-25','analysts':['market','news','fundamentals','social'],'depth':'standard','llm_provider':'openai'})
sid = r.json()['session_id']
print('1 create:', sid)

pid = None
with c.stream('POST', f'/api/v1/sessions/{sid}/proposal/generate') as r:
    buf=[]
    for l in r.iter_lines():
        if l.startswith('data: '): buf.append(l[6:])
        elif l=='':
            if buf:
                try:
                    d=json.loads(''.join(buf))
                    if 'proposal_id' in d: pid=d['proposal_id']
                except: pass
                buf=[]
print('2 proposal:', pid)

print('3 confirm:', c.post(f'/api/v1/sessions/{sid}/proposal/confirm', json={'proposal_id':pid,'approved':True,'edits':None}).status_code)

n=0
with c.stream('POST', f'/api/v1/sessions/{sid}/debate/start', json={'round':1}) as r:
    for l in r.iter_lines():
        if l.startswith('event: agent_msg'): n+=1
print(f'4 debate: {n} msgs')

n=0
with c.stream('POST', f'/api/v1/sessions/{sid}/reviews/start') as r:
    for l in r.iter_lines():
        if l.startswith('event: reviewer_done'): n+=1
print(f'5 reviews: {n} reviewers')

print('6 guardian:', c.post(f'/api/v1/sessions/{sid}/guardian/evaluate', json={'risk_rules_version':'v1.2'}).json().get('verdict'))

did=None
with c.stream('POST', f'/api/v1/sessions/{sid}/decision/synthesize', json={'selected_horizon':'medium'}) as r:
    buf=[]
    for l in r.iter_lines():
        if l.startswith('data: '): buf.append(l[6:])
        elif l=='':
            if buf:
                try:
                    d=json.loads(''.join(buf))
                    if 'decision_id' in d:
                        did=d['decision_id']
                        print(f'7 decision: {d[\"action\"]}')
                except: pass
                buf=[]

print('8 submit:', c.post(f'/api/v1/sessions/{sid}/decision/submit', json={'decision_id':did,'verdict':'accepted'}).json()['next_stage'])

with c.stream('POST', f'/api/v1/sessions/{sid}/publish', json={'destinations':{'pkm':True,'telegram':False,'wechat':False,'notion':False,'obsidian':False,'zk':False}}) as r:
    for l in r.iter_lines():
        if l.startswith('event: all_done'): print('9-10 publish: ALL DONE ✓')
"
```

预期输出 11 行，结尾 `ALL DONE ✓`。

---

## 📋 API 速查（5 个 curl smoke）

```bash
BASE=http://127.0.0.1:8787/api/v1

# 1 健康
curl $BASE/health

# 2 创建 session
curl -X POST $BASE/sessions -H "Content-Type: application/json" \
  -d '{"ticker":"NVDA","base_date":"2026-05-25","analysts":["market","news","fundamentals","social"],"depth":"standard","llm_provider":"openai"}'

# 3 查 session
curl $BASE/sessions/<SESSION_ID>

# 4 SSE 流式 proposal 生成
curl -N -X POST $BASE/sessions/<SESSION_ID>/proposal/generate

# 5 SSE 流式 debate
curl -N -X POST $BASE/sessions/<SESSION_ID>/debate/start \
  -H "Content-Type: application/json" -d '{"round":1}'
```

完整 20 endpoint 见 `API_CONTRACT.md`。

---

## 🐛 常见问题

### Q1. 浏览器顶部出现橙色 "后端未连接" banner？
- 检查后端是否在 8787 端口跑：`lsof -i :8787`
- 检查 CORS 是否生效：`curl -X OPTIONS http://127.0.0.1:8787/api/v1/sessions -H "Origin: null" -i`
- 看 backend 日志：`tail -50 /tmp/aleph_backend.log`

### Q2. 真接 TradingAgents 模式启动报 `import tradingagents` 失败？
```bash
cd /Users/tryn.guo/Documents/Onwer-proj/TradingAgents
.venv/bin/pip install -e .  # editable install 核心一步
```

### Q3. SSE 在 Safari 不工作？
- 浏览器原生 EventSource 只支持 GET，Aleph UI 自实现 SSE client（fetch + ReadableStream）兼容 POST + SSE
- 如果还是不行，看浏览器 console，应有具体错误

### Q4. SessionStore 重启就丢？
- MVP 是内存 store（`services/session_store.py`）
- 持久化留 Phase 2（接 SQLite）

### Q5. 想清空所有 session？
- 后端重启即可（内存 store）

---

## 🔌 LLM provider 配置参考

| Provider | env vars |
|----------|---------|
| OpenAI | `OPENAI_API_KEY=sk-...` |
| Kimi / Moonshot | `OPENAI_API_KEY=sk-...` + `OPENAI_BASE_URL=https://api.moonshot.cn/v1` + `LLM_MODEL=moonshot-v1-32k` |
| DeepSeek | 同上但 base_url 改 `https://api.deepseek.com/v1` |
| Ollama（本地）| `OPENAI_BASE_URL=http://localhost:11434/v1` + `LLM_MODEL=llama3.1` |
| Mock（不要 key）| `ALEPH_MOCK_MODE=1` |

---

## 📦 项目结构

```
aleph_backend/
├── USAGE.md (本文件)
├── README.md (开发文档)
├── API_CONTRACT.md (20 endpoint 完整 schema)
├── requirements.txt
├── main.py (uvicorn 入口)
├── app.py (FastAPI 实例)
├── api/ (10 router)
│   ├── sessions.py / proposal.py / debate.py / reviews.py
│   ├── guardian.py / decision.py / publish.py / history.py
│   └── system.py
├── models/ (Pydantic)
│   ├── session.py / proposal.py / debate.py / review.py / decision.py
├── services/ (业务层)
│   ├── session_store.py (内存)
│   ├── ta_adapter.py (★ TradingAgents wrap → SSE)
│   ├── proposal_service.py / decision_service.py / publish_service.py
│   ├── reviewer_mock.py / guardian_service.py / mock_data.py
└── tests/test_smoke.py
```

---

## 🚧 已知限制（MVP）

- **6 reviewer 全 mock**（Phase 2 接真实 reviewer 子 agent）
- **介入点 #2 #3 半 mock**（不真中断 graph，留 Phase 2 接 LangGraph `interrupt()`）
- **session 内存存**（重启丢，留 Phase 2 SQLite）
- **6 destination 仅 PKM 真实**（其他 5 个 graceful "not implemented in MVP"）
- **无认证**（生产前必加 OAuth/JWT）

---

## 📊 端到端验证记录（2026-05-25）

| 步 | endpoint | 结果 |
|----|----------|------|
| 1 | POST /sessions | ✓ 创建 uuid |
| 2 | POST /proposal/generate (SSE) | ✓ 3 events: generating × 2 + done |
| 3 | POST /proposal/confirm | ✓ next_stage: debate |
| 4 | POST /debate/start (SSE) | ✓ **12 agent_msg** 流式 |
| 5 | POST /reviews/start (SSE) | ✓ **6 reviewer_done** |
| 6 | POST /guardian/evaluate | ✓ verdict: PASS |
| 7 | POST /decision/synthesize (SSE) | ✓ action: BUY |
| 8 | POST /decision/submit | ✓ accepted |
| 9-10 | POST /publish (SSE) | ✓ dest_done + ALL DONE |

**全套 10 步完整闭环 PASS ✓**

CORS preflight 200 + Access-Control-Allow-Origin: * 也已验证。

---

**版本**：v01 (2026-05-25)
**下次更新**：用户实际浏览器跑通后补一些 troubleshooting 条目
