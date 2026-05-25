// app.jsx — main entry, routing, tweaks
const { useState: useStateApp, useEffect: useEffectApp, useRef: useRefApp } = React;

// Read URL hash to enable deep-linking to any screen
function readHash() {
  const h = (window.location.hash || '#dashboard').replace('#', '');
  return h || 'dashboard';
}

function App() {
  const [route, setRoute] = useStateApp(readHash());
  const [tweaksOn, setTweaksOn] = useStateApp(false);
  const [density, setDensity] = useStateApp('comfortable');
  const [theme, setTheme] = useStateApp('dark');
  const [showDisc, setShowDisc] = useStateApp(true);

  // global session store (real backend + mock fallback)
  const sessionStore = useSessionStore();
  const { state: sessionState, dispatch: sessionDispatch } = sessionStore;
  // expose for non-React debugging / cross-screen access
  window.__alephSession = sessionStore;

  // health probe on mount
  useEffectApp(() => {
    API.health()
      .then(() => sessionDispatch({ type: 'SET_BACKEND_OK', ok: true }))
      .catch(() => sessionDispatch({ type: 'SET_BACKEND_OK', ok: false }));
  }, []);

  useEffectApp(() => {
    const onHash = () => setRoute(readHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffectApp(() => {
    const onMsg = (e) => {
      if (!e.data) return;
      if (e.data.type === '__activate_edit_mode') setTweaksOn(true);
      if (e.data.type === '__deactivate_edit_mode') setTweaksOn(false);
    };
    window.addEventListener('message', onMsg);
    window.parent.postMessage({ type: '__edit_mode_available' }, '*');
    return () => window.removeEventListener('message', onMsg);
  }, []);

  const onNav = (id) => {
    setRoute(id);
    window.location.hash = '#' + id;
  };

  // Render content - inject sessionStore into every screen
  const ss = { sessionState, sessionDispatch };
  let content;
  switch (route) {
    case 'dashboard': content = <Dashboard onNav={onNav} {...ss}/>; break;
    case 'new':       content = <NewAnalysis onNav={onNav} {...ss}/>; break;
    case 'proposal':  content = <Proposal onNav={onNav} {...ss}/>; break;
    case 'debate':    content = <Debate onNav={onNav} {...ss}/>; break;
    case 'review':    content = <Reviewers onNav={onNav} {...ss}/>; break;
    case 'guardian':  content = <Guardian onNav={onNav} {...ss}/>; break;
    case 'decision':  content = <Decision onNav={onNav} {...ss}/>; break;
    case 'publish':   content = <PKM onNav={onNav} {...ss}/>; break;
    case 'pkm':       content = <PKM onNav={onNav} {...ss}/>; break;
    case 'history':   content = <History onNav={onNav} {...ss}/>; break;
    case 'settings':  content = <Settings/>; break;
    default:          content = <Dashboard onNav={onNav} {...ss}/>;
  }

  const titles = {
    dashboard: 'Aleph — Deep Research Workspace',
    new: 'New Analysis · Aleph',
    proposal: 'Proposal Review · Aleph',
    debate: 'NVDA · Debate Stage · Aleph',
    review: 'Reviewer Console · Aleph',
    guardian: 'Guardian Verdict · Aleph',
    decision: 'Decision Card · Aleph',
    publish: 'Publish · Aleph',
    pkm: 'PKM · Aleph',
    history: 'Time Travel · Aleph',
    settings: 'Preferences · Aleph',
  };

  return (
    <div className="app" data-density={density}>
      <TitleBar title={titles[route] || titles.dashboard}/>
      <div className="main">
        <Sidebar active={route} onNav={onNav} density={density}/>
        <div className="content">
          <BackendBanner backendOk={sessionState.backendOk} error={sessionState.error}
            onDismiss={() => sessionDispatch({ type: 'CLEAR_ERROR' })}/>
          {showDisc && <Disclaimer/>}
          {content}
        </div>
      </div>
      <StatusBar/>

      {tweaksOn && (
        <TweaksPanel
          density={density} setDensity={setDensity}
          theme={theme} setTheme={setTheme}
          showDisc={showDisc} setShowDisc={setShowDisc}
          onClose={() => {
            setTweaksOn(false);
            window.parent.postMessage({ type: '__edit_mode_dismissed' }, '*');
          }}
        />
      )}

      {/* Floating quick-nav for prototype reviewers (always visible, NOT a tweak) */}
      <QuickNav route={route} onNav={onNav}/>
    </div>
  );
}

function QuickNav({ route, onNav }) {
  const screens = [
    ['dashboard', 'S1', '仪表盘'],
    ['new', 'S2', '新建'],
    ['proposal', 'S3', '立项 #1'],
    ['debate', 'S4', '辩论 #2'],
    ['review', 'S5', '评审'],
    ['guardian', 'S6', '风控 #3'],
    ['decision', 'S7', '决策 #4'],
    ['publish', 'S8', '沉淀'],
    ['history', 'S9', '历史'],
    ['settings', 'S10', '设置'],
  ];
  return (
    <div style={{
      position: 'fixed', left: 254, bottom: 38,
      display: 'flex', gap: 4,
      background: 'rgba(15,20,36,0.92)',
      backdropFilter: 'blur(12px)',
      border: '1px solid var(--border-strong)',
      borderRadius: 8,
      padding: 4,
      zIndex: 40,
      boxShadow: '0 12px 40px -12px rgba(0,0,0,0.6)',
    }}>
      <span className="mono" style={{fontSize: 10, color: 'var(--text-muted)', padding: '4px 8px', borderRight: '1px solid var(--border-soft)', letterSpacing: '0.08em'}}>PROTOTYPE NAV</span>
      {screens.map(([id, num, label]) => (
        <button key={id}
          onClick={() => onNav(id)}
          style={{
            background: route === id ? 'var(--accent)' : 'transparent',
            color: route === id ? '#0e0a1f' : 'var(--text-secondary)',
            border: 'none',
            padding: '4px 8px',
            borderRadius: 5,
            fontSize: 10.5,
            fontFamily: 'var(--font-mono)',
            fontWeight: route === id ? 600 : 500,
            cursor: 'pointer',
            letterSpacing: '0.04em',
            whiteSpace: 'nowrap',
          }}>
          <b>{num}</b> <span style={{opacity: 0.7, marginLeft: 4}}>{label}</span>
        </button>
      ))}
    </div>
  );
}

function TweaksPanel({ density, setDensity, theme, setTheme, showDisc, setShowDisc, onClose }) {
  return (
    <div className="tw-panel">
      <div className="tw-title">
        <Icon name="sliders" size={12}/> Tweaks
        <button onClick={onClose} style={{marginLeft: 'auto', background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer'}}><Icon name="x" size={12}/></button>
      </div>
      <div className="tw-row">
        <span>密度</span>
        <div className="tw-seg">
          {['compact','comfortable','airy'].map(d => (
            <button key={d} className={density === d ? 'on' : ''} onClick={() => setDensity(d)}>{d}</button>
          ))}
        </div>
      </div>
      <div className="tw-row">
        <span>主题</span>
        <div className="tw-seg">
          {['dark','dim','light'].map(t => (
            <button key={t} className={theme === t ? 'on' : ''} onClick={() => setTheme(t)}>{t}</button>
          ))}
        </div>
      </div>
      <div className="tw-row">
        <span>免责声明</span>
        <div className="tw-seg">
          <button className={showDisc ? 'on' : ''} onClick={() => setShowDisc(true)}>显示</button>
          <button className={!showDisc ? 'on' : ''} onClick={() => setShowDisc(false)}>隐藏</button>
        </div>
      </div>
      <div className="tw-row" style={{borderBottom: 'none'}}>
        <span className="muted mono" style={{fontSize: 10}}>键盘快捷键</span>
        <span className="mono" style={{fontSize: 10, color: 'var(--text-faint)'}}>⌘N / ⌘K / ⌘↵</span>
      </div>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App/>);
