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
): Promise<T> {
  const {
    data: { session },
  } = await supabase.auth.getSession();

  const headers = new Headers(options.headers || {});
  if (session?.access_token) {
    headers.set('Authorization', `Bearer ${session.access_token}`);
  }
  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(`${API_BASE}/api${path}`, {
    ...options,
    headers,
  });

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
