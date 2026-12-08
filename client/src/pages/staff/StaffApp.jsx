import { useState } from 'react';
import { useLoad } from '../../hooks';
import { peso } from '../../api';
import Layout from '../../components/Layout';
import Table from '../../components/Table';
import FormModal from '../../components/FormModal';
import AccountSettings from '../admin/AccountSettings';

const PAD = [['1'], ['2'], ['3'], ['CANCEL', 'c-blue'], ['4'], ['5'], ['6'], ['DELETE', 'c-red'],
  ['7'], ['8'], ['9'], ['ENTER', 'c-green'], ['0'], ['00'], ['.'], ['000']];

function StaffPOS({ api }) {
  const [items, reload] = useLoad(api, '/items');
  const [sales, reloadSales] = useLoad(api, '/sales');
  const [cart, setCart] = useState([]);
  const [q, setQ] = useState(''), [sel, setSel] = useState(null);
  const [amount, setAmount] = useState(''), [tendered, setTendered] = useState(null);
  const [msg, setMsg] = useState(''), [err, setErr] = useState('');
  const [ret, setRet] = useState(false);

  const total = cart.reduce((s, c) => s + c.price * c.quantity, 0);
  const found = q.trim()
    ? items.filter((i) => i.status === 'AVAILABLE' && i.quantity > 0 && (i.name + i.itemId).toLowerCase().includes(q.toLowerCase())).slice(0, 6)
    : [];

  const addToCart = (it) => {
    setErr(''); setMsg('');
    const ex = cart.find((c) => c.itemId === it.itemId);
    if (ex && ex.quantity >= it.quantity) return setErr('Not enough stock for ' + it.name);
    setCart(ex
      ? cart.map((c) => (c.itemId === it.itemId ? { ...c, quantity: c.quantity + 1 } : c))
      : [...cart, { itemId: it.itemId, name: it.name, price: it.srp, quantity: 1, stock: it.quantity }]);
    setQ(''); setTendered(null);
  };
  const setQty = (id, v) => {
    const c = cart.find((x) => x.itemId === id);
    const n = Math.max(1, Math.min(Number(v) || 1, c.stock));
    setCart(cart.map((x) => (x.itemId === id ? { ...x, quantity: n } : x)));
    setTendered(null);
  };
  const removeItem = () => {
    if (!sel) return setErr('Select an item in the cart first.');
    setCart(cart.filter((c) => c.itemId !== sel)); setSel(null); setTendered(null);
  };
  const clearAll = () => { setCart([]); setAmount(''); setTendered(null); setSel(null); setErr(''); };
  const press = (k) => {
    if (k === '.' && amount.includes('.')) return;
    setAmount(amount + k); setTendered(null);
  };
  const enter = () => {
    if (!cart.length) return setErr('Cart is empty');
    if (!(Number(amount) >= total)) return setErr('Amount is less than the payment due');
    setErr(''); setTendered(Number(amount));
  };
  const act = { CANCEL: clearAll, DELETE: () => { setAmount(amount.slice(0, -1)); setTendered(null); }, ENTER: enter };

  const saveSale = async () => {
    if (tendered == null) return setErr('Enter the payment, then press ENTER first.');
    try {
      const s = await api('/sales', 'POST', { items: cart.map(({ itemId, quantity }) => ({ itemId, quantity })), payment: tendered });
      clearAll();
      setMsg(`Transaction ${s.tId} saved. Change: ${peso(s.change)}`);
      reload(); reloadSales();
    } catch (e) { setErr(e.message); }
  };

  const lines = sales.flatMap((t) => t.items.filter((i) => i.quantity - i.returnedQty > 0)
    .map((i) => ({ v: t.tId + '|' + i.itemId, t: `${t.tId} - ${i.name} (max ${i.quantity - i.returnedQty})` })));

  return (<>
    <h1 className="t">Staff Transaction</h1>
    <div className="pos">
      <div className="pos-left">
        <div className="bar">
          <div className="srch">
            <input placeholder="Search Item:" value={q} onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && found[0] && addToCart(found[0])} /> 🔍
            {found.length > 0 && (
              <div className="drop">
                {found.map((i) => <div key={i.itemId} onClick={() => addToCart(i)}>{i.name} - {peso(i.srp)} ({i.quantity} left)</div>)}
              </div>
            )}
          </div>
          <button className="gb" onClick={saveSale}>CONFIRM</button>
        </div>
        {err && !ret && <div className="err">{err}</div>}
        {msg && <div className="ok">{msg}</div>}
        <Table sel={sel} onRow={setSel} keyOf={(c) => c.itemId} rows={cart}
          cols={[['Product Name', (c) => c.name], ['Price', (c) => peso(c.price)],
            ['Quantity', (c) => <input className="qty" type="number" min="1" value={c.quantity} onChange={(e) => setQty(c.itemId, e.target.value)} />],
            ['Total', (c) => peso(c.price * c.quantity)]]} />
      </div>
      <div className="pad">
        <div className="disp">PAYMENT DUE:<b>{peso(total)}</b></div>
        <div className="disp">{amount ? 'TENDERED: ' + amount : 'Enter payment'}
          {tendered != null && <b>CHANGE: {peso(tendered - total)}</b>}</div>
        <div className="keys">
          {PAD.map(([k, cls]) => (
            <button key={k} className={'key ' + (cls || '')} onClick={() => (act[k] ? act[k]() : press(k))}>{k}</button>
          ))}
        </div>
      </div>
    </div>
    <div className="acts">
      <button className="gb big" onClick={removeItem}>REMOVE ITEM</button>
      <button className="gb big" onClick={() => { setErr(''); setRet(true); }}>RETURN ITEM</button>
    </div>
    {ret && (
      <FormModal title="RETURN ITEM" err={err} onClose={() => setRet(false)} initial={{ line: lines[0]?.v, status: 'GOOD' }}
        fields={[{ k: 'line', label: 'TRANSACTION ITEM:', options: lines }, { k: 'quantity', label: 'QUANTITY:', type: 'number' },
          { k: 'reason', label: 'REASON:' }, { k: 'status', label: 'CONDITION:', options: ['GOOD', 'DAMAGED'] }]}
        onSave={async (f) => {
          const [transactionId, itemId] = (f.line || '').split('|');
          try {
            await api('/returns', 'POST', { transactionId, itemId, quantity: f.quantity, reason: f.reason, status: f.status });
            setRet(false); setMsg('Return saved.'); reload(); reloadSales();
          } catch (e) { setErr(e.message); }
        }} />
    )}
  </>);
}

const PAGES = { TRANSACTION: StaffPOS, 'ACCOUNT SETTINGS': AccountSettings };

export default function StaffApp({ session, api, onLogout, setSession }) {
  const [view, setView] = useState('TRANSACTION');
  const Page = PAGES[view];
  return (
    <Layout nav={Object.keys(PAGES)} view={view} setView={setView} session={session} onLogout={onLogout}>
      <Page key={view} api={api} session={session} setSession={setSession} />
    </Layout>
  );
}