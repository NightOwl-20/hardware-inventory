import { useLoad } from '../../hooks';
import { peso } from '../../api';
import Table from '../../components/Table';

export default function Dashboard({ api }) {
  const [items] = useLoad(api, '/items');
  const [sales] = useLoad(api, '/sales');
  const [returns] = useLoad(api, '/returns');
  const low = items.filter((i) => i.quantity <= i.threshold);
  return (<>
    <div className="cards">
      <div className="cd">TOTAL ITEMS<b>{items.length}</b></div>
      <div className="cd">LOW STOCK<b>{low.length}</b></div>
      <div className="cd">TOTAL SALES<b>{peso(sales.reduce((s, t) => s + t.total, 0))}</b></div>
      <div className="cd">TRANSACTIONS<b>{sales.length}</b></div>
      <div className="cd">RETURNED ITEMS<b>{returns.length}</b></div>
      <div className="cd">STOCK VALUE<b>{peso(items.reduce((s, i) => s + i.quantity * i.capital, 0))}</b></div>
    </div>
    <h3>Low stock items</h3>
    <Table keyOf={(i) => i.itemId} rows={low} rowClass={() => 'low'}
      cols={[['ITEM ID', (i) => i.itemId], ['ITEM NAME', (i) => i.name], ['CATEGORY', (i) => i.category], ['QTY', (i) => i.quantity], ['THRESHOLD', (i) => i.threshold]]} />
  </>);
}