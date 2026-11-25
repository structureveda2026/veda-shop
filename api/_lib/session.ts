import { createHmac, timingSafeEqual } from 'node:crypto';
import { ApiError, ApiRequest } from './http.js';

/**
 * Site login session. After a mobile OTP is verified (api/auth.ts) the server hands the browser a signed token:
 *   base64url(payload) + '.' + base64url(HMAC-SHA256(payload, SESSION_SECRET))
 * Nothing is stored server-side; every API call just re-checks the signature + expiry.
 *
 * Env: SESSION_SECRET — any long random string (e.g. `openssl rand -hex 32`).
 */

export interface SessionPayload {
  /** 10-digit Indian mobile number — the account identity. */
  phone: string;
  /** gid://shopify/Customer/… when a Shopify customer exists for this number, else ''. */
  cid: string;
  email: string;
  name: string;
  /** epoch seconds */
  exp: number;
}

const SESSION_DAYS = 30;

const secret = (): string => {
  const s = process.env.SESSION_SECRET || '';
  if (s.length < 16) throw new ApiError(503, 'not_configured', 'Login is not available yet. Please try again later.');
  return s;
};

const b64u = (b: Buffer): string => b.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const sign = (data: string): string => b64u(createHmac('sha256', secret()).update(data).digest());

export function createSession(p: Omit<SessionPayload, 'exp'>): { token: string; expiresIn: number } {
  const expiresIn = SESSION_DAYS * 86400;
  const payload = b64u(Buffer.from(JSON.stringify({ ...p, exp: Math.floor(Date.now() / 1000) + expiresIn })));
  return { token: `${payload}.${sign(payload)}`, expiresIn };
}

export function readSession(req: ApiRequest): SessionPayload {
  const h = req.headers['authorization'];
  const value = Array.isArray(h) ? h[0] : h;
  const m = value?.match(/^Bearer\s+(.+)$/i);
  const unauthorized = new ApiError(401, 'unauthorized', 'Please sign in to continue.');
  if (!m) throw unauthorized;

  const [payload, sig] = m[1].trim().split('.');
  if (!payload || !sig) throw unauthorized;
  const expected = Buffer.from(sign(payload));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) throw unauthorized;

  try {
    const data = JSON.parse(Buffer.from(payload.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8')) as SessionPayload;
    if (!data.phone || !/^\d{10}$/.test(data.phone) || data.exp * 1000 < Date.now()) {
      throw new ApiError(401, 'unauthorized', 'Your session has expired. Please sign in again.');
    }
    return data;
  } catch (e) {
    if (e instanceof ApiError) throw e;
    throw unauthorized;
  }
}