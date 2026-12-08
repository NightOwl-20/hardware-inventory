import { useState } from 'react';
import { useLoad, useRun } from '../../hooks';
import { d } from '../../api';
import Table from '../../components/Table';
import FormModal from '../../components/FormModal';

export default function Inventory({ api }) {
  const [items, reload] = useLoad(api, '/items');
  const [cats] = useLoad(api, '/categories');
  const [err, setErr, run] = useRun(reload);
  const [modal, setModal] = useState(null), [sel, setSel] = useState(null);
  const [q, setQ] = useState(''), [cat, setCat] = useState('ALL'), [st, setSt] = useState('ALL');
  const names = cats.map((c) => c.name);
  const item = items.find((i) => i.itemId === sel);
  const open = (m) => { setErr(''); setModal(m); };
  const done = () => setModal(null);
  const need = (fn) => () => (item ? fn() : setErr('Select an item from the table first.'));
  const rows = items.filter((i) => (cat === 'ALL' || i.category === cat) && (st === 'ALL' || i.status === st)
    && (i.itemId + i.name).toLowerCase().includes(q.toLowerCase()));

  let m = null;
  if (modal === 'add') m = (
    <FormModal title="ADD ITEM FORM" err={err} onClose={done} initial={{ category: names[0], status: 'AVAILABLE' }}
      fields={[{ k: 'name', label: 'ITEM NAME:' }, { k: 'category', label: 'CATEGORY NAME:', options: names },
        { k: 'quantity', label: 'AVAILABLE QUANTITY:', type: 'number' }, { k: 'threshold', label: 'STOCK THRESHOLD:', type: 'number' },
        { k: 'srp', label: 'SUGGESTED RETAIL PRICE:', type: 'number' }, { k: 'capital', label: 'CAPITAL:', type: 'number' },
        { k: 'status', label: 'STATUS:', options: ['AVAILABLE', 'UNAVAILABLE'] }]}
      onSave={(f) => run(() => api('/items', 'POST', f), done)} />);
  if (modal === 'update' && item) m = (
    <FormModal title="UPDATE ITEM FORM" err={err} onClose={done} initial={{ category: '' }}
      fields={[{ k: 'name', label: 'ITEM NAME:', cur: item.name },
        { k: 'category', label: 'CATEGORY NAME:', cur: item.category, options: [{ v: '', t: '(no change)' }, ...names] },
        { k: 'threshold', label: 'STOCK THRESHOLD:', cur: item.threshold, type: 'number' },
        { k: 'srp', label: 'SRP:', cur: item.srp.toFixed(2), type: 'number' },
        { k: 'capital', label: 'CAPITAL:', cur: item.capital.toFixed(2), type: 'number' }]}
      onSave={(f) => run(() => api('/items/' + item.itemId, 'PUT', f), done)} />);
  if (modal === 'restock' && item) m = (
    <FormModal title="RESTOCK ITEM" err={err} onClose={done}
      fields={[{ k: 'quantity', label: item.name + ' (now ' + item.quantity + '):', type: 'number' }]}
      onSave={(f) => run(() => api(`/items/${item.itemId}/restock`, 'POST', f), done)} />);

  return (<>
    <div className="bar">
      <div><label>SEARCH</label><input value={q} onChange={(e) => setQ(e.target.value)} /> 🔍</div>
      <div><label>CATEGORY</label><select value={cat} onChange={(e) => setCat(e.target.value)}><option>ALL</option>{names.map((n) => <option key={n}>{n}</option>)}</select></div>
      <div><label>STATUS</label><select value={st} onChange={(e) => setSt(e.target.value)}><option>ALL</option><option>AVAILABLE</option><option>UNAVAILABLE</option></select></div>
      <button className="gb" onClick={() => { setQ(''); setCat('ALL'); setSt('ALL'); }}>RESET</button>
      <button className="gb" style={{ marginLeft: 'auto' }} onClick={() => open('add')}>+ ADD ITEM</button>
    </div>
    {err && !modal && <div className="err">{err}</div>}
    <Table sel={sel} onRow={setSel} keyOf={(i) => i.itemId} rows={rows} rowClass={(i) => (i.quantity <= i.threshold ? 'low' : '')}
      cols={[['ITEM ID', (i) => i.itemId], ['ITEM NAME', (i) => i.name], ['CATEGORY NAME', (i) => i.category], ['AVAILABLE QTY', (i) => i.quantity],
        ['THRESHOLD', (i) => i.threshold], ['SRP', (i) => i.srp.toFixed(2)], ['CAPITAL', (i) => i.capital.toFixed(2)], ['STATUS', (i) => i.status],
        ['ADDED BY', (i) => i.addedBy], ['DATE ADDED', (i) => d(i.createdAt)]]} />
    <div className="acts">
      <button className="gb big" onClick={need(() => open('restock'))}>RESTOCK</button>
      <button className="gb big" onClick={need(() => open('update'))}>UPDATE</button>
      <button className="gb big" onClick={need(() => run(() => api(`/items/${item.itemId}/status`, 'PUT',
        { status: item.status === 'AVAILABLE' ? 'UNAVAILABLE' : 'AVAILABLE' })))}>UPDATE STATUS</button>
      <button className="red" onClick={need(() => window.confirm('Delete ' + item.name + '?') &&
        run(() => api('/items/' + item.itemId, 'DELETE'), () => setSel(null)))}>DELETE</button>
      <button className="blue" onClick={() => window.print()}>🖨 Generate Inventory Report</button>
    </div>
    {m}
  </>);
}