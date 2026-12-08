import { useState } from 'react';
import { useLoad, useRun } from '../../hooks';
import Table from '../../components/Table';
import FormModal from '../../components/FormModal';

export default function Categories({ api }) {
  const [cats, reload] = useLoad(api, '/categories');
  const [items] = useLoad(api, '/items');
  const [err, setErr, run] = useRun(reload);
  const [name, setName] = useState(''), [sel, setSel] = useState(null), [edit, setEdit] = useState(false);
  const c = cats.find((x) => x.catId === sel);
  const need = (fn) => () => (c ? fn() : setErr('Select a category first.'));

  return (<>
    <div className="bar">
      <div><label>NEW CATEGORY</label><input value={name} onChange={(e) => setName(e.target.value)} /></div>
      <button className="gb" onClick={() => run(() => api('/categories', 'POST', { name }), () => setName(''))}>+ ADD CATEGORY</button>
    </div>
    {err && !edit && <div className="err">{err}</div>}
    <Table sel={sel} onRow={setSel} keyOf={(x) => x.catId} rows={cats}
      cols={[['CATEGORY ID', (x) => x.catId], ['CATEGORY NAME', (x) => x.name], ['ITEMS', (x) => items.filter((i) => i.category === x.name).length]]} />
    <div className="acts">
      <button className="gb big" onClick={need(() => { setErr(''); setEdit(true); })}>EDIT CATEGORY</button>
      <button className="red" onClick={need(() => window.confirm('Delete category ' + c.name + '?') &&
        run(() => api('/categories/' + c.catId, 'DELETE'), () => setSel(null)))}>DELETE CATEGORY</button>
    </div>
    {edit && c && (
      <FormModal key={c.catId} title="EDIT CATEGORY" err={err} onClose={() => setEdit(false)} initial={{ name: c.name }}
        fields={[{ k: 'name', label: 'CATEGORY NAME:' }]}
        onSave={(f) => run(() => api('/categories/' + c.catId, 'PUT', f), () => setEdit(false))} />
    )}
  </>);
}