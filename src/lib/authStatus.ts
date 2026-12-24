// Asks the login server whether it is up and which sign-in methods are switched on.
export interface AuthStatus {
  online: boolean;
  google: boolean;
}

const OFFLINE: AuthStatus = { online: false, google: false };

export const getAuthStatus = async (timeoutMs = 8_000): Promise<AuthStatus> => {
  const url = import.meta.env.VITE_SUPABASE_URL;
  const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return OFFLINE;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(`${url}/auth/v1/settings`, {
      headers: { apikey: key },
      signal: controller.signal,
    });
    if (!response.ok) return OFFLINE;
    const settings = await response.json();
    return { online: true, google: settings?.external?.google === true };
  } catch {
    return OFFLINE;
  } finally {
    clearTimeout(timer);
  }
};
