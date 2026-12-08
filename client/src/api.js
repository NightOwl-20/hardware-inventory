export const makeApi = (token, onExpired) => async (path, method = 'GET', body) => {
  const res = await fetch('/api' + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: 'Bearer ' + token }) },
    body: body && JSON.stringify(body),
  });
  const data = await res.json();
  if (res.status === 401 && token && onExpired) onExpired();
  if (!res.ok) throw new Error(data.message || 'Something went wrong');
  return data;
};

export const d = (x) => new Date(x).toLocaleString();
export const peso = (n) =>
  '₱' + Number(n).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });