import { isShopifyEnabled } from './shopify';
import type { CustomerProfile } from '../types/orders';

/**
 * Site login: mobile number + OTP (no password, no sign-up form).
 *
 * There is no registration on this site. A shopper is registered when they place their first order through
 * Shiprocket checkout (Shiprocket verifies their mobile with an OTP there). After that, the same mobile number
 * + OTP logs them in here to see their profile and order history. The OTP is sent/checked by Shiprocket via
 * /api/auth (api/auth.ts); the server answers with its own signed session token, kept below.
 *
 * (File name kept so ordersApi.ts and the rest of the app import it unchanged.)
 */

const env = ((import.meta as unknown as { env?: Record<string, string | undefined> }).env ?? {});
const AUTH_API = env.VITE_AUTH_API_URL || '/api/auth';

export const isCustomerAccountEnabled = (): boolean => isShopifyEnabled();

const TOKENS_KEY = 'vedic_ca_tokens';

export class AuthApiError extends Error {
  status: number;
  code: string;
  constructor(message: string, status: number, code = 'error') {
    super(message);
    this.name = 'AuthApiError';
    this.status = status;
    this.code = code;
  }
}

interface Tokens {
  accessToken: string;
  /** epoch ms */
  expiresAt: number;
}

const readTokens = (): Tokens | null => {
  try {
    const raw = localStorage.getItem(TOKENS_KEY);
    return raw ? (JSON.parse(raw) as Tokens) : null;
  } catch {
    return null;
  }
};

const saveTokens = (t: Tokens) => {
  try {
    localStorage.setItem(TOKENS_KEY, JSON.stringify(t));
  } catch {
    /* storage unavailable — the session just won't survive a reload */
  }
};

export const clearTokens = () => {
  try {
    localStorage.removeItem(TOKENS_KEY);
  } catch {
    /* ignore */
  }
};

/** True when a login is remembered in this browser (it may still have expired). */
export const hasStoredSession = (): boolean => Boolean(readTokens());

async function authApi<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${AUTH_API}${path}`, init);
  } catch {
    throw new AuthApiError('Could not reach the server. Check your connection and try again.', 0, 'network');
  }
  const text = await res.text();
  let json: { error?: { code?: string; message?: string } } & Record<string, unknown>;
  try {
    json = JSON.parse(text);
  } catch {
    throw new AuthApiError('Login service is not available. (Run the site with `vercel dev` or deploy it to Vercel.)', res.status || 404, 'api_unavailable');
  }
  if (!res.ok) throw new AuthApiError(json.error?.message || 'Something went wrong. Please try again.', res.status, json.error?.code || 'error');
  return json as T;
}

const post = <T>(body: Record<string, unknown>) =>
  authApi<T>('', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

/** Step 1 — Shiprocket texts a one-time code to this mobile number. Returns the challenge to send back with the code. */
export async function requestOtp(phone: string): Promise<string> {
  return (await post<{ challenge: string }>({ action: 'send-otp', phone })).challenge;
}

/** Step 2 — checks the code. Rejects with code 'not_registered' when this number has never ordered. */
export async function verifyOtp(phone: string, otp: string, challenge: string): Promise<CustomerProfile> {
  const reply = await post<{ accessToken: string; expiresIn: number; profile: CustomerProfile }>({
    action: 'verify-otp',
    phone,
    otp,
    challenge,
  });
  saveTokens({ accessToken: reply.accessToken, expiresAt: Date.now() + reply.expiresIn * 1000 });
  return reply.profile;
}

/** The session token, or null when signed out / expired. (`forceRefresh` is accepted for API compatibility — sessions don't refresh.) */
export async function getAccessToken(forceRefresh = false): Promise<string | null> {
  const tokens = readTokens();
  if (!tokens) return null;
  if (tokens.expiresAt <= Date.now() || forceRefresh) {
    if (tokens.expiresAt <= Date.now()) clearTokens();
    return tokens.expiresAt > Date.now() ? tokens.accessToken : null;
  }
  return tokens.accessToken;
}

export async function fetchProfile(token: string): Promise<CustomerProfile> {
  return (await authApi<{ profile: CustomerProfile }>('?action=profile', { headers: { Authorization: `Bearer ${token}` } })).profile;
}

export async function signOut(): Promise<void> {
  clearTokens();
}