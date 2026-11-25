import { ApiError, ApiRequest, sleep } from './http.js';
import { readSession } from './session.js';

/**
 * Server-only Shopify access.
 *
 *  • Admin API  — reads orders / returns / refunds and performs cancel + return requests.
 *    Needs a token with: read_orders, write_orders, read_returns, write_returns, read_products,
 *    read_customers, write_customers, write_draft_orders, read_fulfillments (+ read_all_orders to see orders older than 60 days).
 *  • Who the caller is comes from our own signed session (api/_lib/session.ts), created after a mobile OTP.
 *
 * Env (set in Vercel → Project → Settings → Environment Variables, NOT prefixed with VITE_):
 *   SHOPIFY_STORE_DOMAIN          your-store.myshopify.com
 *   SHOPIFY_ADMIN_ACCESS_TOKEN    shpat_…            (a static Admin API token)
 *     — or —
 *   SHOPIFY_CLIENT_ID + SHOPIFY_CLIENT_SECRET         (Dev Dashboard app → client-credentials grant)
 *   SHOPIFY_ADMIN_API_VERSION     default 2025-10
 */

const env = process.env;

export const shopDomain = (): string =>
  (env.SHOPIFY_STORE_DOMAIN || env.VITE_SHOPIFY_STORE_DOMAIN || '').replace(/^https?:\/\//, '').replace(/\/+$/, '');

const adminVersion = () => env.SHOPIFY_ADMIN_API_VERSION || '2025-10';

export const adminConfigured = (): boolean =>
  Boolean(shopDomain() && (env.SHOPIFY_ADMIN_ACCESS_TOKEN || (env.SHOPIFY_CLIENT_ID && env.SHOPIFY_CLIENT_SECRET)));

// ---------------------------------------------------------------------------
// Admin API
// ---------------------------------------------------------------------------

let cachedToken: { value: string; expiresAt: number } | null = null;

async function adminToken(): Promise<string> {
  if (env.SHOPIFY_ADMIN_ACCESS_TOKEN) return env.SHOPIFY_ADMIN_ACCESS_TOKEN;
  if (cachedToken && cachedToken.expiresAt > Date.now() + 60_000) return cachedToken.value;

  const res = await fetch(`https://${shopDomain()}/admin/oauth/access_token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      client_id: env.SHOPIFY_CLIENT_ID,
      client_secret: env.SHOPIFY_CLIENT_SECRET,
      grant_type: 'client_credentials',
    }),
  });
  if (!res.ok) {
    console.error('[shopify] client-credentials token request failed', res.status);
    throw new ApiError(502, 'admin_auth', 'The store connection is not set up correctly. Please contact support.');
  }
  const json = (await res.json()) as { access_token: string; expires_in?: number };
  cachedToken = { value: json.access_token, expiresAt: Date.now() + (json.expires_in ?? 86_000) * 1000 };
  return cachedToken.value;
}

interface GraphQLResult<T> {
  data?: T;
  errors?: { message: string; extensions?: { code?: string } }[];
}

export async function adminGraphQL<T>(query: string, variables: Record<string, unknown> = {}): Promise<T> {
  for (let attempt = 0; attempt < 3; attempt++) {
    let res: Response;
    try {
      res = await fetch(`https://${shopDomain()}/admin/api/${adminVersion()}/graphql.json`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          'X-Shopify-Access-Token': await adminToken(),
        },
        body: JSON.stringify({ query, variables }),
      });
    } catch (e) {
      if (e instanceof ApiError) throw e;
      throw new ApiError(502, 'shopify_unreachable', 'Could not reach the store. Please try again.');
    }

    if (res.status === 429) {
      await sleep(1000 * (attempt + 1));
      continue;
    }
    if (res.status === 401 || res.status === 403) {
      console.error('[shopify] Admin API rejected the token', res.status);
      throw new ApiError(502, 'admin_auth', 'The store connection is not set up correctly. Please contact support.');
    }
    if (!res.ok) {
      console.error('[shopify] Admin API HTTP', res.status);
      throw new ApiError(502, 'shopify_error', 'The store is having trouble right now. Please try again.');
    }

    const json = (await res.json()) as GraphQLResult<T>;
    if (json.errors?.length) {
      if (json.errors.some((e) => e.extensions?.code === 'THROTTLED') && attempt < 2) {
        await sleep(1200 * (attempt + 1));
        continue;
      }
      console.error('[shopify] Admin GraphQL errors', JSON.stringify(json.errors));
      throw new ShopifyGraphQLError(json.errors.map((e) => e.message).join('; '));
    }
    return json.data as T;
  }
  throw new ApiError(503, 'throttled', 'The store is busy. Please try again in a moment.');
}

