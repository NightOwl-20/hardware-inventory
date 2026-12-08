import { useState } from 'react';
import { useLoad } from '../../hooks';
import { d, peso } from '../../api';
import Table from '../../components/Table';

export default function Transactions({ api }) {
  const [sales] = useLoad(api, '/sales');
  const [q, setQ] = useState(''), [sel, setSel] = useState(null), [view, setView] = useState(null), [err, setErr] = useState('');
  const rows = sales.filter((t) => (t.tId + t.processedBy).toLowerCase().includes(q.toLowerCase()));
  const t = sales.find((x) => x.tId === sel);

  return (<>
    <div className="bar"><div><label>SEARCH</label><input value={q} onChange={(e) => setQ(e.target.value)} /> 🔍</div></div>
    {err && <div className="err">{err}</div>}
    <Table sel={sel} onRow={setSel} keyOf={(x) => x.tId} rows={rows}
      cols={[['TRANSACTION ID', (x) => x.tId], ['DATE', (x) => d(x.createdAt)], ['ITEMS', (x) => x.items.length], ['TOTAL', (x) => peso(x.total)],
        ['PAYMENT', (x) => (x.payment != null ? peso(x.payment) : '-')], ['CHANGE', (x) => (x.change != null ? peso(x.change) : '-')], ['PROCESSED BY', (x) => x.processedBy]]} />
    <div className="acts"><button className="gb big" onClick={() => (t ? (setErr(''), setView(t)) : setErr('Select a transaction first.'))}>VIEW DETAILS</button></div>
    {view && (
      <div className="ov"><div className="modal" style={{ width: 'min(800px,94vw)' }}>
        <span className="x" onClick={() => setView(null)}>×</span>
        <h2>TRANSACTION DETAILS</h2>
        <Table keyOf={(i) => i.itemId} rows={view.items}
          cols={[['TRANSACTION ID', () => view.tId], ['ITEM ID', (i) => i.itemId], ['ITEM NAME', (i) => i.name], ['PRICE', (i) => i.price.toFixed(2)],
            ['QUANTITY', (i) => i.quantity], ['TOTAL', (i) => (i.price * i.quantity).toFixed(2)], ['RETURNED QTY', (i) => i.returnedQty]]} />
      </div></div>
    )}
  </>);
}