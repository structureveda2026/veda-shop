import { ApiError, ApiRequest, ApiResponse, bodyObject, noStore, sendError, siteOrigin } from './_lib/http.js';
import { adminConfigured, adminGraphQL } from './_lib/shopifyAdmin.js';
import { pickString, SR_PATHS, srConfigured, srPost } from './_lib/shiprocket.js';

/**
 * Starts a Shiprocket Checkout session. Guests can check out — no login needed; Shiprocket collects the mobile
 * number (OTP), address and payment (UPI / cards / COD) and then calls api/shiprocket-webhook.ts.
 *
 *   GET  /api/checkout                         → { enabled }
 *   POST /api/checkout { lines:[{variantId, quantity}] } → { token }   (signed Shiprocket checkout token)
 *
 * The browser only says WHICH variants + quantities. Stock / availability is re-checked against Shopify here, and
 * prices are read by Shiprocket from the store catalog, so nothing the browser sends can change what is charged.
 */

const VARIANT_GID = /^gid:\/\/shopify\/ProductVariant\/(\d+)$/;

interface Line {
  variantId: string;
  quantity: number;
}

function parseLines(raw: unknown): Line[] {
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > 40) throw new ApiError(422, 'invalid_items', 'Your cart is empty.');
  const merged = new Map<string, number>();
  for (const item of raw as { variantId?: unknown; quantity?: unknown }[]) {
    const variantId = String(item?.variantId ?? '');
    const quantity = Number(item?.quantity);
    if (!VARIANT_GID.test(variantId) || !Number.isInteger(quantity) || quantity < 1 || quantity > 50) {
      throw new ApiError(422, 'invalid_items', 'One of the items in your cart is not valid.');
    }
    merged.set(variantId, (merged.get(variantId) ?? 0) + quantity);
  }
  return [...merged].map(([variantId, quantity]) => ({ variantId, quantity }));
}

interface VariantNode {
  id: string;
  availableForSale: boolean;
  inventoryPolicy: string;
  inventoryQuantity: number | null;
  product: { title: string; status: string };
}

async function assertBuyable(lines: Line[]) {
  const data = await adminGraphQL<{ nodes: (VariantNode | null)[] }>(
    `query CheckoutVariants($ids: [ID!]!) {
       nodes(ids: $ids) { ... on ProductVariant { id availableForSale inventoryPolicy inventoryQuantity product { title status } } }
     }`,
    { ids: lines.map((l) => l.variantId) }
  );
  const byId = new Map<string, VariantNode>();
  for (const n of data.nodes) if (n?.id) byId.set(n.id, n);
  for (const l of lines) {
    const v = byId.get(l.variantId);
    const name = v?.product.title ?? 'An item in your cart';
    if (!v || v.product.status !== 'ACTIVE' || !v.availableForSale) {
      throw new ApiError(409, 'unavailable', `${name} is sold out or no longer available. Please remove it and try again.`);
    }
    if (v.inventoryPolicy === 'DENY' && v.inventoryQuantity != null && v.inventoryQuantity < l.quantity) {
      throw new ApiError(409, 'unavailable', `Only ${Math.max(0, v.inventoryQuantity)} left of ${name}. Please reduce the quantity.`);
    }
  }
}

async function createCheckoutToken(req: ApiRequest): Promise<string> {
  const lines = parseLines(bodyObject(req).lines);
  if (adminConfigured()) await assertBuyable(lines);

  const res = await srPost(SR_PATHS.token(), {
    cart_data: {
      items: lines.map((l) => ({ variant_id: (l.variantId.match(VARIANT_GID) as RegExpMatchArray)[1], quantity: l.quantity })),
    },
    // Shiprocket sends the shopper here after payment: /order-success?oid=<order id>&ost=<SUCCESS|FAILED>
    redirect_url: `${siteOrigin(req)}/order-success`,
    timestamp: new Date().toISOString(),
  });
  const token = pickString(res, 'result.token', 'data.token', 'token');
  if (!token) throw new ApiError(502, 'shiprocket_error', 'Could not start the secure checkout. Please try again.');
  return token;
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  try {
    noStore(res);

    if (req.method === 'GET') {
      res.status(200).json({ enabled: srConfigured() });
      return;
    }

    if (req.method === 'POST') {
      res.status(200).json({ token: await createCheckoutToken(req) });
      return;
    }

    res.setHeader('Allow', 'GET, POST');
    throw new ApiError(405, 'method_not_allowed', 'Method not allowed.');
  } catch (err) {
    sendError(res, err);
  }
}