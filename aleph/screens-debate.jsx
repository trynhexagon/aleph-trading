// screens-debate.jsx — S4 the hero screen: 12-Agent debate flow
const { useState: useStateDebate, useEffect: useEffectDebate, useRef: useRefDebate } = React;

function Debate({ onNav, sessionState, sessionDispatch }) {
  const [paused, setPaused] = useStateDebate(false);
  const ss = sessionState || {};
  const [started, setStarted] = useStateDebate(false);

  React.useEffect(() => {
    if (!ss.sessionId || !ss.backendOk || started) return;
    if (ss.debateStatus === 'streaming' || ss.debateStatus === 'done') return;
    setStarted(true);
    sessionDispatch({ type: 'DEBATE_START' });
    const ctrl = API.debateStart(ss.sessionId, { round: 1 },
      (ev, data) => {
        if (ev === 'agent_msg') {
          sessionDispatch({ type: 'ADD_DEBATE_MSG', msg: data });
        }
        if (ev === 'round_done') sessionDispatch({ type: 'DEBATE_DONE' });
      },
      () => sessionDispatch({ type: 'DEBATE_DONE' }),
      (err) => sessionDispatch({ type: 'SET_ERROR', error: 'debate SSE: ' + err.message })
    );
    return () => ctrl.abort();
  }, [ss.sessionId, ss.backendOk]);

  const MOCK_BULL = [
    {
      name: 'market_analyst', role: 'Analyst · 价格行为', ts: '17:18:42',
      body: <>
        NVDA 自 4 月低点反弹 +18.4%，<mark>放量突破 50EMA 并站稳</mark> 6 个交易日。
        20D ATR <span className="mono">$22.3</span> 收敛至 4 月波动率分位 <span className="mono">31%</span>，
        典型 <span className="cite">[K-line breakout pattern]</span> 形态。
        OBV 与价格同步创新高，机构吸筹特征明显。
      </>,
      verify: 'ok', conf: 0.74, evidence: 3,
    },
    {
      name: 'fundamentals_analyst', role: 'Analyst · 财务/估值', ts: '17:18:51',
      body: <>
        FY25Q1 营收 <span className="mono">$26.04B</span> · YoY +262% · data center 占比 <span className="mono">87%</span>。
        毛利率 <span className="mono">78.4%</span>（GAAP）创历史新高。
        前向 P/E <span className="mono">31.2x</span> vs 5 年均值 <span className="mono">52x</span>，<mark>估值并未透支增长</mark>。
        管理层 Q2 指引营收 $28B±2%，隐含连续 4 个季度超预期。
      </>,
      verify: 'pending', conf: 0.82, evidence: 5,
    },
    {
      name: 'bull_researcher', role: 'Researcher · 多头', ts: '17:19:08',
      body: <>
        三大主线均利好：<br/>
        (1) Blackwell 出货爬坡领先预期 6-8 周，<mark>主要 hyperscaler 已锁定 2026 全年订单</mark>；
        (2) CUDA / NIM 软件订阅收入占比从 4% → 预期 11%（2027），创造可重复现金流；
        (3) AMD MI300X 出货 <span className="mono">~25k 颗/季</span>，仅占 NVDA 1/40 ，<span className="cite">[SemiAnalysis 2026-05]</span>。
        TAM 测算：2027 算力 capex <span className="mono">$ 480B</span>，NVDA 份额 <span className="mono">≥ 72%</span>。
      </>,
      verify: 'ok', conf: 0.79, evidence: 8,
    },
    {
      name: 'bull_researcher', role: 'Researcher · 多头 round 2', ts: '17:19:42',
      body: <>
        回应 bear 的"H20 出口管制"质疑：实际<mark>中国区收入占比已从 25% → 17%</mark>，
        且本土客户加单 H100 现货 + DGX Cloud 订阅，单笔合同 ASP 反而 +12%。
        管制是"已 priced-in"信号而非新增风险。
      </>,
      verify: 'ok', conf: 0.71, evidence: 4,
    },
    {
      name: 'trader', role: 'Trader · 执行建议', ts: '17:20:14',
      body: <>
        若买入：分 3 批 · 基准价 <span className="mono">$ 904.20</span> · 区间 $880-$925。
        止损位 <span className="mono">$ 832</span>（-8.0%，20D 低点）。
        目标位 <span className="mono">$ 1,180</span>（+30.5%，PE 估值回归 38x）。
        持仓上限按 risk-rules <span className="mono">6%</span>（sector 已用 31%）。
      </>,
      verify: 'pending', conf: 0.68, evidence: 2,
    },
    {
      name: 'aggressive_risk', role: 'Risk · 激进派', ts: '17:20:38',
      body: <>
        Sharpe (TTM) <span className="mono">2.41</span> · 与组合相关性 <span className="mono">0.62</span> 不算高。
        即使 -15% drawdown，组合 VaR(95%) 仅扩大 1.4pp。<mark>风险可承受</mark>，建议正常仓位 6%。
      </>,
      verify: 'ok', conf: 0.66, evidence: 3,
    },
  ];

  const MOCK_BEAR = [
    {
      name: 'news_analyst', role: 'Analyst · 新闻/事件', ts: '17:18:45',
      body: <>
        过去 14 天 5 条 ⚠ 信号：(1) CFO 5/14 减持 8.2 万股 <span className="mono">$73M</span>；
        (2) Anthropic 多元化采购 TPUv5 报道 <span className="cite">[The Information 5/19]</span>；
        (3) 美商务部"H20 升级管制"草案泄露；(4) Coreweave 推迟 IPO；(5) AMD 收购 ZT Systems 直接打入 hyperscaler 整机柜。
      </>,
      verify: 'ok', conf: 0.72, evidence: 5,
    },
    {
      name: 'fundamentals_analyst', role: 'Analyst · 反方视角', ts: '17:18:58',
      body: <>
        毛利 <span className="mono">78%</span> 在历史区间 <mark>处于顶端</mark>，
        历史均值 64%。<span className="cite">[10-K FY21-FY25]</span>
        H100 折旧加速到 4 年 → 5 年仅延后利润释放；
        DSO 从 28 天 → 41 天，<mark>客户付款节奏放缓</mark> 是软需求先行指标。
      </>,
      verify: 'warn', conf: 0.69, evidence: 6,
    },
    {
      name: 'bear_researcher', role: 'Researcher · 空头', ts: '17:19:15',
      body: <>
        多头叙事的三处<mark>致命假设</mark>：
        (1) "AMD 份额 1/40" 忽略了 ROCm 6 在 PyTorch 2.5 的<span className="cite">[等价基准 92.4%]</span>；
        (2) hyperscaler 自研 ASIC（TPU / Trainium / MTIA）占其 capex <span className="mono">~ 35%</span> 且增长更快；
        (3) "CUDA 锁定" 论在 inference 场景已被 <span className="cite">[OpenXLA + vLLM]</span> 实质性突破。
      </>,
      verify: 'pending', conf: 0.77, evidence: 7,
    },
    {
      name: 'bear_researcher', role: 'Researcher · 空头 round 2', ts: '17:19:48',
      body: <>
        反击 bull 的"中国区已 priced-in"：实际 17% 占比是<mark>"过渡态"</mark>——
        若 B200 管制落地，将下探至 8-10%，
        差额 <span className="mono">~ $4.2B 营收 / 年</span> 不可能从北美完全替补。
      </>,
      verify: 'warn', conf: 0.74, evidence: 4,
    },
    {
      name: 'social_analyst', role: 'Analyst · 情绪', ts: '17:20:09',
      body: <>
        Reddit r/wallstreetbets NVDA 提及占比 <span className="mono">22%</span> · <mark>历史峰值</mark>。
        Put/Call ratio 5D 均值 <span className="mono">0.58</span> · 极度多头。
        反向指标：当散户 sentiment 达 +2σ，3 个月后回报中位 -7.8%。<span className="cite">[Aleph 内部 backtest 2021-2025]</span>
      </>,
      verify: 'ok', conf: 0.61, evidence: 2,
    },
    {
      name: 'conservative_risk', role: 'Risk · 保守派 LIVE', ts: '17:20:51',
      body: <>
        即使采用 trader 建议的 6% 仓位，叠加现有半导体 31% 后达 37%，<mark>突破 sector_concentration 35% 上限</mark>。
        必须减持 AMD / AVGO 中的某只，或本仓位下调至 4%
      </>,
      verify: 'pending', conf: 0.63, evidence: 3,
      streaming: true,
    },
  ];

  // merge backend stream into bull/bear
  const liveBull = (ss.debates || []).filter(m => m.side === 'bull').map(m => ({
    name: m.agent_id, role: m.agent_role, ts: m.timestamp, body: m.body,
    verify: m.verify, conf: m.confidence, evidence: m.evidence_count, streaming: m.streaming,
  }));
  const liveBear = (ss.debates || []).filter(m => m.side === 'bear').map(m => ({
    name: m.agent_id, role: m.agent_role, ts: m.timestamp, body: m.body,
    verify: m.verify, conf: m.confidence, evidence: m.evidence_count, streaming: m.streaming,
  }));
  const bullSide = liveBull.length > 0 ? liveBull : MOCK_BULL;
  const bearSide = liveBear.length > 0 ? liveBear : MOCK_BEAR;

  return (
    <div className="screen">
      <PageHead crumbs={['Aleph', 'NVDA · 5/25', '12-Agent 辩论流']} title={<>NVDA · 12-Agent 辩论流 <Chip tone="accent" dot>LIVE · round 2 of 2</Chip></>}
        right={<>
          <Btn size="sm" icon="eye" kind="ghost">查看 prompt</Btn>
          <Btn size="sm" icon="branch" kind="ghost">分支</Btn>
          <Btn size="sm" icon="arrow-right" kind="primary" onClick={() => onNav('review')}>跳到评审 →</Btn>
        </>}/>
      <Steps current={2}/>

      <div className="debate" style={{flex: 1, minHeight: 0}}>

        {/* LEFT — BULL */}
        <div className="debate-col bull">
          <div className="debate-col-head">
            <span className="side-label">▲ BULL</span>
            <Chip tone="bull" dot>+0.74 avg conf</Chip>
            <span className="side-count">6 · {bullSide.length} 条</span>
          </div>
          <div className="bubbles">
            {bullSide.map((b, i) => (
              <div key={i} className="bubble">
                <div className="bubble-head">
                  <div className="bubble-avatar">{b.name.split('_')[0].slice(0, 2).toUpperCase()}</div>
                  <div>
                    <div className="bubble-name mono">{b.name}</div>
                    <div className="bubble-role">{b.role}</div>
                  </div>
                  <span className="bubble-ts">{b.ts}</span>
                </div>
                <div className="bubble-body">{b.body}</div>
                <div className="bubble-meta">
                  <Verify state={b.verify}/>
                  <Chip>conf <span style={{color: 'var(--accent-strong)'}}>{(b.conf * 100).toFixed(0)}</span></Chip>
                  <Chip icon="file">{b.evidence} citations</Chip>
                </div>
                <div className="bubble-actions">
                  <button className="bubble-action">挑战</button>
                  <button className="bubble-action">让该 Agent 重答</button>
                  <button className="bubble-action">引用到决策</button>
                  <button className="bubble-action">查看原始 prompt</button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* CENTER — CONTROL */}
        <div className="debate-center">
          <div className="debate-controls">
            <div className="transport">
              <button className="transport-btn" title="跳回上一 checkpoint">⏮</button>
              <button className="transport-btn" title="后退一步"><Icon name="rewind" size={11}/></button>
              <button className={'transport-btn ' + (paused ? '' : 'live')} onClick={() => setPaused(p => !p)}>
                {paused ? <Icon name="play" size={11}/> : <><span className="dot"/> LIVE</>}
              </button>
              <button className="transport-btn"><Icon name="branch" size={11}/></button>
              <button className="transport-btn">⏭</button>
            </div>
            <div className="live-meta">
              <span>round 2 / 2 · <span className="t">conservative_risk</span> 进行中…</span>
              <span>00:01:42</span>
            </div>
          </div>

          <div className="timeline-rail">
            <h5>辩论阶段</h5>
            <div className="phase-row">
              <span className="phase-pill done">Analyst</span>
              <span className="phase-pill done">Researcher</span>
              <span className="phase-pill done">Trader</span>
              <span className="phase-pill active">Risk</span>
              <span className="phase-pill">PM</span>
            </div>
            <div className="mono muted" style={{fontSize: 10.5, marginTop: 6, letterSpacing: '0.04em'}}>
              ✓ 已 8 / 12 Agent · 当前 conservative_risk · 预计 +18s 至 portfolio_manager
            </div>
          </div>

          <div className="consensus">
            <h5 className="consensus-h">实时共识仪表</h5>
            <div className="consensus-bar"/>
            <div className="consensus-labels">
              <span>BULL 58%</span>
              <span>NEUTRAL 6%</span>
              <span>BEAR 36%</span>
            </div>
            <div className="mono muted" style={{fontSize: 10.5, marginTop: 10}}>
              主要分歧轴：<span style={{color: 'var(--text-primary)'}}>"AMD 替代曲线"</span> · <span style={{color: 'var(--text-primary)'}}>"sector 仓位上限"</span>
            </div>
          </div>

          <div className="summary-block">
            <h5>AI 实时归纳</h5>
            <ul className="summary-list">
              <li><b>共识</b>：Q1 财报真实优秀；估值未透支</li>
              <li><b>分歧</b>：未来 12 月 ASIC / ROCm 替代曲线</li>
              <li><b>盲点</b>：管理层留存计划 / 内部人持仓变化</li>
              <li><b>触发风控</b>：sector 集中度即将突破 35%</li>
            </ul>
          </div>

          <div className="challenge-panel">
            <h5>
              <Icon name="zap" size={11}/>
              <span>介入点 #2 · 插入挑战</span>
            </h5>
            <textarea className="challenge-input" placeholder="例如：bull_researcher 缺少 季节性（H1 vs H2 营收分布）维度，请重新论证…"></textarea>
            <div className="challenge-target">
              <span>注入到：</span>
              <select className="target-select">
                <option>bull_researcher · 让多头重答</option>
                <option>bear_researcher · 让空头重答</option>
                <option>fundamentals_analyst · 让财务重看</option>
                <option>所有 6 个 reviewer</option>
              </select>
            </div>
            <div className="challenge-actions">
              <Btn size="sm" icon="pause">先暂停辩论</Btn>
              <Btn size="sm" kind="primary" icon="send" kbd="⌘⇧↵" style={{marginLeft: 'auto'}}>提交挑战</Btn>
            </div>
          </div>
        </div>

        {/* RIGHT — BEAR */}
        <div className="debate-col bear">
          <div className="debate-col-head">
            <span className="side-label">▼ BEAR</span>
            <Chip tone="bear" dot>+0.69 avg conf</Chip>
            <span className="side-count">6 · {bearSide.length} 条</span>
          </div>
          <div className="bubbles">
            {bearSide.map((b, i) => (
              <div key={i} className={'bubble' + (b.streaming ? ' bubble-streaming' : '')}>
                <div className="bubble-head">
                  <div className="bubble-avatar">{b.name.split('_')[0].slice(0, 2).toUpperCase()}</div>
                  <div>
                    <div className="bubble-name mono">{b.name}</div>
                    <div className="bubble-role">{b.role}</div>
                  </div>
                  <span className="bubble-ts">{b.ts}</span>
                </div>
                <div className="bubble-body">{b.body}</div>
                <div className="bubble-meta">
                  <Verify state={b.verify}/>
                  <Chip>conf <span style={{color: 'var(--accent-strong)'}}>{(b.conf * 100).toFixed(0)}</span></Chip>
                  <Chip icon="file">{b.evidence} citations</Chip>
                </div>
                <div className="bubble-actions">
                  <button className="bubble-action">挑战</button>
                  <button className="bubble-action">让该 Agent 重答</button>
                  <button className="bubble-action">引用到决策</button>
                  <button className="bubble-action">查看原始 prompt</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

Object.assign(window, { Debate });
