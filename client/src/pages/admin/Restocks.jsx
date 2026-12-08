import { useState } from 'react';
import { useLoad } from '../../hooks';
import { d } from '../../api';
import Table from '../../components/Table';

export default function Restocks({ api }) {
  const [restocks] = useLoad(api, '/restocks');
  const [q, setQ] = useState('');
  const rows = restocks.filter((r) => (r.rsId + r.itemName + r.category).toLowerCase().includes(q.toLowerCase()));

  return (<>
    <div className="bar"><div><label>SEARCH</label><input value={q} onChange={(e) => setQ(e.target.value)} /> 🔍</div></div>
    <Table keyOf={(r) => r.rsId} rows={rows}
      cols={[['RESTOCK ID', (r) => r.rsId], ['ITEM NAME', (r) => r.itemName], ['CATEGORY NAME', (r) => r.category], ['QTY BEFORE', (r) => r.before],
        ['QTY ADDED', (r) => r.added], ['PRICE', (r) => r.price.toFixed(2)], ['DATE ADDED', (r) => d(r.createdAt)]]} />
  </>);
}