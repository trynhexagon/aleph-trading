// atoms.jsx - shared atoms and icons for Aleph desktop
const { useState, useEffect, useRef, useMemo, Fragment } = React;

// ====== ICON (lucide-inspired, inline svg) ======
function Icon({ name, size = 14, stroke = 1.6, className = '', style = {} }) {
  const s = size;
  const props = {
    width: s, height: s,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: stroke,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    className,
    style,
  };
  const paths = {
    home: <><path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/></>,
    'plus': <><path d="M12 5v14"/><path d="M5 12h14"/></>,
    bell: <><path d="M6 8a6 6 0 0112 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10 21a2 2 0 004 0"/></>,
    chart: <><path d="M3 3v18h18"/><path d="M7 14l4-4 4 3 5-6"/></>,
    search: <><circle cx="11" cy="11" r="7"/><path d="M21 21l-4-4"/></>,
    settings: <><circle cx="12" cy="12" r="3"/><path d="M19 12a7 7 0 00-.1-1.2l2-1.6-2-3.4-2.4.9a7 7 0 00-2-1.2L14 3h-4l-.5 2.5a7 7 0 00-2 1.2l-2.4-.9-2 3.4 2 1.6A7 7 0 005 12c0 .4 0 .8.1 1.2l-2 1.6 2 3.4 2.4-.9a7 7 0 002 1.2L10 21h4l.5-2.5a7 7 0 002-1.2l2.4.9 2-3.4-2-1.6c.1-.4.1-.8.1-1.2z"/></>,
    history: <><path d="M3 12a9 9 0 109-9"/><path d="M3 3v6h6"/><path d="M12 7v5l3 2"/></>,
    book: <><path d="M4 4v16a2 2 0 002 2h14V4H6a2 2 0 00-2 2"/><path d="M8 4v18"/></>,
    folder: <><path d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V7z"/></>,
    flag: <><path d="M4 22V4"/><path d="M4 4h11l-2 4 2 4H4"/></>,
    pause: <><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></>,
    play: <><path d="M6 4l14 8-14 8V4z"/></>,
    rewind: <><path d="M11 6l-8 6 8 6V6z"/><path d="M21 6l-8 6 8 6V6z"/></>,
    fork: <><circle cx="6" cy="6" r="2"/><circle cx="6" cy="18" r="2"/><circle cx="18" cy="8" r="2"/><path d="M6 8v8"/><path d="M6 12a6 6 0 006 -6h6"/></>,
    check: <><path d="M5 13l4 4L19 7"/></>,
    x: <><path d="M6 6l12 12"/><path d="M18 6L6 18"/></>,
    chevDown: <><path d="M6 9l6 6 6-6"/></>,
    chevRight: <><path d="M9 6l6 6-6 6"/></>,
    chevLeft: <><path d="M15 6l-6 6 6 6"/></>,
    sparkles: <><path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.5 5.5l2.8 2.8M15.7 15.7l2.8 2.8M5.5 18.5l2.8-2.8M15.7 8.3l2.8-2.8"/></>,
    layers: <><path d="M12 3l9 5-9 5-9-5 9-5z"/><path d="M3 13l9 5 9-5"/><path d="M3 18l9 5 9-5"/></>,
    cube: <><path d="M12 3l9 5v8l-9 5-9-5V8l9-5z"/><path d="M3 8l9 5 9-5"/><path d="M12 13v10"/></>,
    shield: <><path d="M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6l8-3z"/></>,
    zap: <><path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z"/></>,
    edit: <><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 113 3L7 19l-4 1 1-4 12.5-12.5z"/></>,
    sliders: <><path d="M4 21V14"/><path d="M4 10V3"/><path d="M12 21V12"/><path d="M12 8V3"/><path d="M20 21v-5"/><path d="M20 12V3"/><circle cx="4" cy="12" r="2"/><circle cx="12" cy="10" r="2"/><circle cx="20" cy="14" r="2"/></>,
    send: <><path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4 20-7z"/></>,
    download: <><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><path d="M7 10l5 5 5-5"/><path d="M12 15V3"/></>,
    branch: <><path d="M6 3v18"/><path d="M18 9a9 9 0 01-12 6"/><circle cx="6" cy="3" r="2"/><circle cx="6" cy="21" r="2"/><circle cx="18" cy="9" r="2"/></>,
    eye: <><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></>,
    db: <><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v6c0 1.7 4 3 9 3s9-1.3 9-3V5"/><path d="M3 11v6c0 1.7 4 3 9 3s9-1.3 9-3v-6"/></>,
    globe: <><circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3a13 13 0 010 18 13 13 0 010-18z"/></>,
    file: <><path d="M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8l-5-5z"/><path d="M14 3v5h5"/></>,
    clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
    wand: <><path d="M3 21l8-8"/><path d="M14 4l1 3 3 1-3 1-1 3-1-3-3-1 3-1z"/><path d="M19 14l.7 2 2 .8-2 .8-.7 2-.8-2-2-.8 2-.8z"/></>,
    refresh: <><path d="M3 12a9 9 0 0115-7l3 3"/><path d="M21 4v5h-5"/><path d="M21 12a9 9 0 01-15 7l-3-3"/><path d="M3 20v-5h5"/></>,
    network: <><circle cx="12" cy="5" r="2"/><circle cx="5" cy="19" r="2"/><circle cx="19" cy="19" r="2"/><path d="M12 7v3M7 17l4-5M17 17l-4-5"/></>,
    target: <><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/></>,
    'arrow-right': <><path d="M5 12h14"/><path d="M13 5l7 7-7 7"/></>,
  };
  return <svg {...props}>{paths[name] || null}</svg>;
}

