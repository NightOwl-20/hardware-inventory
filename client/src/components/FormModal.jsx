import { useState } from 'react';

export default function FormModal({ title, fields, initial = {}, onSave, onClose, err }) {
  const [f, setF] = useState(initial);
  return (
    <div className="ov"><div className="modal">
      <span className="x" onClick={onClose}>×</span>
      <h2>{title}</h2>
      {fields.map((x) => (
        <div className="row" key={x.k}>
          <label>{x.label}</label>
          {x.cur !== undefined && <span className="cur">{x.cur}</span>}
          {x.options ? (
            <select value={f[x.k] ?? ''} onChange={(e) => setF({ ...f, [x.k]: e.target.value })}>
              {x.options.map((o) => {
                const v = typeof o === 'object' ? o.v : o, t = typeof o === 'object' ? o.t : o;
                return <option key={v} value={v}>{t}</option>;
              })}
            </select>
          ) : (
            <input type={x.type || 'text'} min={x.type === 'number' ? 0 : undefined} value={f[x.k] ?? ''}
              onChange={(e) => setF({ ...f, [x.k]: e.target.value })} />
          )}
        </div>
      ))}
      {err && <div className="err">{err}</div>}
      <div className="btns">
        <button className="gb big" onClick={() => setF(initial)}>CLEAR</button>
        <button className="gb big" onClick={() => onSave(f)}>SAVE</button>
      </div>
    </div></div>
  );
}