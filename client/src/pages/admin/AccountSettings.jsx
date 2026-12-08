import { useState } from 'react';
import { makeApi } from '../../api';
import Users from './Users';

export default function AccountSettings({ api, session, setSession }) {
  const isAdmin = session.role === 'admin';

  // ---------- My Account ----------
  const [f, setF] = useState({
    name: session.name,
    username: session.username,
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [pw, setPw] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const save = async () => {
    setErr(''); setMsg('');
    const name = f.name.trim();
    const username = f.username.trim();
    if (name.length < 2) return setErr('Full name must be at least 2 characters.');
    if (username.length < 3) return setErr('Username must be at least 3 characters.');

    const changingPw = f.currentPassword || f.newPassword || f.confirmPassword;
    if (changingPw) {
      if (!f.currentPassword) return setErr('Enter your current password.');
      if (!f.newPassword) return setErr('Enter a new password.');
      if (f.newPassword.length < 8) return setErr('New password must be at least 8 characters.');
      if (f.newPassword !== f.confirmPassword) return setErr('New passwords do not match.');
    }

    try {
      // Only send password fields when the user is actually changing the password
      const body = { name, username };
      if (changingPw) {
        body.currentPassword = f.currentPassword;
        body.newPassword = f.newPassword;
      }
      const u = await api('/users/me', 'PUT', body);
      setSession({ ...session, name: u.name, username: u.username });
      setF({ name: u.name, username: u.username, currentPassword: '', newPassword: '', confirmPassword: '' });
      setMsg(changingPw ? 'Account and password updated.' : 'Account updated.');
    } catch (e) { setErr(e.message); }
  };

  const deleteMe = async () => {
    setErr(''); setMsg('');
    if (!pw) return setErr('Type your password to delete your account.');
    if (!window.confirm('Delete your account permanently?')) return;
    try {
      await makeApi()('/auth/delete-account', 'POST', { username: session.username, password: pw });
      setSession(null); // goes back to the login screen
    } catch (e) { setErr(e.message); }
  };

  const fields = [
    ['name', 'FULL NAME'],
    ['username', 'USERNAME'],
    ['currentPassword', 'CURRENT PASSWORD', 'password'],
    ['newPassword', 'NEW PASSWORD', 'password'],
    ['confirmPassword', 'CONFIRM NEW PASSWORD', 'password'],
  ];

  // ---------- Admin: add staff account ----------
  const empty = { name: '', username: '', password: '' };
  const [nu, setNu] = useState(empty);
  const [addMsg, setAddMsg] = useState('');
  const [addErr, setAddErr] = useState('');
  const [usersKey, setUsersKey] = useState(0); // bump to refresh the accounts table

  const addStaff = async () => {
    setAddErr(''); setAddMsg('');
    if (!nu.name.trim() || !nu.username.trim() || !nu.password) return setAddErr('Fill in all fields.');
    if (nu.name.trim().length < 2) return setAddErr('Full name must be at least 2 characters.');
    if (nu.username.trim().length < 3) return setAddErr('Username must be at least 3 characters.');
    if (nu.password.length < 8) return setAddErr('Password must be at least 8 characters.');
    try {
      await api('/users', 'POST', {
        name: nu.name.trim(),
        username: nu.username.trim(),
        password: nu.password,
        role: 'staff',
      });
      setAddMsg('Staff account "' + nu.username.trim() + '" created.');
      setNu(empty);
      setUsersKey((k) => k + 1);
    } catch (e) { setAddErr(e.message); }
  };

  const newFields = [
    ['name', 'FULL NAME', 'text'],
    ['username', 'USERNAME', 'text'],
    ['password', 'PASSWORD', 'password'],
  ];

  return (<>
    <div className="card2">
      <h2>My Account</h2>
      {fields.map(([k, label, t]) => (
        <div className="row" key={k}>
          <label>{label}:</label>
          <input type={t || 'text'} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} />
        </div>
      ))}
      <small>To change your password, fill in the current, new and confirm fields. Otherwise leave them empty.</small>
      {err && <div className="err">{err}</div>}
      {msg && <div className="ok">{msg}</div>}
      <div className="btns"><button className="gb big" onClick={save}>SAVE</button></div>

      <div className="danger">
        <b>Delete my account</b><br /><br />
        <input type="password" placeholder="Your password" value={pw} onChange={(e) => setPw(e.target.value)} />
        <button className="red" onClick={deleteMe}>DELETE MY ACCOUNT</button>
      </div>
    </div>

    {isAdmin && (<>
      <div className="card2">
        <h2>Add Staff Account</h2>
        {newFields.map(([k, label, t]) => (
          <div className="row" key={k}>
            <label>{label}:</label>
            <input type={t} value={nu[k]} onChange={(e) => setNu({ ...nu, [k]: e.target.value })} />
          </div>
        ))}
        {addErr && <div className="err">{addErr}</div>}
        {addMsg && <div className="ok">{addMsg}</div>}
        <div className="btns"><button className="gb big" onClick={addStaff}>ADD STAFF</button></div>
      </div>

      {/* Edit, delete accounts and reset passwords */}
      <Users key={usersKey} api={api} />
    </>)}
  </>);
}