// ====== BUTTON ======
function Btn({ kind = 'ghost', size, kbd, icon, children, onClick, className = '', style = {} }) {
  const cls = ['btn'];
  if (kind === 'ghost') cls.push('btn-ghost');
  if (kind === 'primary') cls.push('btn-primary');
  if (kind === 'success') cls.push('btn-success');
  if (kind === 'danger-ghost') cls.push('btn-danger-ghost');
  if (kind === 'plain') cls.push();
  if (size === 'sm') cls.push('btn-sm');
  if (size === 'lg') cls.push('btn-lg');
  return (
    <button className={cls.join(' ') + ' ' + className} onClick={onClick} style={style}>
      {icon && <Icon name={icon} size={size === 'lg' ? 15 : 13} />}
      {children}
      {kbd && <span className="kbd">{kbd}</span>}
    </button>
  );
}

// ====== CHIP ======
function Chip({ tone = 'mute', children, icon, dot }) {
  const cls = 'chip ' + (tone ? 'chip-' + tone : '');
  return (
    <span className={cls}>
      {dot && <span className="dot" />}
      {icon && <Icon name={icon} size={10} />}
      {children}
    </span>
  );
}

// ====== VERIFY ======
function Verify({ state }) {
  if (state === 'ok')  return <span className="verify verify-ok">✓ 已独立验证</span>;
  if (state === 'warn') return <span className="verify verify-warn">⚠ 待复核</span>;
  if (state === 'pending') return <span className="verify verify-pending">◐ 评审中</span>;
  if (state === 'fail') return <span className="verify verify-fail">✗ 未通过</span>;
  return null;
}

// ====== SPARKLINE ======
function Sparkline({ data, width = 90, height = 24, tone = 'accent' }) {
  if (!data || data.length === 0) return null;
  const min = Math.min(...data), max = Math.max(...data);
  const range = max - min || 1;
  const step = width / (data.length - 1);
  const points = data.map((v, i) => `${(i * step).toFixed(1)},${(height - ((v - min) / range) * height).toFixed(1)}`).join(' ');
  const cls = 'spark-line ' + (tone === 'up' ? 'spark-up' : tone === 'down' ? 'spark-down' : '');
  return (
    <svg width={width} height={height} className="kpi-spark">
      <polyline points={points} className={cls} />
    </svg>
  );
}

// ====== KBD ======
function Kbd({ children }) {
  return <span className="kbd" style={{
    fontFamily: 'var(--font-mono)', fontSize: 10,
    border: '1px solid var(--border-soft)',
    background: 'rgba(0,0,0,0.2)',
    color: 'var(--text-muted)',
    padding: '1px 5px', borderRadius: 3,
  }}>{children}</span>;
}

