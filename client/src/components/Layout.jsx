export default function Layout({ nav = [], view, setView, session, onLogout, children }) {
  return (
    <div className="app">
      <div className="side">
        <div className="logo small">JT3</div>
        <b>JT3 Hardware</b>
        {nav.length > 0 && <small className="navt">INVENTORY NAVIGATION</small>}
        {nav.map((n) => (
          <button key={n} className={'nav' + (view === n ? ' on' : '')} onClick={() => setView(n)}>{n}</button>
        ))}
        <div className="me">
          <div className="av" />
          {session.username.toUpperCase()}<br /><small>{session.role}</small><br />
          <button className="out" onClick={onLogout}>LOG OUT</button>
        </div>
      </div>
      <div className="main">{children}</div>
    </div>
  );
}