// screens-flow.jsx — S2 New, S3 Proposal, S5 Reviewers, S9 History, S8 Publish
const { useState: useStateFlow } = React;

// ====== S2 NEW ANALYSIS ======
function NewAnalysis({ onNav, sessionState, sessionDispatch }) {
  const [ticker, setTicker] = useStateFlow('NVDA');
  const [analysts, setAnalysts] = useStateFlow({
    market: true, news: true, fundamentals: true, social: false, macro: false,
  });
  const [depth, setDepth] = useStateFlow('standard');
  const [submitting, setSubmitting] = useStateFlow(false);
  const toggle = k => setAnalysts(a => ({ ...a, [k]: !a[k] }));

  const onCreate = async () => {
    setSubmitting(true);
    const baseDate = '2026-05-25';
    const selectedAnalysts = Object.keys(analysts).filter(k => analysts[k]);
    const payload = { ticker, base_date: baseDate, analysts: selectedAnalysts, depth, llm_provider: 'openai' };
    try {
      if (sessionState && sessionState.backendOk) {
        const resp = await API.createSession(payload);
        sessionDispatch({ type: 'CREATE', session_id: resp.session_id, ticker, base_date: baseDate });
      } else {
        // mock fallback
        sessionDispatch({ type: 'CREATE', session_id: 'mock-' + Date.now(), ticker, base_date: baseDate });
      }
      onNav('proposal');
    } catch (err) {
      sessionDispatch({ type: 'SET_ERROR', error: 'createSession 失败: ' + err.message });
      // still allow mock flow
      sessionDispatch({ type: 'CREATE', session_id: 'mock-' + Date.now(), ticker, base_date: baseDate });
      onNav('proposal');
    } finally { setSubmitting(false); }
  };

  const analystList = [
    { id: 'market',       name: 'market_analyst',       desc: '价格行为 / 技术 / 流动性' },
    { id: 'news',         name: 'news_analyst',         desc: '新闻 / 公告 / RAG 检索' },
    { id: 'fundamentals', name: 'fundamentals_analyst', desc: '财报 / 估值 / 现金流' },
    { id: 'social',       name: 'social_analyst',       desc: 'Reddit / X / 雪球情绪' },
    { id: 'macro',        name: 'macro_analyst',        desc: '宏观 / 货币 / 行业β' },
  ];
  const depthList = [
    { id: 'quick',    name: 'Quick',    detail: '1 轮 · ~ 40s · $0.03'  },
    { id: 'standard', name: 'Standard', detail: '2 轮 · ~ 90s · $0.08'  },
    { id: 'deep',     name: 'Deep',     detail: '3 轮 · ~ 3min · $0.21' },
    { id: 'custom',   name: 'Custom',   detail: '自定义节点 / cap'      },
  ];

  return (
    <div className="screen">
      <PageHead crumbs={['Aleph', '新建分析']} title="新建一个深度研究会话"
        right={<>
          <Btn icon="folder" size="sm">从模板</Btn>
          <Btn icon="refresh" size="sm">导入上次配置</Btn>
        </>}/>
      <Steps current={0}/>
      <div className="scroll-area">
        <div className="page-body" style={{maxWidth: 1080}}>
          <div className="form-grid" style={{gridTemplateColumns: '1.4fr 1fr'}}>

            <div>
              <div className="form-row">
                <div className="form-label"><Icon name="target" size={11}/> 标的代号 · 支持模糊搜索 / 自选</div>
                <input className="input input-mono" value={ticker} onChange={e => setTicker(e.target.value)} placeholder="如 NVDA · 0700.HK · BTC-USD · TLT" style={{fontSize: 22, fontWeight: 600, letterSpacing: '0.04em'}}/>
                <div className="row mt-8" style={{flexWrap: 'wrap', gap: 6}}>
                  {['NVDA', 'TSLA', 'AAPL', 'PLTR', '0700.HK', 'BTC-USD', 'SPY'].map(t => (
                    <button key={t} className={'chip ' + (t === ticker ? 'chip-accent' : '')} onClick={() => setTicker(t)} style={{cursor: 'pointer'}}>
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              <div className="form-row">
                <div className="form-label"><Icon name="clock" size={11}/> 分析基准日期</div>
                <div className="row" style={{gap: 8}}>
                  <input className="input input-mono" defaultValue="2026-05-25" style={{flex: '0 0 180px'}}/>
                  <Btn size="sm">今天</Btn>
                  <Btn size="sm">昨天</Btn>
                  <Btn size="sm">财报日</Btn>
                  <span className="muted mono" style={{marginLeft: 'auto', fontSize: 11}}>历史数据：最早 2010-01-04</span>
                </div>
              </div>

              <div className="form-row">
                <div className="form-label"><Icon name="layers" size={11}/> Analyst 组合 · 5 角色可勾选</div>
                <div className="option-grid">
                  {analystList.map(a => (
                    <div key={a.id} className={'option ' + (analysts[a.id] ? 'on' : '')} onClick={() => toggle(a.id)}>
                      <div className="check">{analysts[a.id] && <Icon name="check" size={10} stroke={2.4} style={{color: '#0e0a1f'}}/>}</div>
                      <div className="text">
                        <div className="name mono">{a.name}</div>
                        <div className="desc">{a.desc}</div>
                      </div>
                    </div>
                  ))}
                  <div className="option" style={{gridColumn: '1 / -1', justifyContent: 'center', color: 'var(--text-muted)'}}>
                    <Icon name="plus" size={12}/> 添加自定义 Analyst（YAML 注册）
                  </div>
                </div>
              </div>

              <div className="form-row">
                <div className="form-label"><Icon name="sparkles" size={11}/> 研究深度</div>
                <div className="radio-bar">
                  {depthList.map(d => (
                    <div key={d.id} className={'radio-item ' + (depth === d.id ? 'on' : '')} onClick={() => setDepth(d.id)}>
                      <div className="l">
                        {d.name}
                        {depth === d.id && <Icon name="check" size={11} stroke={2.5}/>}
                      </div>
                      <div className="d">{d.detail}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="form-row">
                <div className="form-label"><Icon name="cube" size={11}/> LLM Provider · 默认配置可用</div>
                <div className="card card-pad" style={{padding: 12}}>
                  <div className="row" style={{gap: 12}}>
                    <Chip tone="accent" dot>DEFAULT 矩阵</Chip>
                    <span className="muted mono" style={{fontSize: 11}}>analyst → claude-sonnet-4.5 · researcher → opus-4 · reviewer → mixed</span>
                    <Btn size="sm" style={{marginLeft: 'auto'}} icon="sliders">自定义</Btn>
                  </div>
                </div>
              </div>
            </div>

            {/* RIGHT panel: summary */}
            <div>
              <div className="card">
                <div className="card-head">
                  <Icon name="eye" size={13} style={{color: 'var(--accent-strong)'}}/>
                  <span className="card-title">本次会话预计</span>
                </div>
                <div style={{padding: 16}}>
                  <div className="row-between mb-12">
                    <span className="muted mono" style={{fontSize: 11}}>预计耗时</span>
                    <span className="mono" style={{fontSize: 18, fontWeight: 600}}>~ 92s</span>
                  </div>
                  <div className="row-between mb-12">
                    <span className="muted mono" style={{fontSize: 11}}>预计成本</span>
                    <span className="mono" style={{fontSize: 18, fontWeight: 600}}>$ 0.084</span>
                  </div>
                  <div className="row-between mb-12">
                    <span className="muted mono" style={{fontSize: 11}}>Agent 调用</span>
                    <span className="mono">12 辩论 + 6 评审 = <b>18</b></span>
                  </div>
                  <div className="row-between mb-12">
                    <span className="muted mono" style={{fontSize: 11}}>介入点</span>
                    <span className="mono"><b>4</b> 个（可在设置关闭 #2 #3）</span>
                  </div>
                  <hr className="div"/>
                  <div className="row-between" style={{marginBottom: 6}}>
                    <span className="muted mono" style={{fontSize: 11}}>token budget</span>
                    <span className="mono" style={{fontSize: 11}}>~ 38k in · 14k out</span>
                  </div>
                  <div className="bar" style={{width: '100%'}}><i style={{width: '42%'}}/></div>
                  <div className="muted mono" style={{fontSize: 10, marginTop: 4}}>余额 $412.20 · 可执行约 4,900 次</div>
                </div>
              </div>

              <div className="card mt-12">
                <div className="card-head">
                  <Icon name="db" size={13} style={{color: 'var(--info)'}}/>
                  <span className="card-title">数据源准备</span>
                </div>
                <div style={{padding: 10}}>
                  {[
                    ['yfinance',    'OHLCV · 14y · ✓ cached', 'ok'],
                    ['Tushare Pro', 'A 股财报 · ✓',           'ok'],
                    ['AkShare',     '新闻 · ✓',               'ok'],
                    ['SEC EDGAR',   '10-K / 10-Q · ✓',        'ok'],
                    ['xueqiu',      '中文社媒 · ◐ rate-limited', 'warn'],
                  ].map((r, i) => (
                    <div key={i} className="row-between" style={{padding: '6px 6px', fontSize: 11.5}}>
                      <span><Chip tone={r[2] === 'warn' ? 'neutral' : 'bull'} dot>{r[0]}</Chip></span>
                      <span className="muted mono" style={{fontSize: 11}}>{r[1]}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="card mt-12 card-pad" style={{background: 'var(--accent-soft)', borderColor: 'var(--accent-border)'}}>
                <div className="row" style={{gap: 10}}>
                  <Icon name="wand" size={16} style={{color: 'var(--accent-strong)'}}/>
                  <div style={{flex: 1}}>
                    <div style={{fontSize: 12, fontWeight: 600, color: 'var(--accent-strong)'}}>下一步：AI 自动撰写「投研立项卡」</div>
                    <div className="muted" style={{fontSize: 11, marginTop: 3}}>200 字定义 + 5 个第一性问题 · 你将在介入点 #1 审稿确认</div>
                  </div>
                </div>
              </div>

              <div className="row mt-16" style={{gap: 8, justifyContent: 'flex-end'}}>
                <Btn size="lg" kind="ghost">保存为模板</Btn>
                <Btn size="lg" kind="primary" icon="arrow-right" kbd="⌘↵" onClick={onCreate}>{submitting ? '创建中…' : '生成立项卡'}</Btn>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ====== S3 PROPOSAL REVIEW (介入点 #1) ======
function Proposal({ onNav, sessionState, sessionDispatch }) {
  const MOCK_QUESTIONS = [
    'NVDA 2026 增长主要驱动是 H100/Blackwell 出货还是软件订阅收入（CUDA / NIM）？两者占毛利的相对权重是多少？',
    '主要客户集中度——Top 5 hyperscalers 占订单百分比，若任一砍单 20% 的现金流影响？',
    'AMD MI300X / TPUv5 / 国产替代在 12-24 个月窗口内的替代曲线？决定 NVDA 定价权的关键变量？',
    '出口管制扩大到 H20 / B200 系列的概率分布，对中国区收入（~17%）的削减弹性？',
    '推理负载从训练向 inference-as-service 迁移后，NVDA 在云毛利分成谈判中的议价能力？',
  ];
  const MOCK_DOMAIN = `「NVDA 是否仍处于 AI 算力周期的价值捕获核心位？」本次研究聚焦三条主线：(1) Blackwell 出货爬坡是否足以对冲 H100 折旧加速；(2) CUDA / NIM 软件护城河是否被 AMD ROCm 6 与 OpenXLA 联盟实质性挑战；(3) 出口管制升级到 H20 / B200 的概率分布与对应估值削减。关键时间窗：未来 12 个月。`;

  const ss = sessionState || {};
  const [progress, setProgress] = useStateFlow(0);
  const [genStarted, setGenStarted] = useStateFlow(false);

  React.useEffect(() => {
    if (!ss.sessionId || ss.proposal || genStarted) return;
    if (!ss.backendOk) return; // mock path — skip SSE
    setGenStarted(true);
    sessionDispatch({ type: 'PROPOSAL_STREAM_START' });
    const ctrl = API.proposalGenerate(ss.sessionId,
      (ev, data) => {
        if (ev === 'generating') setProgress(data.progress || 0);
        if (ev === 'done') sessionDispatch({ type: 'PROPOSAL_DONE', proposal: data });
      },
      () => {},
      (err) => sessionDispatch({ type: 'SET_ERROR', error: 'proposal SSE 失败: ' + err.message })
    );
    return () => ctrl.abort();
  }, [ss.sessionId, ss.backendOk]);

  const proposal = ss.proposal || { domain_definition: MOCK_DOMAIN, first_principle_questions: MOCK_QUESTIONS };
  const questions = proposal.first_principle_questions || MOCK_QUESTIONS;
  const domain = proposal.domain_definition || MOCK_DOMAIN;

  const onConfirm = async () => {
    if (ss.sessionId && ss.backendOk && proposal.proposal_id) {
      try {
        await API.proposalConfirm(ss.sessionId, { proposal_id: proposal.proposal_id, approved: true, edits: null });
      } catch (e) { sessionDispatch({ type: 'SET_ERROR', error: 'confirm 失败: ' + e.message }); }
    }
    sessionDispatch({ type: 'PROPOSAL_CONFIRMED' });
    onNav('debate');
  };

  return (
    <div className="screen">
      <PageHead crumbs={['Aleph', 'NVDA · 5/25', '立项审稿']} title="审稿 AI 撰写的投研立项卡"
        right={<>
          <Chip tone="accent" dot>介入点 #1 / 4</Chip>
          <Btn size="sm" icon="refresh">完全重新生成</Btn>
        </>}/>
      <Steps current={0}/>
      <div className="scroll-area">
        <div className="page-body" style={{maxWidth: 1100}}>

          <div className="intervention">
            <div className="intervention-ic">①</div>
            <div className="intervention-text">
              <div className="intervention-l">这是第一个用户介入点 · 你应该花 30 秒阅读 AI 的立项假设，确认或修订后再进入 12-Agent 辩论</div>
              <div className="intervention-d">立项卡定义"我们到底在研究什么"，是后续辩论与评审的方向锚</div>
            </div>
            <Btn size="sm" kind="ghost">隐藏说明</Btn>
          </div>

          <div className="proposal-card">
            <div className="proposal-head">
              <span className="brand-mark" style={{width: 32, height: 32, fontSize: 18}}/>
              <div>
                <div className="proposal-ticker">NVDA · NVIDIA Corp</div>
                <div className="muted mono" style={{fontSize: 11}}>基准日 2026-05-25 · Standard 深度 · 5 Analyst</div>
              </div>
              <div style={{marginLeft: 'auto'}} className="row">
                <Chip tone="info">SEMICONDUCTORS</Chip>
                <Chip tone="info">US LARGE-CAP</Chip>
                <Chip>$ 2.94T mcap</Chip>
              </div>
            </div>

            <div className="proposal-body">
              <div className="form-label" style={{marginBottom: 10}}>
                <Icon name="edit" size={11}/> 200 字定义 · 可双击编辑
              </div>
              <p style={{whiteSpace: 'pre-wrap'}}>
                {ss.proposalStreaming && <span className="muted mono" style={{fontSize:11}}>生成中… {progress}% </span>}
                {domain}
              </p>
              <div className="row mt-8" style={{gap: 6, color: 'var(--text-muted)', fontSize: 11, fontFamily: 'var(--font-mono)'}}>
                <span>字数 187 / 200 ·</span>
                <span style={{color: 'var(--bull)'}}>✓ 通过 compliance 预检（无投资建议词汇）</span>
              </div>
            </div>

            <hr className="div" style={{margin: 0}}/>

            <div style={{padding: 18}}>
              <div className="form-label" style={{marginBottom: 4}}>
                <Icon name="zap" size={11}/> 5 个第一性问题 · 这些将驱动 Bull / Bear 双方的争论焦点
              </div>
              <div className="muted mono" style={{fontSize: 11, marginBottom: 10}}>每条可单独 接受 / 替换 / 删除 · 建议至少保留 4 条以维持辩论密度</div>

              {questions.map((q, i) => (
                <div key={i} className="q-row">
                  <span className="q-num">Q{i + 1}</span>
                  <span className="q-text">{q}</span>
                  <div className="q-actions">
                    <Btn size="sm" icon="check">接受</Btn>
                    <Btn size="sm" icon="refresh">替换</Btn>
                    <Btn size="sm" icon="x">删除</Btn>
                  </div>
                </div>
              ))}

              <div style={{borderTop: '1px dashed var(--border-soft)', paddingTop: 10, marginTop: 6}}>
                <div className="row" style={{gap: 8, color: 'var(--text-muted)'}}>
                  <Icon name="plus" size={12}/>
                  <span style={{fontSize: 12}}>添加自定义问题（建议关注：管理层 / 供应链单点 / 监管 / 季节性）</span>
                </div>
              </div>
            </div>
          </div>

          <div className="row mt-16" style={{justifyContent: 'space-between'}}>
            <div className="row" style={{gap: 8}}>
              <Btn size="lg" icon="folder">保存为模板</Btn>
              <Btn size="lg" icon="edit">在 markdown 中编辑</Btn>
            </div>
            <div className="row" style={{gap: 8}}>
              <Btn size="lg" kind="ghost">放弃这次会话</Btn>
              <Btn size="lg" kind="primary" icon="arrow-right" kbd="⌘↵" onClick={onConfirm}>修订完成 · 进入辩论</Btn>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ====== S5 REVIEWERS ======
function Reviewers({ onNav, sessionState, sessionDispatch }) {
  const ss = sessionState || {};
  const [started, setStarted] = useStateFlow(false);

  React.useEffect(() => {
    if (!ss.sessionId || !ss.backendOk || started) return;
    if (ss.reviewsStatus === 'streaming' || ss.reviewsStatus === 'done') return;
    setStarted(true);
    sessionDispatch({ type: 'REVIEWS_START' });
    const ctrl = API.reviewsStart(ss.sessionId,
      (ev, data) => {
        if (ev === 'reviewer_done') {
          sessionDispatch({ type: 'UPDATE_REVIEWER', report: data });
          if (data.zt_log) {
            data.zt_log.forEach(e => sessionDispatch({ type: 'ADD_ZT_LOG', entry: e }));
          }
        }
        if (ev === 'all_done') sessionDispatch({ type: 'REVIEWS_DONE' });
      },
      () => sessionDispatch({ type: 'REVIEWS_DONE' }),
      (err) => sessionDispatch({ type: 'SET_ERROR', error: 'reviews SSE: ' + err.message })
    );
    return () => ctrl.abort();
  }, [ss.sessionId, ss.backendOk]);

  const MOCK_REVIEWERS = [
    { id: 'thesis',     name: 'thesis-reviewer',     status: 'pass', sev: 'low',  rt: 12100, findings: [
      <><b>逻辑链完整性 4/5</b> · 三条主线均有 ≥3 条证据，但 CUDA 护城河推论缺中间假设 "ROCm 6 主流框架兼容率"。</>,
      <>未发现明显的<b> circular reasoning</b> 或自圆其说模式。</>,
    ]},
    { id: 'data',       name: 'data-reviewer',       status: 'warn', sev: 'med',  rt: 28400, findings: [
      <><b>独立重拉 FY25Q1 财报</b> · 营收声明 $26.04B vs 10-Q EDGAR <span className="mono" style={{color:'var(--neutral)'}}>$26.044B</span> · ✓ 一致</>,
      <><span className="mono" style={{color:'var(--bear)'}}>3 处差异</span> · data_center 占比、毛利率口径、TTM FCF 引用日期 → 建议复核</>,
    ], badge: 'ZERO-TRUST'},
    { id: 'bear',       name: 'bear-reviewer',       status: 'pass', sev: 'low',  rt: 18900, findings: [
      <><b>独立运行 bear 视角</b> · 与辩论 bear_researcher 完全隔离（不共享 context）</>,
      <>覆盖了原辩论缺失的 <mark>"游戏业务 vs 数据中心结构性背离"</mark> 维度</>,
    ], badge: 'INDEPENDENT'},
    { id: 'risk',       name: 'risk-reviewer',       status: 'warn', sev: 'med',  rt: 9400,  findings: [
      <><b>仓位上限触发</b> · 若按建议 8% 仓位，sector_concentration 35% 上限将被突破（半导体已 31%）</>,
      <>建议调整：<span className="mono">single_position_pct ≤ 6%</span> 或减持其他半导体仓位</>,
    ]},
    { id: 'compliance', name: 'compliance-reviewer', status: 'pass', sev: 'low',  rt: 4100,  findings: [
      <><b>合规扫描 ✓</b> · 未检出 "投资建议 / 保证收益 / 内幕信息" 等关键词</>,
      <>免责声明已嵌入决策卡 footer</>,
    ]},
    { id: 'meta',       name: 'meta-reviewer',       status: 'pass', sev: 'low',  rt: 6200,  findings: [
      <><b>植入 3 个 benchmark bug</b> · 3/3 被前置 reviewer 正确识别</>,
      <>评审本身可信度 <span className="mono" style={{color:'var(--bull)'}}>0.94</span> · 高于阈值 0.85</>,
    ]},
  ];

  // build real reviewers from backend, otherwise mock
  const backendReviewers = Object.values(ss.reviewers || {});
  const reviewers = backendReviewers.length > 0
    ? backendReviewers.map(r => ({
        id: r.reviewer_id, name: r.reviewer_id + '-reviewer',
        status: r.status, sev: r.severity > 0.5 ? 'med' : 'low',
        rt: r.runtime_ms || 0,
        findings: (r.findings || []).map((f, i) => <span key={i}>{f}</span>),
        badge: r.badge,
      }))
    : MOCK_REVIEWERS;

  const MOCK_ZT = [
    { time: '+ 00.0s', tag: 'fetch',  msg: <><b>data-reviewer</b> 重新调用 SEC EDGAR · NVDA 10-Q FY25Q1</>, t: 'fetch' },
    { time: '+ 02.3s', tag: 'fetch',  msg: <><b>data-reviewer</b> 拉取 yfinance OHLCV · 14d 滚动均价</>, t: 'fetch' },
    { time: '+ 04.8s', tag: 'ok',     msg: <>revenue <span className="mono">$26.044B</span> · 与 fundamentals_analyst 声明 <span className="mono">$26.04B</span> 一致（四舍五入容差内）</>, t: 'ok' },
    { time: '+ 07.1s', tag: 'diff',   msg: <>data_center 占比口径差异：分析师 <span className="mono">87%</span> · EDGAR 原文 <span className="mono">86.8%</span> · 差 <span className="mono">0.2pp</span></>, t: 'diff' },
    { time: '+ 09.4s', tag: 'diff',   msg: <>FCF 引用日期错位 · 分析师 引 TTM 截止 2025-04 · 实际 10-Q 截 2025-04-28</>, t: 'diff' },
    { time: '+ 11.0s', tag: 'diff',   msg: <>毛利率口径混用 GAAP vs Non-GAAP · 建议在决策卡注明</>, t: 'diff' },
    { time: '+ 13.6s', tag: 'fetch',  msg: <><b>risk-reviewer</b> 加载 risk-rules.yaml · 评估 sector_concentration</>, t: 'fetch' },
    { time: '+ 14.2s', tag: 'diff',   msg: <>当前组合半导体仓位 <span className="mono">31%</span> · 上限 <span className="mono">35%</span> · headroom <span className="mono">4pp</span></>, t: 'diff' },
    { time: '+ 17.8s', tag: 'ok',     msg: <><b>meta-reviewer</b> 植入 bug 3/3 检出 · 评审 pipeline 自检通过</>, t: 'ok' },
  ];
  const ztLog = (ss.ztLog && ss.ztLog.length > 0)
    ? ss.ztLog.map(e => ({ time: e.time, tag: e.tag, msg: e.msg, t: e.tag }))
    : MOCK_ZT;

  return (
    <div className="screen">
      <PageHead crumbs={['Aleph', 'NVDA · 5/25', 'Evaluator 评审']} title="6 个 Sub-Agent 并行独立评审"
        right={<>
          <Chip tone="accent" dot>零信任 · ZERO-TRUST</Chip>
          <Btn size="sm" icon="eye">查看全部原文</Btn>
        </>}/>
      <Steps current={3}/>

      <div className="scroll-area">
        <div className="page-body" style={{maxWidth: 1280}}>

          <div className="row-between mb-16">
            <div className="row" style={{gap: 14}}>
              <div>
                <div className="muted mono" style={{fontSize: 11}}>总耗时</div>
                <div style={{fontSize: 22, fontFamily: 'var(--font-mono)', fontWeight: 600}}>28.4<span className="muted" style={{fontSize: 12}}> s</span></div>
              </div>
              <div style={{borderLeft: '1px solid var(--border-subtle)', paddingLeft: 14}}>
                <div className="muted mono" style={{fontSize: 11}}>状态分布</div>
                <div className="row mt-8" style={{gap: 6}}>
                  <Chip tone="bull">4 PASS</Chip>
                  <Chip tone="neutral">2 WARN</Chip>
                  <Chip>0 FAIL</Chip>
                </div>
              </div>
              <div style={{borderLeft: '1px solid var(--border-subtle)', paddingLeft: 14}}>
                <div className="muted mono" style={{fontSize: 11}}>聚合 severity</div>
                <div style={{fontSize: 22, fontFamily: 'var(--font-mono)', fontWeight: 600, color: 'var(--neutral)'}}>0.42<span className="muted" style={{fontSize: 12}}> / 0.60 阈</span></div>
              </div>
              <div style={{borderLeft: '1px solid var(--border-subtle)', paddingLeft: 14}}>
                <div className="muted mono" style={{fontSize: 11}}>guardian 决策预测</div>
                <div style={{fontSize: 22, fontFamily: 'var(--font-mono)', fontWeight: 600, color: 'var(--bull)'}}>PASS</div>
              </div>
            </div>
            <Btn size="lg" kind="primary" icon="arrow-right" onClick={() => onNav('guardian')}>进入 guardian 判决</Btn>
          </div>

          <div className="reviewer-grid">
            {reviewers.map(r => (
              <div key={r.id} className={'reviewer-card ' + r.status}>
                <div className="reviewer-head">
                  <Icon name="cube" size={14} style={{color: r.status === 'pass' ? 'var(--bull)' : r.status === 'warn' ? 'var(--neutral)' : 'var(--bear)'}}/>
                  <span className="reviewer-name">{r.name}</span>
                  <span className="reviewer-status">
                    {r.status === 'pass' && <Chip tone="bull" dot>PASS</Chip>}
                    {r.status === 'warn' && <Chip tone="neutral" dot>WARN</Chip>}
                  </span>
                </div>
                {r.findings.map((f, i) => (
                  <div key={i} className="reviewer-find">{f}</div>
                ))}
                <div className="reviewer-meta">
                  <span>⏱ {(r.rt / 1000).toFixed(1)}s</span>
                  {r.badge && <Chip tone={r.id === 'data' ? 'accent' : 'info'}>{r.badge}</Chip>}
                  <span style={{marginLeft: 'auto'}}>详情 →</span>
                </div>
              </div>
            ))}
          </div>

          <div className="zero-trust-log">
            <div className="card-head">
              <Icon name="shield" size={13} style={{color: 'var(--accent-strong)'}}/>
              <span className="card-title">零信任验证日志</span>
              <span className="card-subtitle">流式更新 · data-reviewer 真实重拉数据并 diff · 这是 Aleph 与其他 AI 投研工具的核心差异</span>
              <Btn size="sm" style={{marginLeft: 'auto'}} icon="download">导出 .jsonl</Btn>
            </div>
            {ztLog.map((row, i) => (
              <div key={i} className="zt-row">
                <span className="zt-time">{row.time}</span>
                <span className={'zt-tag ' + row.t}>{row.tag}</span>
                <span className="zt-msg">{row.msg}</span>
              </div>
            ))}
          </div>

        </div>
      </div>
    </div>
  );
}

// ====== S9 HISTORY ======
function History({ onNav, sessionState, sessionDispatch }) {
  const ss = sessionState || {};
  React.useEffect(() => {
    if (!ss.sessionId || !ss.backendOk) return;
    API.getCheckpoints(ss.sessionId)
      .then(cps => sessionDispatch({ type: 'CHECKPOINTS_SET', checkpoints: cps }))
      .catch(() => {});
  }, [ss.sessionId, ss.backendOk]);

  const MOCK_CP = [
    { t: '17:24:51', title: '决策 Accept · BUY 78%',           tag: 'user', on: false },
    { t: '17:23:09', title: '介入点 #4 · 决策卡审稿',           tag: 'user' },
    { t: '17:22:47', title: 'guardian_agent PASS · 0.42',       tag: 'auto' },
    { t: '17:22:15', title: '6 Reviewer 全部完成',              tag: 'auto', on: true },
    { t: '17:21:48', title: 'data-reviewer 检出 3 处差异',      tag: 'auto' },
    { t: '17:21:02', title: '12-Agent 辩论 round 2 结束',       tag: 'auto' },
    { t: '17:20:11', title: '介入点 #2 · 用户挑战 bull_researcher', tag: 'user' },
    { t: '17:19:24', title: '12-Agent 辩论 round 1 结束',       tag: 'auto' },
    { t: '17:18:32', title: '辩论开始 · 5 Analyst 收尾',         tag: 'auto' },
    { t: '17:17:54', title: '介入点 #1 · 立项卡确认',            tag: 'user' },
    { t: '17:17:30', title: 'AI 撰写立项卡完成',                 tag: 'auto' },
    { t: '17:17:18', title: '会话创建 · NVDA · 2026-05-25',     tag: 'auto' },
  ];
  const checkpoints = (ss.checkpoints && ss.checkpoints.length > 0)
    ? ss.checkpoints.map(c => ({
        t: (c.timestamp || '').slice(11, 19) || '--:--:--',
        title: c.title || c.tag, tag: c.tag === 'auto' ? 'auto' : 'user',
        on: c.is_active,
      }))
    : MOCK_CP;

  return (
    <div className="screen">
      <PageHead crumbs={['Aleph', '历史与回放']} title="时间旅行 · NVDA · 2026-05-25 17:17 会话"
        right={<>
          <Btn icon="branch" size="sm" kind="ghost">从此 checkpoint 创建新分支</Btn>
          <Btn icon="download" size="sm" kind="ghost">导出会话包</Btn>
          <Btn icon="layers" size="sm" kind="primary">对比另一会话</Btn>
        </>}/>

      <div className="history-grid" style={{flex: 1, minHeight: 0}}>
        <div className="checkpoint-rail">
          <div className="form-label" style={{padding: '0 8px 8px'}}>
            <Icon name="clock" size={11}/> CHECKPOINTS · {checkpoints.length}
          </div>
          {checkpoints.map((c, i) => (
            <div key={i} className={'cp-item ' + (c.on ? 'on' : '')}>
              <span className="cp-bullet"/>
              <div>
                <div className="cp-time">{c.t}</div>
                <div className="cp-title">{c.title}</div>
                <span className={'cp-tag ' + c.tag}>{c.tag === 'user' ? '· 用户介入' : '· 自动'}</span>
              </div>
            </div>
          ))}
        </div>

        <div className="history-detail">
          <div className="replay-bar">
            <Btn size="sm" icon="rewind">⏮</Btn>
            <Btn size="sm" icon="play">▶ 回放</Btn>
            <Btn size="sm" icon="pause">⏸</Btn>
            <div className="scrubber"><i/></div>
            <span className="mono muted" style={{fontSize: 11}}>4 / 12 · 17:22:15</span>
            <Btn size="sm" kind="ghost" icon="branch">从此分支</Btn>
          </div>

          <div className="card">
            <div className="card-head">
              <Icon name="layers" size={13} style={{color: 'var(--accent-strong)'}}/>
              <span className="card-title">CHECKPOINT 状态快照 · 17:22:15</span>
              <Chip tone="bull" dot>READY</Chip>
              <span className="muted mono" style={{fontSize: 11, marginLeft: 'auto'}}>cp_id <span style={{color: 'var(--accent-strong)'}}>0x4f8a2b…c91</span> · parent 0x4f8a2b…c84</span>
            </div>
            <table className="t">
              <thead><tr><th>实体</th><th>计数</th><th>关键值</th><th>磁盘</th></tr></thead>
              <tbody>
                <tr><td><b className="mono">debates</b></td><td className="mono">12 消息</td><td>bull / bear · 各 6 轮</td><td className="mono muted">142 KB</td></tr>
                <tr><td><b className="mono">reviews</b></td><td className="mono">6 / 6</td><td>4 PASS · 2 WARN · severity 0.42</td><td className="mono muted">38 KB</td></tr>
                <tr><td><b className="mono">data fetches</b></td><td className="mono">17</td><td>EDGAR · yfinance · AkShare</td><td className="mono muted">4.1 MB</td></tr>
                <tr><td><b className="mono">tokens</b></td><td className="mono">52,184</td><td>in 38,201 · out 13,983</td><td className="mono muted">—</td></tr>
                <tr><td><b className="mono">cost</b></td><td className="mono">$ 0.082</td><td>5 provider 混合</td><td className="mono muted">—</td></tr>
                <tr><td><b className="mono">user actions</b></td><td className="mono">2</td><td>立项确认 · 辩论挑战 ×1</td><td className="mono muted">—</td></tr>
              </tbody>
            </table>
          </div>

          <div className="card mt-12">
            <div className="card-head">
              <Icon name="branch" size={13} style={{color: 'var(--accent-strong)'}}/>
              <span className="card-title">此 checkpoint 的派生分支</span>
              <span className="card-subtitle">从同一节点起跳的"假设性研究"</span>
            </div>
            {[
              { id: 'br-001', t: '若 risk-rules 阈值降到 0.50', dec: 'BLOCK · data-reviewer warn 升级 fail', at: '17:31', mine: true },
              { id: 'br-002', t: '若启用 macro_analyst', dec: 'BUY 81% · 时间窗 短期 → 中期', at: '18:02' },
              { id: 'br-003', t: '关闭 bear-reviewer 独立性约束', dec: 'BUY 84% · 但 meta-reviewer 0.71 ↓', at: '18:14' },
            ].map((b, i) => (
              <div key={i} style={{padding: '12px 16px', borderBottom: '1px solid var(--border-subtle)', display: 'grid', gridTemplateColumns: '120px 1fr auto auto', gap: 12, alignItems: 'center'}}>
                <span className="mono" style={{fontSize: 11, color: 'var(--accent-strong)'}}>{b.id}</span>
                <div>
                  <div style={{fontSize: 12.5}}>{b.t}</div>
                  <div className="muted mono" style={{fontSize: 11, marginTop: 2}}>{b.dec}</div>
                </div>
                <span className="muted mono" style={{fontSize: 11}}>{b.at}</span>
                <Btn size="sm" icon="arrow-right">打开</Btn>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ====== S8 PKM / Publish ======
function PKM({ onNav, sessionState, sessionDispatch }) {
  const ss = sessionState || {};
  const [published, setPublished] = useStateFlow(false);

  React.useEffect(() => {
    if (!ss.sessionId || !ss.backendOk || published) return;
    setPublished(true);
    const ctrl = API.publish(ss.sessionId, { destinations: { pkm: true, telegram: false, wechat: true, notion: true } },
      (ev, data) => {
        if (ev === 'dest_progress' || ev === 'dest_done') {
          sessionDispatch({ type: 'PUBLISH_UPDATE', destination: data.destination, status: data.status });
        }
      },
      () => {},
      (err) => sessionDispatch({ type: 'SET_ERROR', error: 'publish: ' + err.message })
    );
    return () => ctrl.abort();
  }, [ss.sessionId, ss.backendOk]);

  return (
    <div className="screen">
      <PageHead crumbs={['Aleph', '知识沉淀']} title="决策已沉淀 · ~/PKM/aleph/2026-05-25_NVDA.md"
        right={<>
          <Chip tone="bull" dot>已发布</Chip>
          <Btn size="sm" icon="download">导出 PDF</Btn>
          <Btn size="sm" icon="send">同步到 Notion</Btn>
        </>}/>

      <div className="scroll-area">
        <div className="page-body" style={{maxWidth: 1180}}>

          <div className="hero-card" style={{borderColor: 'var(--bull-border)', background: 'linear-gradient(140deg, rgba(16,185,129,0.08), transparent 60%), var(--bg-card)'}}>
            <div className="hero-eyebrow" style={{color: 'var(--bull)'}}>
              <Icon name="check" size={14} stroke={2.5}/>
              <span>决策完成 · NVDA · 2026-05-25 17:24 · ID <span className="mono">aleph_decn_0x4f8a2bc91</span></span>
            </div>
            <div className="hero-title" style={{fontSize: 26}}>
              <em>BUY · 78% confidence</em> · 时间窗 <em>中期 (3-9 月)</em>
            </div>
            <div className="hero-sub">
              基于 12 Agent 辩论 + 6 Reviewer 评审 · guardian severity 0.42 · 全过程可回放 · 6 层 memory 已落盘
            </div>
            <div className="hero-stats">
              <div className="hero-stat"><div className="v">92<span className="muted" style={{fontSize: 13}}>s</span></div><div className="l">e2e 耗时</div></div>
              <div className="hero-stat"><div className="v">$ 0.082</div><div className="l">LLM 成本</div></div>
              <div className="hero-stat"><div className="v">52k</div><div className="l">tokens</div></div>
              <div className="hero-stat"><div className="v">12 / 6</div><div className="l">辩论 / 评审</div></div>
              <div className="hero-stat"><div className="v">2 / 4</div><div className="l">用户介入</div></div>
            </div>
          </div>

          <div className="split-grid mt-16">
            <div className="card">
              <div className="card-head">
                <Icon name="send" size={13} style={{color: 'var(--accent-strong)'}}/>
                <span className="card-title">沉淀去向</span>
                <span className="card-subtitle">勾选后立即执行 · 撤销在历史可见</span>
              </div>
              <div style={{padding: '8px 4px'}}>
                {[
                  { ic: 'md', n: 'PKM · 本地 markdown', d: '~/PKM/aleph/2026-05-25_NVDA.md · ✓ 已写入 · 4.2 KB', on: true, done: true },
                  { ic: 'ZK', n: '原子卡 · Zettelkasten', d: '6 张原子卡 · 4 张已建立双链 (NVDA, 半导体, AI capex, Blackwell)', on: true, done: true },
                  { ic: 'TG', n: 'Telegram channel', d: '@aleph_alerts_bot · 推送决策摘要 + 论据 TOP 3', on: true, done: false },
                  { ic: 'WX', n: '微信公众号 markdown', d: '导出为图文模板 · 含免责声明 footer', on: true, done: false },
                  { ic: 'NO', n: 'Notion · 投研笔记 DB', d: 'workspace cb-research · 建立 NVDA 页面双链', on: true, done: false },
                  { ic: 'OB', n: 'Obsidian vault', d: '未连接', on: false, done: false },
                ].map(p => {
                  const key = p.n.toLowerCase().includes('pkm') ? 'pkm'
                    : p.n.toLowerCase().includes('telegram') ? 'telegram'
                    : p.n.toLowerCase().includes('微信') ? 'wechat'
                    : p.n.toLowerCase().includes('notion') ? 'notion'
                    : p.n.toLowerCase().includes('obsidian') ? 'obsidian'
                    : 'atoms';
                  const status = (ss.publishStatus || {})[key];
                  if (status === 'done') { p = { ...p, done: true }; }
                  else if (status === 'publishing') { p = { ...p, done: false, on: true }; }
                  return p;
                }).map((p, i) => (
                  <div key={i} className="publish-row" style={{padding: '10px 14px'}}>
                    <span className="publish-ic">{p.ic}</span>
                    <div>
                      <div className="name">{p.n}</div>
                      <div className="sub">{p.d}</div>
                    </div>
                    {p.done
                      ? <Chip tone="bull" dot>已完成</Chip>
                      : p.on ? <Chip tone="accent" dot>queued</Chip> : <Chip>未启用</Chip>}
                  </div>
                ))}
              </div>
            </div>

            <div>
              <div className="card">
                <div className="card-head">
                  <Icon name="file" size={13}/>
                  <span className="card-title">输出文件</span>
                </div>
                <table className="t">
                  <tbody>
                    <tr><td><b className="mono">decision.md</b></td><td className="mono muted">4.2 KB</td><td><Btn size="sm" icon="eye">查看</Btn></td></tr>
                    <tr><td><b className="mono">debates.jsonl</b></td><td className="mono muted">142 KB</td><td><Btn size="sm" icon="eye">查看</Btn></td></tr>
                    <tr><td><b className="mono">reviews/*.md</b></td><td className="mono muted">38 KB</td><td><Btn size="sm" icon="eye">查看</Btn></td></tr>
                    <tr><td><b className="mono">verifications.jsonl</b></td><td className="mono muted">12 KB</td><td><Btn size="sm" icon="eye">查看</Btn></td></tr>
                    <tr><td><b className="mono">graph_state.cbor</b></td><td className="mono muted">8.4 KB</td><td><Btn size="sm" icon="download"/></td></tr>
                  </tbody>
                </table>
              </div>

              <div className="card mt-12 card-pad">
                <div className="row" style={{gap: 12}}>
                  <Icon name="zap" size={16} style={{color: 'var(--accent-strong)'}}/>
                  <div style={{flex: 1}}>
                    <div style={{fontSize: 12, fontWeight: 600}}>下一步建议</div>
                    <div className="muted" style={{fontSize: 11.5, marginTop: 3, lineHeight: 1.55}}>
                      你的 NVDA 决策与 5 月 12 日 AMD 决策有 3 个共用论据
                      · 推荐运行<b style={{color: 'var(--accent-strong)'}}>跨标的对比</b>验证 sector 假设的一致性
                    </div>
                  </div>
                </div>
                <div className="row mt-12" style={{gap: 8}}>
                  <Btn kind="ghost" icon="layers">对比 AMD 5/12</Btn>
                  <Btn kind="ghost" icon="plus" onClick={() => onNav('new')}>再来一个</Btn>
                  <Btn kind="primary" icon="home" onClick={() => onNav('dashboard')}>回到仪表盘</Btn>
                </div>
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}

Object.assign(window, { NewAnalysis, Proposal, Reviewers, History, PKM });
