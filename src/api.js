import { useCallback, useEffect, useState } from 'react';

const TOKEN_KEY = 'votera_admin_token';

// Build statis untuk GitHub Pages / Vercel memakai mock API dari snapshot demo.
export const STATIC_MOCK = import.meta.env.VITE_STATIC_MOCK === 'true';

let mockFetchPromise;
export async function rawFetch(url, options = {}) {
  if (!STATIC_MOCK) return fetch(url, options);
  mockFetchPromise ??= import('./mock/index.js').then((module) => module.mockFetch);
  const mockFetch = await mockFetchPromise;
  return mockFetch(url, options);
}

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (token) => localStorage.setItem(TOKEN_KEY, token);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

async function request(path, options = {}) {
  const { method = 'GET', body, admin = false, ...rest } = options;
  const headers = { ...(rest.headers || {}) };
  if (body !== undefined && !(body instanceof FormData)) headers['Content-Type'] = 'application/json';
  if (admin) {
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  const response = await rawFetch(`/api${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body),
    ...rest,
  });

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await response.json() : await response.text();
  if (!response.ok) throw new Error(data?.error || `Permintaan gagal (${response.status})`);
  return data;
}

export const api = {
  get: (path, options) => request(path, options),
  post: (path, body, options = {}) => request(path, { ...options, method: 'POST', body }),
  put: (path, body, options = {}) => request(path, { ...options, method: 'PUT', body }),
  delete: (path, options = {}) => request(path, { ...options, method: 'DELETE' }),
  admin: {
    get: (path) => request(path, { admin: true }),
    post: (path, body) => request(path, { method: 'POST', body, admin: true }),
    put: (path, body) => request(path, { method: 'PUT', body, admin: true }),
    delete: (path) => request(path, { method: 'DELETE', admin: true }),
  },
};

export async function uploadImage(file) {
  const form = new FormData();
  form.append('file', file);
  const result = await api.admin.post('/admin/upload', form);
  return result.url;
}

export function useFetch(path, { admin = false, enabled = true } = {}) {
  const [state, setState] = useState({ data: null, loading: enabled, error: null });
  const [tick, setTick] = useState(0);
  const reload = useCallback(() => setTick((value) => value + 1), []);

  useEffect(() => {
    if (!enabled || !path) {
      setState({ data: null, loading: false, error: null });
      return undefined;
    }
    const controller = new AbortController();
    setState((current) => ({ ...current, loading: true, error: null }));
    request(path, { admin, signal: controller.signal })
      .then((data) => setState({ data, loading: false, error: null }))
      .catch((error) => {
        if (error.name !== 'AbortError') setState({ data: null, loading: false, error });
      });
    return () => controller.abort();
  }, [path, admin, enabled, tick]);

  return { ...state, reload };
}

export const rupiah = (value) => `Rp${new Intl.NumberFormat('id-ID').format(Number(value) || 0)}`;
export const number = (value) => new Intl.NumberFormat('id-ID').format(Number(value) || 0);
export const shortNumber = (value) => {
  const amount = Number(value) || 0;
  if (amount >= 1_000_000) return `${(amount / 1_000_000).toFixed(1).replace(/\.0$/, '')}jt`;
  if (amount >= 1_000) return `${(amount / 1_000).toFixed(1).replace(/\.0$/, '')}rb`;
  return String(amount);
};
export const dateLabel = (value, options = {}) => {
  if (!value) return '-';
  return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric', ...options }).format(new Date(value));
};
export const dateTimeLabel = (value) => {
  if (!value) return '-';
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
  }).format(new Date(value));
};
export const timeAgo = (value) => {
  const diff = Math.max(0, Date.now() - new Date(value).getTime());
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return 'baru saja';
  if (minutes < 60) return `${minutes} menit lalu`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} jam lalu`;
  return dateLabel(value);
};
