export type SessionUser = {
  id: string;
  email: string;
  profile: { displayName: string; avatarUrl: string | null } | null;
};
export type AuthSession = { accessToken: string; user: SessionUser };

let accessToken: string | null = null;
let user: SessionUser | null = null;
let refreshInFlight: Promise<AuthSession | null> | null = null;
const listeners = new Set<() => void>();

function notify() { listeners.forEach(listener => listener()); }
export function getAccessToken() { return accessToken; }
export function getSessionUser() { return user; }
export function subscribeSession(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
export function setSession(session: AuthSession) {
  accessToken = session.accessToken;
  user = session.user;
  notify();
}
export function clearSession() {
  accessToken = null;
  user = null;
  notify();
}

export function refreshSession(): Promise<AuthSession | null> {
  if (!refreshInFlight) {
    refreshInFlight = fetch("/api/bff/auth/refresh", {
      method: "POST", credentials: "same-origin", cache: "no-store",
    }).then(async response => {
      if (response.status === 401) {
        clearSession();
        return null;
      }
      if (!response.ok) throw new Error("Session refresh is temporarily unavailable");
      const session = await response.json() as AuthSession;
      if (!session.accessToken || !session.user) throw new Error("Invalid session response");
      setSession(session);
      return session;
    }).catch(() => null).finally(() => { refreshInFlight = null; });
  }
  return refreshInFlight;
}

export async function authenticatedFetch(input: RequestInfo | URL, init: RequestInit = {}, token?: string | null) {
  const current = token ?? accessToken;
  const send = (bearer: string | null) => fetch(input, {
    ...init,
    headers: {
      ...init.headers,
      ...(bearer ? { Authorization: `Bearer ${bearer}` } : {}),
    },
    cache: init.cache ?? "no-store",
  });

  let response = await send(current);
  if (response.status !== 401) return response;
  const refreshed = await refreshSession();
  if (!refreshed) return response;
  response = await send(refreshed.accessToken);
  return response;
}