// ====== Disclaimer banner ======
function Disclaimer() {
  return (
    <div className="disclaimer">
      <Icon name="shield" size={11} />
      <span className="disclaimer-text">
        <b>研究工具声明</b> · Aleph 提供 AI 增强研究输出，不构成投资建议。任何决策由用户独立承担，标的有风险，入市需谨慎。
      </span>
    </div>
  );
}

// ====== Status bar ======
function StatusBar({ tweaks }) {
  return (
    <div className="statusbar">
      <span className="it"><b>aleph</b> v0.1.4-beta</span>
      <span className="it">macOS 14.5 · Apple Silicon</span>
      <span className="it ok"><span className="dot" style={{width:6, height:6, borderRadius:'50%', background:'currentColor', display:'inline-block'}}/> SaaS 已同步 · 2 秒前</span>
      <div className="right">
        <span className="it">tokens · in <b>14,392</b> · out <b>5,217</b></span>
        <span className="it">cost <b>$0.082</b></span>
        <span className="it">GPT-4o · Sonnet 4.5 · Ollama</span>
        <span className="it ac">⌘K 全局搜索</span>
      </div>
    </div>
  );
}

// ====== Steps progress (S3-S8 top) ======
function Steps({ current }) {
  const steps = ['立项', '信息', '辩论', '评审', '风控', '决策', '沉淀'];
  return (
    <div className="steps">
      {steps.map((label, i) => {
        const state = i < current ? 'done' : i === current ? 'active' : 'upcoming';
        return (
          <div key={i} className={'step ' + state}>
            <div className="num">{i < current ? '✓' : i + 1}</div>
            <span>{label}</span>
          </div>
        );
      })}
    </div>
  );
}

// ====== TitleBar ======
function TitleBar({ title }) {
  return (
    <div className="titlebar">
      <div className="traffic"><span className="r"/><span className="y"/><span className="g"/></div>
      <div className="titlebar-center">{title || 'Aleph — Deep Research Workspace'}</div>
      <div className="titlebar-right">
        <span><span className="dot">●</span> live</span>
        <span>NY 09:42 · HK 21:42</span>
      </div>
    </div>
  );
}

// ============================================================
// ====== API CLIENT (real backend at http://localhost:8787) ====
// ============================================================
const API_BASE = 'http://localhost:8787/api/v1';

/**
 * Generic SSE consumer using fetch+ReadableStream so we can POST.
 * @param {string} path        relative path, e.g. '/sessions/xxx/debate/start'
 * @param {object} opts
 *  - method: 'POST' | 'GET'
 *  - body:   JSON-serializable
 *  - onEvent(eventName, data): per parsed event
 *  - onError(err)
 *  - onDone()
 *  - signal: AbortSignal
 * @returns AbortController
 */
