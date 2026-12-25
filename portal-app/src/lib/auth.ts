import type { ZebSession } from './types';

export const API_BASE =
  (import.meta.env.VITE_API_BASE as string | undefined)?.replace(/\/+$/, '') ||
  'https://api.zeroeffortbooks.com';

export const AUTH_BASE =
  (import.meta.env.VITE_AUTH_BASE as string | undefined)?.replace(/\/+$/, '') ||
  'https://auth.zeroeffortbooks.com';

// Matches existing portal.html GoTrue storage key so sessions carry over seamlessly.
export const AUTH_STORAGE_KEY = 'zeb_gotrue_v1';

export function readStoredSession(): ZebSession | null {
  try {
    // Check OAuth hash callback first (#access_token=...)
    if (window.location.hash && window.location.hash.includes('access_token=')) {
      const hp = new URLSearchParams(window.location.hash.replace(/^#/, ''));
      const accessToken = hp.get('access_token');
      if (accessToken) {
        const refreshToken = hp.get('refresh_token') || undefined;
        const expiresIn = Number(hp.get('expires_in') || 3600);
        const session: ZebSession = {
          access_token: accessToken,
          refresh_token: refreshToken,
          expires_at: Math.floor(Date.now() / 1000) + expiresIn,
        };
        localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session));
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
        return session;
      }
    }
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ZebSession;
    if (!parsed || !parsed.access_token) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveStoredSession(session: ZebSession | null): void {
  try {
    if (session) {
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session));
    } else {
      localStorage.removeItem(AUTH_STORAGE_KEY);
    }
  } catch {
    // ignore storage quota / privacy mode errors
  }
}

export async function signInWithPassword(email: string, password: string): Promise<ZebSession> {
  const res = await fetch(`${AUTH_BASE}/token?grant_type=password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: email.trim(), password }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.access_token) {
    throw new Error(data.error_description || data.msg || data.error || 'Sign-in failed');
  }
  const session: ZebSession = {
    access_token: data.access_token,
    refresh_token: data.refresh_token,
    expires_at: data.expires_at,
    user: data.user ? { id: data.user.id, email: data.user.email } : undefined,
  };
  saveStoredSession(session);
  return session;
}

export function startGoogleOAuth(): void {
  const redirectTo = `${window.location.origin}${window.location.pathname}`;
  const qp = new URLSearchParams({
    provider: 'google',
    redirect_to: redirectTo,
  });
  window.location.href = `${AUTH_BASE}/authorize?${qp.toString()}`;
}

export async function signOutSession(session: ZebSession | null): Promise<void> {
  if (session?.access_token) {
    try {
      await fetch(`${AUTH_BASE}/logout`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
    } catch {
      // ignore network error on logout
    }
  }
  saveStoredSession(null);
}
