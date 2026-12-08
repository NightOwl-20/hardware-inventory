import { useState, useEffect, useCallback } from 'react';

export function useLoad(api, path) {
  const [data, setData] = useState([]);
  const reload = useCallback(() => api(path).then(setData).catch(() => {}), [path]);
  useEffect(() => { reload(); }, [reload]);
  return [data, reload];
}

export function useRun(reload) {
  const [err, setErr] = useState('');
  const run = async (fn, after) => {
    setErr('');
    try { await fn(); await reload(); if (after) after(); } catch (e) { setErr(e.message); }
  };
  return [err, setErr, run];
}