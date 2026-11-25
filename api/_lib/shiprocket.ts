import { createHmac } from 'node:crypto';
import { ApiError } from './http.js';

/**
 * Server-only Shiprocket Checkout client. Every request is signed:
 *   X-Api-Key          = your Shiprocket Checkout API key
 *   X-Api-HMAC-SHA256  = base64( HMAC-SHA256(raw request body, API secret) )
 *
 * Env (Vercel → Settings → Environment Variables, never prefixed with VITE_):
 *   SHIPROCKET_API_KEY, SHIPROCKET_API_SECRET   from Shiprocket Checkout dashboard → Settings → API
 *   SHIPROCKET_API_BASE                          default https://checkout-api.shiprocket.com
 *   SHIPROCKET_TOKEN_PATH                        default /api/v1/access-token/checkout
 *   SHIPROCKET_ORDER_DETAILS_PATH                default /api/v1/custom-platform-order/details
 *   SHIPROCKET_OTP_INITIATE_PATH                 default /api/v1/access-token/s2s-login/initiate
 *   SHIPROCKET_OTP_VERIFY_PATH                   default /api/v1/access-token/s2s-login/verify
 *
 * ⚠ The paths above are Shiprocket's headless-checkout endpoints as publicly documented/observed; confirm them
 * against the API document Shiprocket gave you at onboarding and override with the env vars if they differ.
 */

const env = process.env;

export const srConfigured = (): boolean => Boolean(env.SHIPROCKET_API_KEY && env.SHIPROCKET_API_SECRET);

const base = () => (env.SHIPROCKET_API_BASE || 'https://checkout-api.shiprocket.com').replace(/\/+$/, '');

export const SR_PATHS = {
  token: () => env.SHIPROCKET_TOKEN_PATH || '/api/v1/access-token/checkout',
  orderDetails: () => env.SHIPROCKET_ORDER_DETAILS_PATH || '/api/v1/custom-platform-order/details',
  otpInitiate: () => env.SHIPROCKET_OTP_INITIATE_PATH || '/api/v1/access-token/s2s-login/initiate',
  otpVerify: () => env.SHIPROCKET_OTP_VERIFY_PATH || '/api/v1/access-token/s2s-login/verify',
};

export const hmacBase64 = (rawBody: string | Buffer): string =>
  createHmac('sha256', env.SHIPROCKET_API_SECRET || '').update(rawBody).digest('base64');

export type Json = Record<string, unknown>;

/** Signed POST. Returns the parsed JSON body; throws ApiError(502) when Shiprocket refuses or is unreachable. */
export async function srPost(path: string, body: Json, extraHeaders: Record<string, string> = {}): Promise<Json> {
  if (!srConfigured()) throw new ApiError(503, 'not_configured', 'Checkout is not available yet. Please try again later.');
  const raw = JSON.stringify(body);
  let res: Response;
  try {
    res = await fetch(`${base()}${path}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'X-Api-Key': env.SHIPROCKET_API_KEY as string,
        'X-Api-HMAC-SHA256': hmacBase64(raw),
        ...extraHeaders,
      },
      body: raw,
    });
  } catch {
    throw new ApiError(502, 'shiprocket_unreachable', 'Could not reach the payment service. Please try again.');
  }
  const text = await res.text();
  let json: Json = {};
  try {
    json = JSON.parse(text) as Json;
  } catch {
    /* non-JSON error page */
  }
  if (!res.ok) {
    console.error('[shiprocket] HTTP', res.status, path, text.slice(0, 300));
    throw new ApiError(res.status === 400 || res.status === 422 ? 422 : 502, 'shiprocket_error', pickString(json, 'error.message', 'message', 'error', 'result.message') || 'The payment service rejected the request. Please try again.');
  }
  return json;
}

/** Reads the first non-empty value at any of the dotted paths. */
export function pick(obj: unknown, ...paths: string[]): unknown {
  for (const p of paths) {
    let cur: unknown = obj;
    for (const key of p.split('.')) {
      cur = cur && typeof cur === 'object' ? (cur as Json)[key] : undefined;
    }
    if (cur !== undefined && cur !== null && cur !== '') return cur;
  }
  return undefined;
}

export const pickString = (obj: unknown, ...paths: string[]): string => {
  const v = pick(obj, ...paths);
  return typeof v === 'string' ? v : typeof v === 'number' ? String(v) : '';
};