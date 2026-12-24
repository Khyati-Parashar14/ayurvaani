import { env } from '$env/dynamic/public';
import { supabase } from './supabase';

const API_BASE = (env.PUBLIC_API_URL || 'http://localhost:3001').replace(
  /\/$/,
  '',
);

export const apiFetch = apiRequest;

export async function apiRequest<T = any>(
  path: string,
  options: RequestInit = {},
  tokenOverride?: string,
): Promise<T> {
  let token = tokenOverride;
  if (!token) {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    token = session?.access_token;
  }

  const doFetch = async (bearer?: string) => {
    const headers = new Headers(options.headers || {});
    if (bearer && !headers.has('Authorization')) {
      headers.set('Authorization', `Bearer ${bearer}`);
    }
    if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }
    return fetch(`${API_BASE}/api${path}`, {
      ...options,
      headers,
    });
  };

  let res = await doFetch(token);

  // If a session token expired or lagged, refresh once and retry
  if (res.status === 401 && !tokenOverride) {
    const { data: refreshed } = await supabase.auth.refreshSession();
    if (refreshed.session?.access_token) {
      res = await doFetch(refreshed.session.access_token);
    }
  }

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const errBody = await res.json();
      message = errBody.message || errBody.error || message;
      if (Array.isArray(message)) message = message.join(', ');
    } catch {
      // ignore json parse error
    }
    throw new Error(message);
  }

  return res.json();
}
