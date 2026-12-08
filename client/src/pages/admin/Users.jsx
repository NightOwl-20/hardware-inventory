import { useState } from 'react';
import { useLoad, useRun } from '../../hooks';
import { d } from '../../api';
import Table from '../../components/Table';
import FormModal from '../../components/FormModal';

const ROLES = [{ v: 'staff', t: 'STAFF' }, { v: 'admin', t: 'ADMIN' }];

export default function Users({ api }) {
  const [users, reload] = useLoad(api, '/users');
  const [err, setErr, run] = useRun(reload);
  const [modal, setModal] = useState(null), [sel, setSel] = useState(null);
  const u = users.find((x) => x.id === sel);
  const open = (m) => { setErr(''); setModal(m); };
  const done = () => setModal(null);
  const need = (fn) => () => (u ? fn() : setErr('Select an account first.'));

  return (
    <div className="card2">
      <h2>Manage Accounts</h2>
      <div className="bar"><button className="gb" onClick={() => open('add')}>+ ADD ACCOUNT</button></div>
      {err && !modal && <div className="err">{err}</div>}
      <Table sel={sel} onRow={setSel} keyOf={(x) => x.id} rows={users}
        cols={[['USERNAME', (x) => x.username], ['FULL NAME', (x) => x.name], ['ROLE', (x) => x.role.toUpperCase()], ['DATE CREATED', (x) => d(x.createdAt)]]} />
      <div className="acts">
        <button className="gb big" onClick={need(() => open('edit'))}>EDIT</button>
        <button className="red" onClick={need(() => window.confirm('Delete account ' + u.username + '?') &&
          run(() => api('/users/' + u.id, 'DELETE'), () => setSel(null)))}>DELETE</button>
      </div>
      {modal === 'add' && (
        <FormModal title="ADD ACCOUNT" err={err} onClose={done} initial={{ role: 'staff' }}
          fields={[{ k: 'name', label: 'FULL NAME:' }, { k: 'username', label: 'USERNAME:' },
            { k: 'password', label: 'PASSWORD:', type: 'password' }, { k: 'role', label: 'ROLE:', options: ROLES }]}
          onSave={(f) => run(() => api('/users', 'POST', f), done)} />
      )}
      {modal === 'edit' && u && (
        <FormModal key={u.id} title="EDIT ACCOUNT" err={err} onClose={done} initial={{ name: u.name, username: u.username, role: u.role, password: '' }}
          fields={[{ k: 'name', label: 'FULL NAME:' }, { k: 'username', label: 'USERNAME:' },
            { k: 'role', label: 'ROLE:', options: ROLES }, { k: 'password', label: 'NEW PASSWORD:', type: 'password' }]}
          onSave={(f) => run(() => api('/users/' + u.id, 'PUT', f), done)} />
      )}
    </div>
  );
}