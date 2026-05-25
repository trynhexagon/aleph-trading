// screens-decision.jsx — S6 Guardian, S7 Decision Card
const { useState: useStateDec } = React;

// ====== S6 GUARDIAN (介入点 #3) ======
function Guardian({ onNav, sessionState, sessionDispatch }) {
  const [override, setOverride] = useStateDec(false);
  const ss = sessionState || {};
  React.useEffect(() => {
    if (!ss.sessionId || !ss.backendOk || ss.guardian) return;
    API.guardianEvaluate(ss.sessionId)
      .then(v => sessionDispatch({ type: 'GUARDIAN_SET', verdict: v }))
      .catch(err => sessionDispatch({ type: 'SET_ERROR', error: 'guardian: ' + err.message }));
  }, [ss.sessionId, ss.backendOk]);
  return (
    <div className="screen">
      <PageHead crumbs={['Aleph', 'NVDA · 5/25', '风控判决']} title="guardian_agent · 综合 6 reviewer 评分"
        right={<>
          <Chip tone="accent" dot>介入点 #3 / 4</Chip>
          <Btn size="sm" icon="refresh" kind="ghost">重新评估</Btn>
        </>}/>
      <Steps current={4}/>
      <div className="scroll-area">
        <div className="page-body" style={{maxWidth: 1180}}>

          <div className="guardian-hero pass" style={{marginBottom: 16}}>
            <div className="guardian-side">
              <div>
                <div className="hero-eyebrow" style={{color: 'var(--bull)'}}>
                  <Icon name="shield" size={12}/>
                  <span>GUARDIAN · 综合判决</span>
                </div>
                <div className="guardian-verdict">PASS</div>
                <div className="guardian-score">
                  severity <b>0.42</b> <span className="muted">/ 0.60 阈值</span>
                </div>
              </div>
              <div style={{borderLeft: '1px solid var(--border-soft)', paddingLeft: 24}}>
                <div className="row" style={{gap: 10, marginBottom: 12}}>
                  <Chip tone="bull">4 PASS</Chip>
                  <Chip tone="neutral">2 WARN</Chip>
                  <Chip>0 FAIL</Chip>
                </div>
                <div className="muted" style={{fontSize: 12.5, lineHeight: 1.6, maxWidth: 460}}>
                  6 个 Reviewer 综合加权后未触发 BLOCK。<b style={{color: 'var(--text-primary)'}}>data-reviewer 与 risk-reviewer 各有一项 medium 警告</b>，建议在决策卡 footer 注明，不阻断流程。
                </div>
                <div className="row mt-12" style={{gap: 8}}>
                  <Btn icon="arrow-right" kind="success" size="lg" onClick={() => onNav('decision')}>进入决策卡审稿</Btn>
                  <Btn icon="layers" kind="ghost" size="lg" onClick={() => onNav('review')}>查看 6 评审详情</Btn>
                </div>
              </div>
            </div>
          </div>

          <div className="split-grid">
            <div>
              <div className="card mb-16">
                <div className="card-head">
                  <Icon name="sliders" size={13} style={{color: 'var(--accent-strong)'}}/>
                  <span className="card-title">加权细节 · 来自 risk-rules.yaml</span>
                  <Btn size="sm" icon="edit" style={{marginLeft: 'auto'}}>编辑规则</Btn>
                </div>
                <table className="t">
                  <thead><tr><th>Reviewer</th><th>权重</th><th>原始评分</th><th>加权贡献</th><th>状态</th></tr></thead>
                  <tbody>
                    <tr><td className="mono">thesis-reviewer</td><td className="mono">0.20</td><td className="mono">0.30</td><td className="mono">0.060</td><td><Chip tone="bull" dot>PASS</Chip></td></tr>
                    <tr><td className="mono">data-reviewer</td><td className="mono" style={{color: 'var(--accent-strong)'}}>0.30 ★</td><td className="mono" style={{color: 'var(--neutral)'}}>0.55</td><td className="mono" style={{color: 'var(--neutral)'}}>0.165</td><td><Chip tone="neutral" dot>WARN</Chip></td></tr>
                    <tr><td className="mono">bear-reviewer</td><td className="mono">0.15</td><td className="mono">0.25</td><td className="mono">0.038</td><td><Chip tone="bull" dot>PASS</Chip></td></tr>
                    <tr><td className="mono">risk-reviewer</td><td className="mono">0.20</td><td className="mono" style={{color: 'var(--neutral)'}}>0.62</td><td className="mono" style={{color: 'var(--neutral)'}}>0.124</td><td><Chip tone="neutral" dot>WARN</Chip></td></tr>
                    <tr><td className="mono">compliance-reviewer</td><td className="mono">0.10</td><td className="mono">0.10</td><td className="mono">0.010</td><td><Chip tone="bull" dot>PASS</Chip></td></tr>
                    <tr><td className="mono">meta-reviewer</td><td className="mono">0.05</td><td className="mono">0.45</td><td className="mono">0.023</td><td><Chip tone="bull" dot>PASS</Chip></td></tr>
                    <tr style={{background: 'rgba(167,139,250,0.04)'}}>
                      <td><b>聚合 severity</b></td><td/><td/>
                      <td className="mono" style={{fontSize: 14, fontWeight: 600, color: 'var(--text-primary)'}}>0.420</td>
                      <td><Chip tone="bull" dot>＜ 0.60 PASS</Chip></td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="card card-pad">
                <div className="form-label" style={{marginBottom: 8}}>
                  <Icon name="eye" size={11}/> guardian 内部推理（节选）
                </div>
                <div style={{fontSize: 12.5, lineHeight: 1.7, fontFamily: 'var(--font-mono)', color: 'var(--text-secondary)'}}>
<span style={{color: 'var(--text-muted)'}}>// guardian_agent.reason</span><br/>
data-reviewer.severity = 0.55 &gt; floor(medium=0.50)<br/>
&nbsp;&nbsp;→ 但 3 处差异均为 <span style={{color: 'var(--accent-strong)'}}>口径错位</span>，非实质数据错<br/>
&nbsp;&nbsp;→ 不达到 fail_on 触发条件<br/>
risk-reviewer.severity = 0.62 ≈ ceil(medium=0.60)<br/>
&nbsp;&nbsp;→ sector_concentration 警告需在决策卡<br/>
&nbsp;&nbsp;&nbsp;&nbsp;footer 显式声明 → <span style={{color: 'var(--bull)'}}>可降为 advisory</span><br/>
compliance.fail_on = [] (无投资建议词汇)<br/>
<span style={{color: 'var(--bull)'}}>verdict = PASS · with-advisory(2)</span>
                </div>
              </div>
            </div>

            <div>
              <div className="card">
                <div className="card-head">
                  <Icon name="flag" size={13} style={{color: 'var(--neutral)'}}/>
                  <span className="card-title">需复核但不阻断的 advisory</span>
                  <Chip tone="neutral">2 项</Chip>
                </div>
                <div style={{padding: '12px 14px'}}>
                  <div className="must-fix-row" style={{borderLeftColor: 'var(--neutral)'}}>
                    <span className="ic" style={{color: 'var(--neutral)'}}>A1</span>
                    <div className="body">
                      <div className="t">财报口径差异 3 处需在决策卡注明</div>
                      <div className="d">来源 · data-reviewer · GAAP vs Non-GAAP 混用 + FCF 日期错位</div>
                    </div>
                    <Btn size="sm" icon="check">已记录</Btn>
                  </div>
                  <div className="must-fix-row" style={{borderLeftColor: 'var(--neutral)'}}>
                    <span className="ic" style={{color: 'var(--neutral)'}}>A2</span>
                    <div className="body">
                      <div className="t">仓位调整至 ≤6%（半导体 sector 上限）</div>
                      <div className="d">来源 · risk-reviewer · 当前半导体占 31% / 上限 35%</div>
                    </div>
                    <Btn size="sm" icon="check">已采纳</Btn>
                  </div>
                </div>
              </div>

              <div className="card mt-12 card-pad" style={{background: 'rgba(239,68,68,0.04)', borderColor: 'var(--bear-border)'}}>
                <div className="form-label" style={{color: 'var(--bear)', marginBottom: 8}}>
                  <Icon name="shield" size={11}/> 紧急通道 · OVERRIDE
                </div>
                <div className="muted" style={{fontSize: 12, lineHeight: 1.55, marginBottom: 10}}>
                  当 guardian 判 BLOCK，用户可强制 override，但<b style={{color: 'var(--text-primary)'}}>必须填写理由 + 二次确认</b>。所有 override 永久落痕（不可删）。本次为 PASS，无需 override。
                </div>
                <div className="row">
                  <Btn kind="danger-ghost" size="sm" icon="zap" onClick={() => setOverride(o => !o)}>{override ? '隐藏 override' : '我仍要强制 override'}</Btn>
                  <span className="muted mono" style={{fontSize: 10, marginLeft: 'auto'}}>本月 override · <b style={{color: 'var(--text-primary)'}}>2</b> 次</span>
                </div>
                {override && (
                  <div style={{marginTop: 10}}>
                    <textarea className="challenge-input" style={{borderColor: 'var(--bear-border)', minHeight: 60}} placeholder="必填 · 至少 30 字 · 说明为何 override 此次 PASS 判决…"/>
                    <div className="row mt-8" style={{gap: 6}}>
                      <Btn size="sm" kind="ghost">取消</Btn>
                      <Btn size="sm" kind="danger-ghost" style={{marginLeft: 'auto'}}>二次确认 override</Btn>
                    </div>
                  </div>
                )}
              </div>

              <div className="card mt-12 card-pad">
                <div className="row" style={{gap: 10}}>
                  <Icon name="clock" size={14} style={{color: 'var(--text-muted)'}}/>
                  <div style={{flex: 1, fontSize: 12, color: 'var(--text-secondary)'}}>
                    guardian 判决耗时 <b className="mono" style={{color: 'var(--text-primary)'}}>1.4s</b> · LLM 调用 1 次 · 成本 <b className="mono" style={{color: 'var(--text-primary)'}}>$0.004</b>
                  </div>
                </div>
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}

// ====== S7 DECISION CARD (介入点 #4) ======
function Decision({ onNav, sessionState, sessionDispatch }) {
  const ss = sessionState || {};
  const [started, setStarted] = useStateDec(false);

  React.useEffect(() => {
    if (!ss.sessionId || !ss.backendOk || started) return;
    if (ss.decision && ss.decision.action) return;
    setStarted(true);
    sessionDispatch({ type: 'DECISION_STREAM_START' });
    const ctrl = API.decisionSynthesize(ss.sessionId, { selected_horizon: 'medium' },
      (ev, data) => {
        if (ev === 'partial') sessionDispatch({ type: 'DECISION_PARTIAL', text: data.content });
        if (ev === 'done') sessionDispatch({ type: 'DECISION_DONE', decision: data });
      },
      () => {},
      (err) => sessionDispatch({ type: 'SET_ERROR', error: 'decision SSE: ' + err.message })
    );
    return () => ctrl.abort();
  }, [ss.sessionId, ss.backendOk]);

  const onAccept = async () => {
    if (ss.sessionId && ss.backendOk && ss.decision && ss.decision.decision_id) {
      try {
        await API.decisionSubmit(ss.sessionId, { decision_id: ss.decision.decision_id, verdict: 'accepted', edited_markdown: null, reject_reason: null });
      } catch (e) { sessionDispatch({ type: 'SET_ERROR', error: 'submit: ' + e.message }); }
    }
    sessionDispatch({ type: 'DECISION_SUBMITTED', verdict: 'accepted' });
    onNav('publish');
  };

  return (
    <div className="screen">
      <PageHead crumbs={['Aleph', 'NVDA · 5/25', '决策卡审稿']} title="审稿最终决策卡"
        right={<>
          <Chip tone="accent" dot>介入点 #4 / 4</Chip>
          <Btn size="sm" icon="eye" kind="ghost">查看推理链</Btn>
          <Btn size="sm" icon="edit" kind="ghost">在 markdown 编辑</Btn>
        </>}/>
      <Steps current={5}/>

      <div className="scroll-area">
        <div className="page-body" style={{maxWidth: 1280}}>

          <div className="decision-grid">
            {/* LEFT — main decision */}
            <div>
              <div className="decision-hero buy">
                <div style={{display: 'grid', gridTemplateColumns: '1fr auto', gap: 16, alignItems: 'start'}}>
                  <div>
                    <div className="decision-eyebrow">Final · synthesized by portfolio_manager</div>
                    <div className="decision-action">BUY</div>
                    <div className="decision-ticker">NVDA · NVIDIA Corp</div>
                  </div>
                  <div style={{textAlign: 'right'}}>
                    <div className="muted mono" style={{fontSize: 11}}>basis date</div>
                    <div className="mono" style={{fontSize: 13, marginTop: 2}}>2026-05-25</div>
                    <div className="muted mono" style={{fontSize: 11, marginTop: 10}}>basis price</div>
                    <div className="mono" style={{fontSize: 18, fontWeight: 600, marginTop: 2}}>$ 904.20</div>
                  </div>
                </div>

                <div className="confidence-row">
                  <span className="conf-num">78%</span>
                  <div>
                    <div className="muted mono" style={{fontSize: 11, marginBottom: 5}}>confidence · 经 guardian 调整后</div>
                    <div className="conf-bar"><i style={{width: '78%'}}/>
                      <div className="conf-ticks">{[...Array(11)].map((_, i) => <span key={i}/>)}</div>
                    </div>
                  </div>
                </div>

                <div className="horizon-pills">
                  <span className="horizon-pill">短期 1-4w</span>
                  <span className="horizon-pill on">中期 3-9m</span>
                  <span className="horizon-pill">长期 1y+</span>
                </div>

                <div style={{marginTop: 18, display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14, paddingTop: 14, borderTop: '1px solid var(--border-subtle)'}}>
                  <div>
                    <div className="muted mono" style={{fontSize: 10.5}}>目标</div>
                    <div className="mono" style={{fontSize: 16, fontWeight: 600, color: 'var(--bull)', marginTop: 3}}>$ 1,180</div>
                    <div className="muted mono" style={{fontSize: 10, marginTop: 2}}>+30.5%</div>
                  </div>
                  <div>
                    <div className="muted mono" style={{fontSize: 10.5}}>止损</div>
                    <div className="mono" style={{fontSize: 16, fontWeight: 600, color: 'var(--bear)', marginTop: 3}}>$ 832</div>
                    <div className="muted mono" style={{fontSize: 10, marginTop: 2}}>−8.0%</div>
                  </div>
                  <div>
                    <div className="muted mono" style={{fontSize: 10.5}}>仓位</div>
                    <div className="mono" style={{fontSize: 16, fontWeight: 600, marginTop: 3}}>≤ 6%</div>
                    <div className="muted mono" style={{fontSize: 10, marginTop: 2}}>已 guardian 调整</div>
                  </div>
                  <div>
                    <div className="muted mono" style={{fontSize: 10.5}}>R / R</div>
                    <div className="mono" style={{fontSize: 16, fontWeight: 600, marginTop: 3}}>3.8 : 1</div>
                    <div className="muted mono" style={{fontSize: 10, marginTop: 2}}>good</div>
                  </div>
                </div>
              </div>

              <div className="card mt-16">
                <div className="card-head">
                  <Icon name="check" size={13} style={{color: 'var(--bull)'}}/>
                  <span className="card-title">关键论据 · TOP 5</span>
                  <span className="card-subtitle">每条可点击溯源到原始 Agent 输出 + 数据来源</span>
                </div>
                <div className="arg-list" style={{padding: '6px 16px'}}>
                  {[
                    { t: <>FY25Q1 营收 $26.04B · YoY <em>+262%</em> · data center 占比 86.8% · 经 data-reviewer ✓ 复核</>, src: 'fundamentals_analyst + data-reviewer' },
                    { t: <>Blackwell 出货爬坡<em> 领先预期 6-8 周</em> · 主要 hyperscaler 已锁定 2026 全年订单</>, src: 'bull_researcher · SemiAnalysis 5/12' },
                    { t: <>CUDA / NIM 软件订阅收入<em> 4% → 11% (2027)</em> · 转向可重复 ARR 商业模式</>, src: 'fundamentals_analyst · NVDA 10-K MD&A' },
                    { t: <>当前前向 PE <em>31.2x</em> vs 5y 均值 52x · 估值并未透支增长</>, src: 'market_analyst · Bloomberg consensus' },
                    { t: <>20D 突破 + OBV 同步创新高 · <em>机构吸筹</em>形态</>, src: 'market_analyst · yfinance OHLCV' },
                  ].map((a, i) => (
                    <div key={i} className="arg-row">
                      <span className="arg-num">{i + 1}</span>
                      <div>
                        <span className="arg-text">{a.t}</span>
                        <div className="muted mono" style={{fontSize: 10.5, marginTop: 4}}>↳ {a.src}</div>
                      </div>
                      <Btn size="sm" icon="chevRight">溯源</Btn>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* RIGHT — risks, actions, publish */}
            <div>
              <div className="risk-card">
                <div className="card-head">
                  <Icon name="shield" size={13}/>
                  <span className="card-title">风险提示 · 必读</span>
                  <Chip tone="bear">5 ITEMS</Chip>
                </div>
                {[
                  { t: 'AMD MI300X / ROCm 6 替代曲线快于预期 · 12-24 月窗口', sev: 'high' },
                  { t: 'H20 / B200 出口管制升级 · 中国区 17% 收入承压', sev: 'high' },
                  { t: 'Hyperscaler 自研 ASIC 占 capex ~35% · 趋势加速', sev: 'med' },
                  { t: 'CFO 5/14 减持 $73M · 内部人信号', sev: 'med' },
                  { t: 'Sentiment 极度多头 · 反向指标 -7.8% 中位 (3M)', sev: 'low' },
                ].map((r, i) => (
                  <div key={i} className="risk-row">
                    <span className="mono muted" style={{fontSize: 10}}>R{i + 1}</span>
                    <span>{r.t}</span>
                    <span className={'sev ' + r.sev}>{r.sev}</span>
                  </div>
                ))}
              </div>

              <div className="action-card">
                <div className="card-head">
                  <Icon name="check" size={13} style={{color: 'var(--accent-strong)'}}/>
                  <span className="card-title">可执行清单 · 跟踪触发条件</span>
                </div>
                {[
                  { t: '关注 NVDA 2026-08-21 Q2 财报（预期 $28B）', d: '2026-08-21' },
                  { t: '监控 AMD MI300X 出货量 (季度披露)', d: '2026-08-04' },
                  { t: '监控 H20 / B200 商务部草案更新', d: '滚动' },
                  { t: '若价格 < $832 · 触发止损复盘', d: 'live' },
                  { t: '若达 $1,180 · 触发减仓策略评估', d: 'live' },
                ].map((a, i) => (
                  <div key={i} className="action-row">
                    <input type="checkbox" defaultChecked={i === 0}/>
                    <span>{a.t}</span>
                    <span className="due mono">{a.d}</span>
                  </div>
                ))}
              </div>

              <div className="card mt-12 card-pad" style={{background: 'rgba(245,158,11,0.06)', borderColor: 'var(--neutral-border)'}}>
                <div className="form-label" style={{color: 'var(--neutral)', marginBottom: 6}}>
                  <Icon name="flag" size={11}/> guardian 附加声明
                </div>
                <ul className="summary-list" style={{paddingLeft: 16, fontSize: 11.5}}>
                  <li>本决策<b>仓位上限调整至 6%</b>（半导体 sector 接近 35% 上限）</li>
                  <li>财报口径差异 3 处已注明 · GAAP / Non-GAAP / FCF 日期</li>
                  <li>本研究输出<b>不构成投资建议</b> · 任何决策由用户独立承担</li>
                </ul>
              </div>

              <div className="card mt-12">
                <div className="card-head">
                  <Icon name="zap" size={13} style={{color: 'var(--accent-strong)'}}/>
                  <span className="card-title">决议</span>
                </div>
                <div style={{padding: 14, display: 'grid', gap: 8}}>
                  <Btn kind="success" size="lg" icon="check" kbd="⌘↵" onClick={onAccept}>Accept · 落 PKM 并发布</Btn>
                  <Btn kind="ghost" size="lg" icon="edit">Edit · 进入 markdown</Btn>
                  <Btn kind="danger-ghost" size="lg" icon="x">Reject · 需填写理由</Btn>
                </div>
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}

Object.assign(window, { Guardian, Decision });
