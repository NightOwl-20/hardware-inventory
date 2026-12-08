import { useState } from 'react';
import { useLoad } from '../../hooks';
import { d } from '../../api';
import Table from '../../components/Table';

export default function Returns({ api }) {
  const [returns] = useLoad(api, '/returns');
  const [q, setQ] = useState(''), [st, setSt] = useState('ALL');
  const rows = returns.filter((r) => (st === 'ALL' || r.status === st) &&
    (r.rId + r.transactionId + r.itemName).toLowerCase().includes(q.toLowerCase()));

  return (<>
    <div className="bar">
      <div><label>SEARCH</label><input value={q} onChange={(e) => setQ(e.target.value)} /> 🔍</div>
      <div><label>STATUS</label><select value={st} onChange={(e) => setSt(e.target.value)}><option>ALL</option><option>GOOD</option><option>DAMAGED</option></select></div>
      <button className="gb" onClick={() => { setQ(''); setSt('ALL'); }}>CLEAR</button>
    </div>
    <Table keyOf={(r) => r.rId} rows={rows}
      cols={[['RETURN ID', (r) => r.rId], ['TRANSACTION ID', (r) => r.transactionId], ['ITEM', (r) => r.itemName], ['QUANTITY', (r) => r.quantity],
        ['RETURNED DATE', (r) => d(r.createdAt)], ['REASON', (r) => r.reason], ['STATUS', (r) => r.status], ['PROCESSED BY', (r) => r.processedBy]]} />
  </>);
}