function startSseConnection(path, opts = {}) {
  const ctrl = new AbortController();
  const method = opts.method || 'POST';
  const url = path.startsWith('http') ? path : `${API_BASE}${path}`;
  const headers = { 'Accept': 'text/event-stream' };
  if (opts.body !== undefined) headers['Content-Type'] = 'application/json';

  const run = async (retry = false) => {
    try {
      const resp = await fetch(url, {
        method,
        headers,
        body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
        signal: ctrl.signal,
      });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}: ${await resp.text()}`);
      if (!resp.body) throw new Error('No response body for SSE');

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buf = '';
      // SSE parse: blocks separated by \n\n
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        let idx;
        while ((idx = buf.indexOf('\n\n')) !== -1) {
          const block = buf.slice(0, idx);
          buf = buf.slice(idx + 2);
          if (!block.trim()) continue;
          let eventName = 'message';
          const dataLines = [];
          for (const line of block.split('\n')) {
            if (line.startsWith('event:')) eventName = line.slice(6).trim();
            else if (line.startsWith('data:')) dataLines.push(line.slice(5).trim());
          }
          const dataRaw = dataLines.join('\n');
          let data;
          try { data = JSON.parse(dataRaw); } catch { data = dataRaw; }
          if (opts.onEvent) opts.onEvent(eventName, data);
        }
      }
      if (opts.onDone) opts.onDone();
    } catch (err) {
      if (ctrl.signal.aborted) return;
      // single retry
      if (!retry) {
        console.warn('[SSE] retrying once:', err.message);
        setTimeout(() => run(true), 500);
        return;
      }
      if (opts.onError) opts.onError(err);
    }
  };
  run();
  return ctrl;
}

const API = {
  BASE: API_BASE,

  async _json(path, opts = {}) {
    const r = await fetch(`${API_BASE}${path}`, {
      method: opts.method || 'GET',
      headers: opts.body ? { 'Content-Type': 'application/json' } : {},
      body: opts.body ? JSON.stringify(opts.body) : undefined,
    });
    if (!r.ok) {
      const text = await r.text();
      throw new Error(`${r.status} ${text}`);
    }
    return r.json();
  },

  health()                      { return API._json('/health'); },
  createSession(payload)        { return API._json('/sessions', { method: 'POST', body: payload }); },
  getSession(id)                { return API._json(`/sessions/${id}`); },
  listSessions()                { return API._json('/sessions'); },
  getCheckpoints(id)            { return API._json(`/sessions/${id}/checkpoints`); },
  proposalGenerate(id, onEvent, onDone, onError) {
    return startSseConnection(`/sessions/${id}/proposal/generate`, { method: 'POST', body: {}, onEvent, onDone, onError });
  },
  proposalConfirm(id, payload)  { return API._json(`/sessions/${id}/proposal/confirm`, { method: 'POST', body: payload }); },
  debateStart(id, payload, onEvent, onDone, onError) {
    return startSseConnection(`/sessions/${id}/debate/start`, { method: 'POST', body: payload, onEvent, onDone, onError });
  },
  debateSummary(id)             { return API._json(`/sessions/${id}/debate/summary`, { method: 'POST', body: {} }); },
  reviewsStart(id, onEvent, onDone, onError) {
    return startSseConnection(`/sessions/${id}/reviews/start`, { method: 'POST', body: {}, onEvent, onDone, onError });
  },
  reviewsSummary(id)            { return API._json(`/sessions/${id}/reviews/summary`); },
  guardianEvaluate(id)          { return API._json(`/sessions/${id}/guardian/evaluate`, { method: 'POST', body: {} }); },
  guardianOverride(id, payload) { return API._json(`/sessions/${id}/guardian/override`, { method: 'POST', body: payload }); },
  decisionSynthesize(id, payload, onEvent, onDone, onError) {
    return startSseConnection(`/sessions/${id}/decision/synthesize`, { method: 'POST', body: payload, onEvent, onDone, onError });
  },
  decisionSubmit(id, payload)   { return API._json(`/sessions/${id}/decision/submit`, { method: 'POST', body: payload }); },
  publish(id, payload, onEvent, onDone, onError) {
    return startSseConnection(`/sessions/${id}/publish`, { method: 'POST', body: payload, onEvent, onDone, onError });
  },
  // LLM 配置 (v0.1.1)
  listProviders()               { return API._json('/config/providers'); },
  getLLMConfig()                { return API._json('/config/llm'); },
  updateLLMConfig(payload)      { return API._json('/config/llm', { method: 'POST', body: payload }); },
  testLLMConfig()               { return API._json('/config/llm/test', { method: 'POST', body: {} }); },
};

// ============================================================
// ====== SESSION STORE (simple pub/sub, no Context) ===========
// ============================================================
const initialSessionState = {
  sessionId: null,
  ticker: null,
  baseDate: null,
  status: 'idle',          // idle | created | running | done | failed
  stage: null,             // proposal | debate | review | guardian | decision | publish
  backendOk: null,         // null=unchecked, true=ok, false=fallback to mock
  proposal: null,          // { domain_definition, first_principle_questions[] }
  proposalStreaming: false,
  debates: [],             // [{ side, name, role, ts, body, verify, conf, evidence, streaming }]
  debateStatus: 'idle',    // idle | streaming | done
  reviewers: {},           // { reviewer_id: ReviewerReport }
  ztLog: [],
  reviewsStatus: 'idle',
  guardian: null,
  decision: null,
  decisionStreaming: false,
  publishStatus: {},       // { destination: 'queued'|'publishing'|'done'|'failed' }
  checkpoints: [],
  error: null,
};

function sessionReducer(state, action) {
  switch (action.type) {
    case 'RESET': return { ...initialSessionState, backendOk: state.backendOk };
    case 'SET_BACKEND_OK': return { ...state, backendOk: action.ok };
    case 'SET_ERROR': return { ...state, error: action.error };
    case 'CLEAR_ERROR': return { ...state, error: null };
    case 'CREATE':
      return { ...state, sessionId: action.session_id, ticker: action.ticker, baseDate: action.base_date, status: 'created', stage: 'proposal' };
    case 'PROPOSAL_STREAM_START':
      return { ...state, proposalStreaming: true, proposal: { domain_definition: '', first_principle_questions: [] } };
    case 'PROPOSAL_PARTIAL':
      return { ...state, proposal: { ...(state.proposal||{}), ...action.partial } };
    case 'PROPOSAL_DONE':
      return { ...state, proposalStreaming: false, proposal: action.proposal };
    case 'PROPOSAL_CONFIRMED':
      return { ...state, stage: 'debate' };
    case 'DEBATE_START':
      return { ...state, debateStatus: 'streaming', debates: [], stage: 'debate' };
    case 'ADD_DEBATE_MSG':
      return { ...state, debates: [...state.debates, action.msg] };
    case 'DEBATE_DONE':
      return { ...state, debateStatus: 'done' };
    case 'REVIEWS_START':
      return { ...state, reviewsStatus: 'streaming', reviewers: {}, ztLog: [], stage: 'review' };
    case 'UPDATE_REVIEWER':
      return { ...state, reviewers: { ...state.reviewers, [action.report.reviewer_id]: action.report } };
    case 'ADD_ZT_LOG':
      return { ...state, ztLog: [...state.ztLog, action.entry] };
    case 'REVIEWS_DONE':
      return { ...state, reviewsStatus: 'done' };
    case 'GUARDIAN_SET':
      return { ...state, guardian: action.verdict, stage: 'guardian' };
    case 'DECISION_STREAM_START':
      return { ...state, decisionStreaming: true, decision: { partial: '' }, stage: 'decision' };
    case 'DECISION_PARTIAL':
      return { ...state, decision: { ...(state.decision||{}), partial: ((state.decision||{}).partial||'') + (action.text||'') } };
    case 'DECISION_DONE':
      return { ...state, decisionStreaming: false, decision: action.decision };
    case 'DECISION_SUBMITTED':
      return { ...state, decision: { ...(state.decision||{}), user_verdict: action.verdict }, stage: 'publish' };
    case 'PUBLISH_UPDATE':
      return { ...state, publishStatus: { ...state.publishStatus, [action.destination]: action.status } };
    case 'CHECKPOINTS_SET':
      return { ...state, checkpoints: action.checkpoints };
    default: return state;
  }
}

function useSessionStore() {
  const [state, dispatch] = React.useReducer(sessionReducer, initialSessionState);
  return { state, dispatch };
}

// Top banner for backend status / error
function BackendBanner({ backendOk, error, onDismiss }) {
  if (backendOk !== false && !error) return null;
  const bg = error ? 'rgba(239,68,68,0.12)' : 'rgba(245,158,11,0.12)';
  const border = error ? 'var(--bear-border)' : 'var(--neutral-border)';
  const color = error ? 'var(--bear)' : 'var(--neutral)';
  return (
    <div style={{
      padding: '8px 14px', background: bg, borderBottom: '1px solid ' + border,
      color, fontSize: 12, display: 'flex', gap: 10, alignItems: 'center',
      fontFamily: 'var(--font-mono)',
    }}>
      <Icon name={error ? 'x' : 'shield'} size={12}/>
      <span style={{flex: 1}}>
        {error
          ? `错误：${error}`
          : `后端未连接 (${API_BASE}) · 已 fallback 到 mock 数据 · 启动 backend 后刷新即可联通真实数据`}
      </span>
      {onDismiss && <button onClick={onDismiss} style={{background:'transparent',border:'none',color,cursor:'pointer'}}><Icon name="x" size={11}/></button>}
    </div>
  );
}

// expose to other babel-script scopes
Object.assign(window, {
  Icon, Btn, Chip, Verify, Sparkline, Kbd, Disclaimer, StatusBar, Steps, TitleBar,
  API, startSseConnection, useSessionStore, sessionReducer, initialSessionState, BackendBanner,
});