/** A top-level GraphQL error (bad field/enum for this API version, etc.) — callers may retry with a fallback. */
export class ShopifyGraphQLError extends ApiError {
  constructor(message: string) {
    super(502, 'shopify_error', 'The store could not process this request. Please try again.');
    this.detail = message;
  }
  detail: string;
}

// ---------------------------------------------------------------------------
// Caller identity (mobile-OTP session) + phone → Shopify lookups
// ---------------------------------------------------------------------------

export interface VerifiedCustomer {
  /** gid://shopify/Customer/… if a Shopify customer exists for this mobile number, else `phone:<10 digits>` */
  id: string;
  /** numeric Shopify customer id, or '' when there is none yet */
  numericId: string;
  /** may be '' — Shiprocket orders don't always carry an email */
  email: string;
  /** 10-digit mobile number */
  phone: string;
}

/** Proves the caller's identity from the signed login session (no network call). */
export async function verifyCustomer(req: ApiRequest): Promise<VerifiedCustomer> {
  const s = readSession(req);
  return {
    id: s.cid || `phone:${s.phone}`,
    numericId: s.cid ? s.cid.split('/').pop() || '' : '',
    email: (s.email || '').toLowerCase(),
    phone: s.phone,
  };
}

/** Tag every Shiprocket order carries so a customer's orders can be found by mobile number alone. */
export const phoneTag = (phone10: string): string => `sr-phone-${phone10}`;

export interface ShopperLookup {
  customerId: string;
  email: string;
  firstName: string;
  lastName: string;
}

/**
 * Has this mobile number ordered through Shiprocket checkout? (= is it a registered account)
 * A match is either a Shopify customer with that phone or at least one order tagged with the phone.
 */
export async function lookupShopper(phone10: string): Promise<ShopperLookup | null> {
  const data = await adminGraphQL<{
    customers: { nodes: { id: string; firstName?: string | null; lastName?: string | null; email?: string | null }[] };
    orders: {
      nodes: {
        email?: string | null;
        customer?: { id: string; firstName?: string | null; lastName?: string | null; email?: string | null } | null;
        shippingAddress?: { firstName?: string | null; lastName?: string | null } | null;
      }[];
    };
  }>(
    `query Shopper($c: String!, $o: String!) {
       customers(first: 1, query: $c) { nodes { id firstName lastName email } }
       orders(first: 1, sortKey: CREATED_AT, reverse: true, query: $o) {
         nodes { email customer { id firstName lastName email } shippingAddress { firstName lastName } }
       }
     }`,
    { c: `phone:+91${phone10}`, o: `tag:${phoneTag(phone10)}` }
  );
  const customer = data.customers.nodes[0] ?? data.orders.nodes[0]?.customer ?? null;
  const order = data.orders.nodes[0] ?? null;
  if (!customer && !order) return null;
  return {
    customerId: customer?.id ?? '',
    email: (customer?.email || order?.email || '').toLowerCase(),
    firstName: customer?.firstName || order?.shippingAddress?.firstName || '',
    lastName: customer?.lastName || order?.shippingAddress?.lastName || '',
  };
}