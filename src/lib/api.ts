let inMemoryToken: string | null = null;

export function setAuthToken(token: string | null): void {
  inMemoryToken = token;
}

export function getAuthToken(): string | null {
  return inMemoryToken;
}

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');

function resolveApiUrl(url: string): string {
  if (API_BASE && url.startsWith('/api')) {
    return `${API_BASE}${url}`;
  }
  return url;
}

export async function apiFetch<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && options.body && typeof options.body === 'string') {
    headers.set('Content-Type', 'application/json');
  }
  if (inMemoryToken) {
    headers.set('Authorization', `Bearer ${inMemoryToken}`);
  }

  const res = await fetch(resolveApiUrl(url), { ...options, headers });
  const text = await res.text();
  const isHtml = /^\s*<!doctype|^\s*<html/i.test(text);
  let data: unknown = {};
  if (!isHtml) {
    try {
      data = text ? JSON.parse(text) : {};
    } catch {
      data = { error: text || 'Unexpected server response' };
    }
  }
  if (!res.ok) {
    const fallback = isHtml
      ? `API endpoint unreachable (${res.status}). Make sure the backend server is running or VITE_API_BASE_URL is configured.`
      : `Request failed (${res.status})`;
    const msg = (data as { error?: string })?.error || fallback;
    throw new Error(msg);
  }
  if (isHtml) {
    throw new Error(
      'API endpoint returned a web page instead of JSON. Make sure the backend server is running or VITE_API_BASE_URL is configured.'
    );
  }
  return data as T;
}

export function formatINR(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

export function formatDateTime(iso: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}
