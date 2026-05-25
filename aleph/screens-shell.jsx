// screens-shell.jsx — Sidebar + Dashboard (S1) + Settings (S10)
const { useState: useStateShell } = React;

function Sidebar({ active, onNav, density }) {
  const nav = [
    { id: 'dashboard', label: '仪表盘', icon: 'home', kbd: '⌘1' },
    { id: 'new', label: '新建分析', icon: 'plus', kbd: '⌘N' },
    { id: 'history', label: '历史与回放', icon: 'history', kbd: '⌘2' },
    { id: 'pkm', label: '知识沉淀', icon: 'book', kbd: '⌘3' },
    { id: 'settings', label: '设置', icon: 'settings', kbd: '⌘,' },
  ];
  const flow = [
    { id: 'proposal', label: '立项审稿', icon: 'flag', step: '介入点 #1' },
    { id: 'debate', label: '12-Agent 辩论流', icon: 'network', step: '介入点 #2', badge: 'LIVE' },
    { id: 'review', label: '零信任评审', icon: 'layers' },
    { id: 'guardian', label: '风控判决', icon: 'shield', step: '介入点 #3' },
    { id: 'decision', label: '决策卡审稿', icon: 'target', step: '介入点 #4' },
    { id: 'publish', label: '沉淀与发布', icon: 'send' },
  ];
  const recent = [
    { ticker: 'NVDA', meta: '12 Agent · 6 Reviewer · in progress', status: 'running', active: true },
    { ticker: 'TSLA', meta: '昨日 17:24 · BUY 78%', status: 'done' },
    { ticker: 'ARKK', meta: '5/24 · HOLD 64%', status: 'done' },
    { ticker: 'BTC-USD', meta: '5/23 · data-reviewer 异常', status: 'warn' },
    { ticker: 'AAPL', meta: '5/22 · SELL 71%', status: 'done' },
    { ticker: '0700.HK', meta: '5/22 · guardian BLOCK', status: 'fail' },
    { ticker: 'SPY', meta: '5/21 · HOLD 58%', status: 'done' },
  ];

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="brand-mark"/>
        <div>
          <div className="brand-name">Aleph</div>
          <div className="brand-tag">ℵ · DEEP RESEARCH</div>
        </div>
      </div>

      <div className="sidebar-search">
        <div className="search-input">
          <Icon name="search" size={12} />
          <input placeholder="搜索标的 / 会话 / 笔记" />
          <span className="kbd">⌘K</span>
        </div>
      </div>

      <div className="sidebar-section"><span>工作台</span></div>
      {nav.map(n => (
        <div key={n.id} className={'nav-item ' + (active === n.id ? 'active' : '')} onClick={() => onNav(n.id)}>
          <Icon name={n.icon} size={14} className="ic"/>
          <span>{n.label}</span>
          <span className="kbd">{n.kbd}</span>
        </div>
      ))}

      <div className="sidebar-section"><span>当前研究流</span><span className="count">NVDA · 5/25</span></div>
      {flow.map(n => (
        <div key={n.id} className={'nav-item ' + (active === n.id ? 'active' : '')} onClick={() => onNav(n.id)} style={{paddingLeft: 18}}>
          <Icon name={n.icon} size={13} className="ic"/>
          <span>{n.label}</span>
          {n.badge && <span className="badge warn">{n.badge}</span>}
        </div>
      ))}

      <div className="sidebar-section"><span>最近会话</span><span className="count">{recent.length}</span></div>
      <div style={{overflowY: 'auto', flex: '0 1 auto', maxHeight: 220}}>
        {recent.map((s, i) => (
          <div key={i} className={'session-row ' + (s.active ? 'active' : '')}>
            <span className={'dot-status ' + s.status} />
            <div style={{minWidth: 0}}>
              <div className="session-ticker">{s.ticker}</div>
              <div className="session-meta">{s.meta}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="sidebar-foot">
        <div className="avatar">CB</div>
        <div style={{minWidth: 0, flex: 1}}>
          <div className="user-name">陈博</div>
          <div className="user-plan">PRO · ¥299 · 续费 17d</div>
        </div>
        <Icon name="chevDown" size={12} style={{color: 'var(--text-muted)'}} />
      </div>
    </aside>
  );
}

// ====== PAGE HEAD ======
function PageHead({ crumbs, title, right }) {
  return (
    <div className="page-head">
      <div>
        <div className="crumb">
          {crumbs.map((c, i) => (
            <span key={i} style={{display:"inline"}}>
              {i > 0 && <span className="sep">/</span>}
              <span>{c}</span>
            </span>
          ))}
        </div>
        <div className="page-title">{title}</div>
      </div>
      <div className="page-head-right">{right}</div>
    </div>
  );
}

// ====== DASHBOARD ======
function Dashboard({ onNav, sessionState, sessionDispatch }) {
  const ss = sessionState || {};
  const [recentSessions, setRecentSessions] = React.useState(null);
  React.useEffect(() => {
    if (!ss.backendOk) return;
    API.listSessions()
      .then(list => setRecentSessions(list))
      .catch(() => { /* silently keep mock */ });
  }, [ss.backendOk]);
  return (
    <div className="screen">
      <PageHead
        crumbs={['Aleph', '仪表盘']}
        title="早上好，陈博。今天关注 4 个标的。"
        right={<>
          <Btn icon="refresh" size="sm">同步 2s 前</Btn>
          <Btn icon="zap" kind="ghost" size="sm">运行批量扫描</Btn>
          <Btn icon="plus" kind="primary" kbd="⌘N" onClick={() => onNav('new')}>新建分析</Btn>
        </>}
      />
      <div className="scroll-area">
        <div className="page-body">

          {/* HERO + ALERTS */}
          <div className="hero-grid">
            <div className="hero-card">
              <div className="hero-eyebrow">
                <Icon name="sparkles" size={12}/>
                <span>今日协议 · 12 AGENT + 6 REVIEWER</span>
              </div>
              <div className="hero-title">
                从 <em>「看似很懂」</em> 升级为<br/>
                <em>多视角对抗 + 独立验证</em> 的工程化研究
              </div>
              <div className="hero-sub">
                给我一个标的，Aleph 在 90 秒内完成多视角辩论，6 个零信任评审独立复核数据来源，产出带过程可追溯的结构化报告。
              </div>
              <div className="hero-cta-row">
                <Btn kind="primary" size="lg" icon="plus" onClick={() => onNav('new')}>新建一个分析<Kbd>⌘N</Kbd></Btn>
                <Btn kind="ghost" size="lg" icon="layers" onClick={() => onNav('debate')}>查看 NVDA 进行中</Btn>
                <span className="muted mono" style={{fontSize: 11, marginLeft: 'auto'}}>本月已分析 <b style={{color: 'var(--text-primary)'}}>47</b> 个标的 · 平均深度 Standard</span>
              </div>
              <div className="hero-stats">
                <div className="hero-stat"><div className="v">47</div><div className="l">本月分析</div></div>
                <div className="hero-stat"><div className="v">12 / 47</div><div className="l">guardian BLOCK</div></div>
                <div className="hero-stat"><div className="v">73%</div><div className="l">决策接受率</div></div>
                <div className="hero-stat"><div className="v">$24.81</div><div className="l">本月 LLM 成本</div></div>
                <div className="hero-stat"><div className="v">86s</div><div className="l">平均 e2e 耗时</div></div>
              </div>
            </div>

            <div className="card alerts-card">
              <div className="card-head">
                <Icon name="bell" size={13} style={{color: 'var(--neutral)'}}/>
                <span className="card-title">未读告警</span>
                <Chip tone="neutral">4 NEW</Chip>
                <Btn size="sm" style={{marginLeft: 'auto'}}>全部已读</Btn>
              </div>
              {[
                { d: 'var(--bear)', t: <><b>NVDA</b> 财报后盘前 -7.2% · 触发"持仓告警"</>, m: '08:12' },
                { d: 'var(--neutral)', t: <><b>TSLA</b> data-reviewer 检测出 3 处财报差异</>, m: '07:41' },
                { d: 'var(--info)', t: <><b>BTC-USD</b> 周线收盘突破 EMA200</>, m: '07:18' },
                { d: 'var(--accent)', t: <>批量扫描完成 · 23 个标的 · 2 个 STRONG BUY</>, m: '06:00' },
              ].map((a, i) => (
                <div key={i} className="alert-row">
                  <span className="alert-dot" style={{background: a.d}}/>
                  <div className="alert-text">{a.t}</div>
                  <div className="alert-meta">{a.m}</div>
                </div>
              ))}
            </div>
          </div>

          {/* KPI ROW */}
          <div className="kpi-row">
            <div className="kpi-card">
              <div className="kpi-l">本月 e2e 通过率</div>
              <div className="kpi-v">74.5%</div>
              <div className="kpi-d" style={{color: 'var(--bull)'}}>↑ 2.1pp vs 上月</div>
              <Sparkline data={[60,62,58,64,68,70,72,74]} tone="up"/>
            </div>
            <div className="kpi-card">
              <div className="kpi-l">零信任拦截</div>
              <div className="kpi-v">12</div>
              <div className="kpi-d muted">data-reviewer 7 · risk 5</div>
              <Sparkline data={[3,1,4,2,5,3,2,4]} tone="down"/>
            </div>
            <div className="kpi-card">
              <div className="kpi-l">辩论 → 决策中位</div>
              <div className="kpi-v">86<span style={{fontSize: 14, color: 'var(--text-muted)'}}>s</span></div>
              <div className="kpi-d" style={{color: 'var(--bull)'}}>↓ 14s vs 上月</div>
              <Sparkline data={[120,108,98,102,94,90,88,86]} tone="down"/>
            </div>
            <div className="kpi-card">
              <div className="kpi-l">PKM 新增原子卡</div>
              <div className="kpi-v">213</div>
              <div className="kpi-d muted">68 已建立双链</div>
              <Sparkline data={[12,18,22,20,28,32,29,38]} tone="up"/>
            </div>
          </div>

          {/* SCAN + STREAMS */}
          <div className="split-grid">
            <div className="card">
              <div className="card-head">
                <Icon name="cube" size={13} style={{color: 'var(--accent-strong)'}}/>
                <span className="card-title">今日自选股扫描</span>
                <span className="card-subtitle">CRON · 06:00 完成 · 23 个标的</span>
                <Btn size="sm" style={{marginLeft: 'auto'}} icon="download">导出</Btn>
              </div>
              {[
                { t: 'NVDA',   n: 'NVIDIA Corp',          rec: 'BUY',  recC: 'buy',  conf: 82, h: '中期' },
                { t: 'AAPL',   n: 'Apple Inc',            rec: 'SELL', recC: 'sell', conf: 71, h: '短期' },
                { t: 'TSLA',   n: 'Tesla Inc',            rec: 'HOLD', recC: 'hold', conf: 64, h: '中期' },
                { t: 'PLTR',   n: 'Palantir Tech',        rec: 'BUY',  recC: 'buy',  conf: 79, h: '长期' },
                { t: '0700.HK',n: '腾讯控股',              rec: 'HOLD', recC: 'hold', conf: 58, h: '中期' },
                { t: 'BTC-USD',n: 'Bitcoin',              rec: 'BUY',  recC: 'buy',  conf: 88, h: '短期' },
                { t: 'ARKK',   n: 'ARK Innovation ETF',   rec: 'SELL', recC: 'sell', conf: 66, h: '中期' },
                { t: 'COIN',   n: 'Coinbase Global',      rec: 'BUY',  recC: 'buy',  conf: 73, h: '中期' },
              ].map((r, i) => (
                <div key={i} className="scan-row">
                  <span className="scan-ticker">{r.t}</span>
                  <span className="scan-name">{r.n}</span>
                  <span className={'scan-rec ' + r.recC}>{r.rec}</span>
                  <span className="scan-conf">{r.conf}%</span>
                  <div className="bar" title={r.h}><i style={{width: r.conf + '%'}}/></div>
                </div>
              ))}
            </div>

            <div className="card">
              <div className="card-head">
                <Icon name="zap" size={13} style={{color: 'var(--neutral)'}}/>
                <span className="card-title">实时信号流</span>
                <Chip tone="info" dot>WEBHOOK · TradingView</Chip>
              </div>
              <div style={{padding: '8px 12px'}}>
                {[
                  { time: '09:41:22', tag: 'TV-ALERT', body: 'NVDA crossed below 20MA (1H)', sev: 'neutral' },
                  { time: '09:38:01', tag: 'EARNINGS', body: 'CRWD reports tomorrow AMC', sev: 'info' },
                  { time: '09:30:00', tag: 'OPEN',     body: 'US market open · SPY +0.18%', sev: 'mute' },
                  { time: '09:12:43', tag: 'NEWS',     body: 'AAPL: WWDC keynote 6/9', sev: 'info' },
                  { time: '08:54:11', tag: 'INSIDER',  body: 'PLTR CFO sells 24K shares', sev: 'bear' },
                  { time: '08:33:09', tag: 'ANALYST',  body: 'MS lifts NVDA target $1,200 → $1,350', sev: 'bull' },
                  { time: '07:58:00', tag: 'MACRO',    body: 'US 10Y yield 4.42% (-3bp)', sev: 'mute' },
                  { time: '07:22:14', tag: 'CRYPTO',   body: 'BTC ETF inflow +$418M', sev: 'bull' },
                ].map((s, i) => (
                  <div key={i} style={{display: 'grid', gridTemplateColumns: '60px 80px 1fr', gap: 10, padding: '6px 4px', fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-secondary)', borderBottom: '1px dashed var(--border-soft)'}}>
                    <span style={{color: 'var(--text-faint)'}}>{s.time}</span>
                    <Chip tone={s.sev}>{s.tag}</Chip>
                    <span>{s.body}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}

// ====== SETTINGS S10 ======
function Settings() {
  const [tab, setTab] = useStateShell('llm');
  const tabs = [
    { id: 'account',    label: '账户与订阅',   icon: 'eye' },
    { id: 'llm',        label: 'LLM Providers', icon: 'sparkles' },
    { id: 'risk',       label: '风控规则',     icon: 'shield' },
    { id: 'channels',   label: '集成渠道',     icon: 'send' },
    { id: 'pkm',        label: 'PKM 路径',     icon: 'folder' },
    { id: 'appearance', label: '外观',         icon: 'wand' },
    { id: 'about',      label: '关于 Aleph',   icon: 'flag' },
  ];

  return (
    <div className="screen">
      <PageHead crumbs={['Aleph', '设置']} title="偏好与集成" right={<Btn kind="ghost" size="sm" icon="download">导出全部配置</Btn>}/>
      <div className="scroll-area">
        <div className="settings-grid" style={{height: '100%'}}>
          <div className="settings-tabs">
            {tabs.map(t => (
              <div key={t.id} className={'settings-tab ' + (tab === t.id ? 'on' : '')} onClick={() => setTab(t.id)}>
                <Icon name={t.icon} size={13}/>
                <span>{t.label}</span>
              </div>
            ))}
          </div>
          <div className="settings-body">
            {tab === 'llm' && <LLMConfigPanel />}
            {tab === '__deprecated_llm_mock' && (
              <div>
                <h3 className="section-title">LLM Providers</h3>
                <p className="section-sub">Aleph 支持 10+ provider · 桌面端 BYOK 优先 · SaaS 模式可使用托管池</p>
                <div className="card" style={{marginBottom: 18}}>
                  {[
                    { name: 'Anthropic',   model: 'claude-sonnet-4.5', key: 'sk-ant-***QzN9', bal: '$ 412.20', def: true },
                    { name: 'OpenAI',      model: 'gpt-4o · o1-mini',  key: 'sk-***1aT4',     bal: '$ 88.40' },
                    { name: 'DeepSeek',    model: 'deepseek-r1',       key: 'sk-***Vk22',     bal: '¥ 220.00' },
                    { name: 'Google',      model: 'gemini-2.5-pro',    key: 'sk-***pQ3X',     bal: '$ 56.10' },
                    { name: 'Ollama (本地)', model: 'qwen3:14b · llama3.1:70b', key: '—',  bal: 'local · 离线可用', mute: true },
                  ].map((p, i) => (
                    <div key={i} className="provider-row">
                      <div>
                        <div className="provider-name">{p.name}</div>
                        {p.def && <Chip tone="accent" dot>DEFAULT</Chip>}
                      </div>
                      <div>
                        <div style={{fontSize: 12.5, color: 'var(--text-primary)'}}>{p.model}</div>
                        <div className="provider-key">{p.key}</div>
                      </div>
                      <span className={'provider-bal' + (p.mute ? ' muted' : '')}>{p.bal}</span>
                      <Btn size="sm" icon="edit">编辑</Btn>
                    </div>
                  ))}
                </div>
                <h3 className="section-title">Agent 默认模型矩阵</h3>
                <p className="section-sub">不同角色 Agent 可指定不同模型（成本 ↓ 质量 ↑）· 用户可在 Custom 模式覆写</p>
                <div className="card">
                  <table className="t">
                    <thead><tr><th>角色 / Agent</th><th>默认 provider</th><th>模型</th><th>每次调用</th><th>备注</th></tr></thead>
                    <tbody>
                      <tr><td><b className="mono">market_analyst</b></td><td>Anthropic</td><td className="mono">claude-sonnet-4.5</td><td className="mono">~ $0.014</td><td className="muted">长上下文 / 价格表</td></tr>
                      <tr><td><b className="mono">news_analyst</b></td><td>OpenAI</td><td className="mono">gpt-4o-mini</td><td className="mono">~ $0.003</td><td className="muted">便宜 + RAG</td></tr>
                      <tr><td><b className="mono">fundamentals_analyst</b></td><td>Anthropic</td><td className="mono">claude-sonnet-4.5</td><td className="mono">~ $0.018</td><td className="muted">读财报</td></tr>
                      <tr><td><b className="mono">bull / bear_researcher</b></td><td>Anthropic</td><td className="mono">claude-opus-4</td><td className="mono">~ $0.045</td><td style={{color:'var(--accent-strong)'}}>关键 · 推理强</td></tr>
                      <tr><td><b className="mono">data_reviewer</b></td><td>Ollama</td><td className="mono">qwen3:14b</td><td className="mono">~ $0.000</td><td className="muted">本地零信任</td></tr>
                      <tr><td><b className="mono">meta_reviewer</b></td><td>OpenAI</td><td className="mono">o1-mini</td><td className="mono">~ $0.012</td><td className="muted">benchmark</td></tr>
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {tab === 'risk' && (
              <div>
                <h3 className="section-title">风控规则 · risk-rules.yaml</h3>
                <p className="section-sub">所有规则以 YAML 存储，guardian_agent 综合 6 reviewer 评分时按此规则判 PASS / BLOCK</p>
                <div className="card" style={{padding: 14, background: '#0c111e', borderColor: 'var(--border-default)', fontFamily: 'var(--font-mono)', fontSize: 12, lineHeight: 1.7}}>
<pre style={{margin: 0, color: 'var(--text-secondary)'}}>
{`# risk-rules.yaml
version: 0.4
defaults:
  block_threshold: 0.60        `}<span style={{color:'var(--text-muted)'}}># aggregated severity score</span>{`

reviewers:
  thesis-reviewer:    { weight: 0.20, severity_floor: low }
  data-reviewer:      { weight: 0.30, severity_floor: medium }   `}<span style={{color:'var(--accent-strong)'}}># 零信任核心</span>{`
  bear-reviewer:      { weight: 0.15 }
  risk-reviewer:      { weight: 0.20 }
  compliance-reviewer:{ weight: 0.10, fail_on: ["投资建议","保证收益"] }
  meta-reviewer:      { weight: 0.05 }

position_caps:
  single_position_pct:   8           `}<span style={{color:'var(--text-muted)'}}># 单仓位上限</span>{`
  sector_concentration:  35
  cash_floor_pct:        15

asset_class:
  crypto:   { confidence_haircut: 0.15, require_macro_review: true }
  small_cap:{ liquidity_floor: 1_000_000 }`}
</pre>
                </div>
                <div style={{display: 'flex', gap: 8, marginTop: 12}}>
                  <Btn icon="edit" kind="ghost">在 IDE 中打开</Btn>
                  <Btn icon="refresh" kind="ghost">重置默认</Btn>
                  <Btn icon="check" kind="primary">校验语法</Btn>
                </div>
              </div>
            )}

            {tab === 'channels' && (
              <div>
                <h3 className="section-title">集成渠道</h3>
                <p className="section-sub">决策卡 Accept 后可自动推送 / 同步到这些目标</p>
                <div className="card">
                  {[
                    { n: 'Telegram',   d: 'Bot · @aleph_alerts_bot · channel ID -100xxx', on: true,  icon: 'TG' },
                    { n: '微信公众号',  d: '导出 markdown · 二次创作模式（不直接推送）', on: true,  icon: 'WX' },
                    { n: 'Notion',      d: 'workspace: cb-research · db: 投研笔记', on: true,  icon: 'NO' },
                    { n: 'Obsidian',    d: 'vault: ~/PKM · daily note 自动 link', on: false, icon: 'OB' },
                    { n: 'Webhook In',  d: 'TradingView alert · 4 个 active', on: true,  icon: 'WH' },
                    { n: '飞书',        d: '未连接', on: false, icon: 'FS' },
                  ].map((c, i) => (
                    <div key={i} className="provider-row">
                      <div className="row" style={{gap: 10}}>
                        <span className="publish-ic" style={{width: 28, height: 28}}>{c.icon}</span>
                        <div>
                          <div className="provider-name">{c.n}</div>
                          <div className="provider-key">{c.d}</div>
                        </div>
                      </div>
                      <div/>
                      {c.on ? <Chip tone="bull" dot>已连接</Chip> : <Chip>未连接</Chip>}
                      <Btn size="sm" icon={c.on ? 'edit' : 'plus'}>{c.on ? '管理' : '连接'}</Btn>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {tab === 'pkm' && (
              <div>
                <h3 className="section-title">PKM 路径与 memory 层</h3>
                <p className="section-sub">6 层 memory 全部落本地 markdown · 决策报告自动拆解原子卡（Zettelkasten）</p>
                <div className="card">
                  <table className="t">
                    <thead><tr><th>层</th><th>用途</th><th>本地路径</th><th>体积</th></tr></thead>
                    <tbody>
                      {[
                        ['L1 sessions', '会话 metadata',     '~/.aleph/sessions/',      '12.4 MB'],
                        ['L2 debates',  '12-Agent 辩论原文', '~/.aleph/sessions/*/debates.jsonl', '84.1 MB'],
                        ['L3 reviews',  'Reviewer 报告',     '~/.aleph/sessions/*/reviews/',     '8.2 MB'],
                        ['L4 decisions','决策 markdown',     '~/PKM/aleph/',            '2.1 MB'],
                        ['L5 atoms',    'Zettelkasten 原子卡', '~/PKM/aleph/atoms/',     '5.6 MB'],
                        ['L6 checkpoints','LangGraph SQLite',  '~/.aleph/checkpoints.db', '142 MB'],
                      ].map((r, i) => (
                        <tr key={i}>
                          <td><b className="mono">{r[0]}</b></td>
                          <td>{r[1]}</td>
                          <td className="mono muted">{r[2]}</td>
                          <td className="mono">{r[3]}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {tab !== 'llm' && tab !== 'risk' && tab !== 'channels' && tab !== 'pkm' && (
              <div className="card card-pad muted center" style={{minHeight: 200}}>
                <span>该 Tab 内容占位 · {tabs.find(t => t.id === tab)?.label}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ====== LLM Config Panel (v0.1.1, API-driven) ======
function LLMConfigPanel() {
  const [loading, setLoading] = React.useState(true);
  const [presets, setPresets] = React.useState({});
  const [cfg, setCfg] = React.useState(null);
  // form 状态
  const [presetKey, setPresetKey] = React.useState('ppio_openai');
  const [apiKey, setApiKey] = React.useState('');
  const [baseUrl, setBaseUrl] = React.useState('');
  const [deepModel, setDeepModel] = React.useState('');
  const [quickModel, setQuickModel] = React.useState('');
  const [showKey, setShowKey] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [testing, setTesting] = React.useState(false);
  const [testResult, setTestResult] = React.useState(null);
  const [savedMsg, setSavedMsg] = React.useState('');

  React.useEffect(() => {
    Promise.all([API.listProviders(), API.getLLMConfig()])
      .then(([p, c]) => {
        setPresets(p.presets || {});
        setCfg(c);
        setPresetKey(c.provider_preset || 'ppio_openai');
        setBaseUrl(c.base_url || '');
        setDeepModel(c.deep_think_model || '');
        setQuickModel(c.quick_think_model || '');
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const onPresetChange = (id) => {
    setPresetKey(id);
    const p = presets[id];
    if (p) {
      setBaseUrl(p.base_url || '');
      setDeepModel(p.default_model || '');
      setQuickModel(p.default_model || '');
    }
  };

  const save = async () => {
    setSaving(true);
    setSavedMsg('');
    try {
      const r = await API.updateLLMConfig({
        provider_preset: presetKey,
        api_key: apiKey || (cfg && cfg.api_key_present ? '' : ''),  // 空 = 保留原 key
        base_url: baseUrl,
        deep_think_model: deepModel,
        quick_think_model: quickModel,
      });
      if (r.saved) {
        setSavedMsg(`✓ 已保存 · ${r.preset_label} · ${r.api_key_masked || 'mock'}`);
        setApiKey('');  // 清空输入框，保留显示 masked
        // reload
        const fresh = await API.getLLMConfig();
        setCfg(fresh);
      }
    } catch (e) {
      setSavedMsg(`✗ 保存失败：${e.message}`);
    } finally {
      setSaving(false);
    }
  };

  const test = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const r = await API.testLLMConfig();
      setTestResult(r);
    } catch (e) {
      setTestResult({ ok: false, error: e.message });
    } finally {
      setTesting(false);
    }
  };

  if (loading) {
    return <div style={{padding: 40, color: 'var(--text-muted)'}}>加载 LLM 配置中...</div>;
  }

  const currentPreset = presets[presetKey] || {};
  const presetOptions = Object.entries(presets);

  return (
    <div>
      <h3 className="section-title">LLM Providers · 配置</h3>
      <p className="section-sub">
        当前状态：
        {cfg && cfg.is_mock ? (
          <span style={{color:'var(--accent-strong)'}}>⚠️ Mock 模式（未配置 key，所有响应为假数据）</span>
        ) : (
          <span style={{color:'#22c55e'}}>✓ 已配置 · {cfg && cfg.preset_label} · key {cfg && cfg.api_key_masked}</span>
        )}
      </p>

      <div className="card" style={{padding: 18, marginBottom: 18}}>
        {/* Provider 下拉 */}
        <div style={{marginBottom: 14}}>
          <label style={{display:'block', fontSize: 12, color: 'var(--text-secondary)', marginBottom: 6}}>Provider</label>
          <select
            value={presetKey}
            onChange={(e) => onPresetChange(e.target.value)}
            style={{width: '100%', padding: '8px 12px', background: 'var(--bg-secondary)', border: '1px solid var(--border-default)', color: 'var(--text-primary)', borderRadius: 6, fontSize: 13}}
          >
            {presetOptions.map(([id, p]) => (
              <option key={id} value={id}>{p.label}</option>
            ))}
          </select>
          {currentPreset.key_format_hint && (
            <div style={{fontSize: 11.5, color: 'var(--text-muted)', marginTop: 4}}>
              Key 格式：{currentPreset.key_format_hint}
            </div>
          )}
        </div>

        {/* API Key 输入 */}
        <div style={{marginBottom: 14}}>
          <label style={{display:'block', fontSize: 12, color: 'var(--text-secondary)', marginBottom: 6}}>
            API Key {cfg && cfg.api_key_present && <span style={{color:'var(--text-muted)'}}>· 当前 {cfg.api_key_masked} · 不修改请留空</span>}
          </label>
          <div style={{display:'flex', gap: 8}}>
            <input
              type={showKey ? 'text' : 'password'}
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder={cfg && cfg.api_key_present ? '保留现有 key · 留空' : '输入 API key...'}
              style={{flex: 1, padding: '8px 12px', background: 'var(--bg-secondary)', border: '1px solid var(--border-default)', color: 'var(--text-primary)', borderRadius: 6, fontSize: 13, fontFamily: 'var(--font-mono)'}}
            />
            <Btn kind="ghost" size="sm" onClick={() => setShowKey(!showKey)}>{showKey ? '隐藏' : '显示'}</Btn>
          </div>
        </div>

        {/* Base URL */}
        <div style={{marginBottom: 14}}>
          <label style={{display:'block', fontSize: 12, color: 'var(--text-secondary)', marginBottom: 6}}>Base URL</label>
          <input
            type="text"
            value={baseUrl}
            onChange={(e) => setBaseUrl(e.target.value)}
            style={{width:'100%', padding:'8px 12px', background:'var(--bg-secondary)', border:'1px solid var(--border-default)', color:'var(--text-primary)', borderRadius:6, fontSize:13, fontFamily:'var(--font-mono)'}}
          />
        </div>

        {/* 推荐 model 列表 */}
        {currentPreset.models && (
          <div style={{marginBottom: 14}}>
            <label style={{display:'block', fontSize: 12, color: 'var(--text-secondary)', marginBottom: 6}}>推荐模型（点击填入）</label>
            <div style={{display:'flex', gap:8, flexWrap:'wrap'}}>
              {currentPreset.models.map(m => (
                <span
                  key={m}
                  onClick={() => { setDeepModel(m); setQuickModel(m); }}
                  style={{cursor:'pointer', padding:'4px 10px', background: deepModel === m ? 'var(--accent-strong)' : 'var(--bg-secondary)', color: deepModel === m ? '#fff' : 'var(--text-secondary)', border:'1px solid var(--border-default)', borderRadius:4, fontSize:11.5, fontFamily:'var(--font-mono)'}}
                >
                  {m}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Deep + Quick model */}
        <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:14, marginBottom: 18}}>
          <div>
            <label style={{display:'block', fontSize: 12, color: 'var(--text-secondary)', marginBottom: 6}}>Deep Think 模型 (重 Agent)</label>
            <input
              type="text" value={deepModel} onChange={(e) => setDeepModel(e.target.value)}
              style={{width:'100%', padding:'8px 12px', background:'var(--bg-secondary)', border:'1px solid var(--border-default)', color:'var(--text-primary)', borderRadius:6, fontSize:13, fontFamily:'var(--font-mono)'}}
            />
          </div>
          <div>
            <label style={{display:'block', fontSize: 12, color: 'var(--text-secondary)', marginBottom: 6}}>Quick Think 模型 (轻 Agent)</label>
            <input
              type="text" value={quickModel} onChange={(e) => setQuickModel(e.target.value)}
              style={{width:'100%', padding:'8px 12px', background:'var(--bg-secondary)', border:'1px solid var(--border-default)', color:'var(--text-primary)', borderRadius:6, fontSize:13, fontFamily:'var(--font-mono)'}}
            />
          </div>
        </div>

        {/* 操作按钮 */}
        <div style={{display:'flex', gap:8, alignItems:'center'}}>
          <Btn kind="primary" onClick={save} disabled={saving}>{saving ? '保存中...' : '保存配置'}</Btn>
          <Btn kind="ghost" onClick={test} disabled={testing}>{testing ? '测试中...' : '测试连接'}</Btn>
          {savedMsg && <span style={{fontSize: 12, color: savedMsg.startsWith('✓') ? '#22c55e' : '#ef4444'}}>{savedMsg}</span>}
        </div>

        {/* 测试结果 */}
        {testResult && (
          <div style={{marginTop: 14, padding: 12, background: testResult.ok ? 'rgba(34,197,94,0.1)' : 'rgba(239,68,68,0.1)', border: `1px solid ${testResult.ok ? '#22c55e' : '#ef4444'}`, borderRadius: 6, fontSize: 12}}>
            {testResult.ok ? (
              <span style={{color:'#22c55e'}}>✓ 连接成功 · status {testResult.status} · {testResult.preset_label}</span>
            ) : (
              <span style={{color:'#ef4444'}}>✗ 连接失败 · {testResult.error || ('status ' + testResult.status)}</span>
            )}
          </div>
        )}
      </div>

      <h3 className="section-title">说明</h3>
      <ul style={{fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.8, paddingLeft: 18}}>
        <li>配置保存到本地 <code className="mono">aleph_backend/.env.local.json</code>（gitignored，不会上传到代码仓库）</li>
        <li>"保存"后立即生效，下次发起分析使用新配置</li>
        <li>"测试连接"会真调一次 LLM (1 token)，验证 key 有效</li>
        <li>留空 API key = 保留现有 key；输入新值 = 替换</li>
        <li>Mock 模式（未配 key）下仍可演示完整 UI 流程，但所有数据为假</li>
      </ul>
    </div>
  );
}

Object.assign(window, { Sidebar, PageHead, Dashboard, Settings, LLMConfigPanel });
