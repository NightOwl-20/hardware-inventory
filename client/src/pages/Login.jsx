import { useState, useEffect } from 'react';
import { makeApi } from '../api';

export default function Login({ onLogin }) {
  const [mode, setMode] = useState('login'); // 'login' or 'signup'
  const [f, setF] = useState({ name: '', username: '', password: '' });
  const [err, setErr] = useState('');
  const api = makeApi();

  const isSignup = mode === 'signup';

  // If no users exist yet, open on the sign-up form
  useEffect(() => {
    api('/auth/status')
      .then((s) => { if (s.setup) setMode('signup'); })
      .catch(() => {});
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    setErr('');
    try {
      const data = await api(isSignup ? '/auth/register' : '/auth/login', 'POST', f);
      onLogin({ token: data.token, ...data.user });
    } catch (e) {
      setErr(e.message);
    }
  };

  const switchMode = (e) => {
    e.preventDefault();
    setErr('');
    setMode(isSignup ? 'login' : 'signup');
  };

  return (
    <div className="login">
      <form className="box" onSubmit={submit}>
        <div className="logo">JT3</div>
        <h1>JT3 Hardware</h1>

        {isSignup && (
          <input
            placeholder="Full name"
            value={f.name}
            onChange={(e) => setF({ ...f, name: e.target.value })}
            required
          />
        )}
        <input
          placeholder="Username"
          value={f.username}
          onChange={(e) => setF({ ...f, username: e.target.value })}
          required
        />
        <input
          type="password"
          placeholder="Password"
          value={f.password}
          onChange={(e) => setF({ ...f, password: e.target.value })}
          required
        />

        {err && <div className="err">{err}</div>}

        <button className="gb">{isSignup ? 'Sign up' : 'Login'}</button>

        <p>
          <a href="#" onClick={switchMode}>
            {isSignup ? 'Already have an account? Login' : 'Create account'}
          </a>
        </p>
      </form>
    </div>
  );
}