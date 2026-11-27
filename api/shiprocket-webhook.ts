import { timingSafeEqual } from 'node:crypto';
import { ApiError, ApiRequest, ApiResponse, header, noStore, sendError } from './_lib/http.js';
import { adminConfigured, adminGraphQL, lookupShopper, phoneTag } from './_lib/shopifyAdmin.js';
import { hmacBase64, Json, pick, pickString, SR_PATHS, srConfigured, srPost } from './_lib/shiprocket.js';

/**
 * Shiprocket → this site: "an order was placed". Set this URL as the Order webhook in the Shiprocket Checkout
 * dashboard:  https://<your-site>/api/shiprocket-webhook
 *
 * What it does (idempotent — Shiprocket may retry):
 *   1. checks the HMAC signature on the raw body,
 *   2. re-reads the order from Shiprocket with a signed call (the webhook body is never trusted for contents),
 *   3. creates the matching Shopify order (tagged `shiprocket`, `sr-order-<id>`, `sr-phone-<mobile>`), attached to a
 *      Shopify customer for that mobile number — that is what makes "My Orders" and the OTP login work on the site.
 *
 * Set SHIPROCKET_CREATE_SHOPIFY_ORDER=false if the Shiprocket Checkout *Shopify app* is installed and already
 * creates the Shopify orders itself (otherwise you would get every order twice).
 */

export const config = { api: { bodyParser: false } };

async function rawBody(req: ApiRequest): Promise<string> {
  const b = req.body;
  if (typeof b === 'string') return b;
  if (Buffer.isBuffer(b)) return b.toString('utf8');
  if (b && typeof b === 'object') return JSON.stringify(b); // platform already parsed it — best effort
  const chunks: Buffer[] = [];
  for await (const c of req as unknown as AsyncIterable<Buffer | string>) chunks.push(Buffer.from(c));
  return Buffer.concat(chunks).toString('utf8');
}

const sameText = (x: string, y: string): boolean => {
  const a = Buffer.from(x);
  const b = Buffer.from(y);
  return a.length === b.length && timingSafeEqual(a, b);
};

/**
 * The call is accepted when EITHER Shiprocket's HMAC signature header is valid, OR the request carries the shared
 * token we set in the Shiprocket webhook "Headers" box (header `x-webhook-token`, value = WEBHOOK_TOKEN env var).
 * Either way the body is never trusted for order contents: the order is re-read from Shiprocket with a signed call.
 */
function signatureOk(raw: string, req: ApiRequest): boolean {
  const given = header(req, 'x-api-hmac-sha256');
  if (given && sameText(given, hmacBase64(raw))) return true;
  const token = process.env.WEBHOOK_TOKEN || '';
  const sent = header(req, 'x-webhook-token');
  return token.length >= 16 && Boolean(sent) && sameText(sent as string, token);
}

const asArray = (v: unknown): Json[] => (Array.isArray(v) ? (v as Json[]) : []);
const num = (v: unknown): number => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};
const clean = (v: unknown, max: number): string => String(v ?? '').replace(/[\r\n\t]+/g, ' ').trim().slice(0, max);

interface SrOrder {
  id: string;
  lines: { variantId: string; quantity: number }[];
  phone: string;
  email: string;
  firstName: string;
  lastName: string;
  address: { address1: string; address2: string; city: string; province: string; zip: string };
  cod: boolean;
  total: number;
  shipping: number;
  ok: boolean;
}

/** Shiprocket's order-details response → one flat shape. Tolerant of the field spellings Shiprocket uses. */
function normalise(orderId: string, raw: Json): SrOrder {
  const d = (pick(raw, 'result', 'data') as Json) || raw;
  const a = (pick(d, 'shipping_address', 'shippingAddress', 'address') as Json) || {};

  const items = asArray(pick(d, 'cart_data.items', 'items', 'line_items', 'products'));
  const lines = items
    .map((i) => ({
      variantId: pickString(i, 'variant_id', 'variantId', 'id').replace(/^gid:\/\/shopify\/ProductVariant\//, ''),
      quantity: Math.max(1, Math.floor(num(pick(i, 'quantity', 'qty')) || 1)),
    }))
    .filter((l) => /^\d+$/.test(l.variantId))
    .map((l) => ({ variantId: `gid://shopify/ProductVariant/${l.variantId}`, quantity: l.quantity }));

  let phone = pickString(d, 'phone', 'mobile', 'customer.phone', 'phone_number') || pickString(a, 'phone');
  phone = phone.replace(/\D/g, '').slice(-10);

  const fullName = pickString(a, 'name') || pickString(d, 'customer.name', 'name');
  const [fallbackFirst, ...fallbackRest] = fullName.split(/\s+/).filter(Boolean);

  const payment = (pickString(d, 'payment_type', 'payment_method', 'paymentType', 'payment_mode') || '').toUpperCase();
  const status = (pickString(d, 'status', 'order_status') || '').toUpperCase();

  return {
    id: orderId,
    lines,
    phone,
    email: pickString(d, 'email', 'customer.email') || pickString(a, 'email'),
    firstName: pickString(a, 'first_name', 'firstName') || fallbackFirst || 'Customer',
    lastName: pickString(a, 'last_name', 'lastName') || fallbackRest.join(' '),
    address: {
      address1: pickString(a, 'address1', 'line1', 'address', 'address_line_1'),
      address2: pickString(a, 'address2', 'line2', 'address_line_2'),
      city: pickString(a, 'city'),
      province: pickString(a, 'state', 'province'),
      zip: pickString(a, 'pincode', 'zip', 'postal_code').replace(/\s/g, ''),
    },
    cod: /COD|CASH/.test(payment),
    total: num(pick(d, 'total_amount_payable', 'total_amount', 'total', 'amount')),
    shipping: num(pick(d, 'shipping_charges', 'shipping_charge', 'shipping_fee', 'shipping')),
    ok: !/FAIL|CANCEL|ABANDON/.test(status),
  };
}

async function alreadySynced(orderId: string): Promise<boolean> {
  const data = await adminGraphQL<{ orders: { nodes: { id: string }[] } }>(
    `query Dup($q: String!) { orders(first: 1, query: $q) { nodes { id } } }`,
    { q: `tag:sr-order-${orderId.replace(/[^\w-]/g, '')}` }
  );
  return data.orders.nodes.length > 0;
}

async function ensureCustomerId(o: SrOrder): Promise<string> {
  const found = await lookupShopper(o.phone);
  if (found?.customerId) return found.customerId;

  const attempt = async (withEmail: boolean) =>
    adminGraphQL<{ customerCreate: { customer?: { id: string } | null; userErrors?: { message: string }[] } }>(
      `mutation NewCustomer($input: CustomerInput!) {
         customerCreate(input: $input) { customer { id } userErrors { field message } }
       }`,
      {
        input: {
          phone: `+91${o.phone}`,
          firstName: o.firstName,
          lastName: o.lastName || undefined,
          ...(withEmail && o.email ? { email: o.email } : {}),
          tags: ['shiprocket'],
        },
      }
    );
  try {
    let r = await attempt(true);
    if (!r.customerCreate.customer && o.email) r = await attempt(false); // e.g. email already belongs to another customer
    return r.customerCreate.customer?.id ?? '';
  } catch {
    return ''; // the order is still tagged with the phone, so the shopper can still see it
  }
}

async function createShopifyOrder(o: SrOrder): Promise<void> {
  const prices = await adminGraphQL<{ nodes: ({ id: string; price: string } | null)[] }>(
    `query P($ids: [ID!]!) { nodes(ids: $ids) { ... on ProductVariant { id price } } }`,
    { ids: o.lines.map((l) => l.variantId) }
  );
  const priceOf = new Map(prices.nodes.filter(Boolean).map((n) => [n!.id, Number(n!.price)]));
  const itemsTotal = o.lines.reduce((s, l) => s + (priceOf.get(l.variantId) ?? 0) * l.quantity, 0);

  // Make the Shopify order add up to what the shopper actually paid on Shiprocket (discounts, COD fee, shipping).
  let shipping = o.shipping;
  let discount = 0;
  if (o.total > 0) {
    const diff = itemsTotal + shipping - o.total;
    if (diff > 0) discount = diff;
    else shipping -= diff;
  }

  const customerId = await ensureCustomerId(o);
  const mailing = {
    firstName: o.firstName,
    lastName: o.lastName || undefined,
    address1: o.address.address1,
    address2: o.address.address2 || undefined,
    city: o.address.city,
    province: o.address.province,
    zip: o.address.zip,
    phone: `+91${o.phone}`,
    countryCode: 'IN',
  };

  const created = await adminGraphQL<{ draftOrderCreate: { draftOrder?: { id: string } | null; userErrors?: { message: string }[] } }>(
    `mutation SrDraft($input: DraftOrderInput!) {
       draftOrderCreate(input: $input) { draftOrder { id } userErrors { field message } }
     }`,
    {
      input: {
        ...(o.email ? { email: o.email } : {}),
        phone: `+91${o.phone}`,
        ...(customerId ? { purchasingEntity: { customerId } } : {}),
        lineItems: o.lines.map((l) => ({ variantId: l.variantId, quantity: l.quantity })),
        shippingAddress: mailing,
        billingAddress: mailing,
        shippingLine: {
          title: o.cod ? 'Shiprocket Shipping (COD)' : 'Shiprocket Shipping',
          priceWithCurrency: { amount: Math.max(0, shipping).toFixed(2), currencyCode: 'INR' },
        },
        ...(discount > 0
          ? { appliedDiscount: { title: 'Shiprocket checkout discount', valueType: 'FIXED_AMOUNT', value: Math.round(discount * 100) / 100 } }
          : {}),
        tags: ['shiprocket', o.cod ? 'COD' : 'Prepaid', `sr-order-${o.id.replace(/[^\w-]/g, '')}`, phoneTag(o.phone)],
        note: `Placed via Shiprocket Checkout (order ${o.id}).`,
        customAttributes: [
          { key: 'shiprocket_order_id', value: o.id },
          { key: 'payment_method', value: o.cod ? 'Cash on Delivery' : 'Prepaid' },
        ],
      },
    }
  );
  const draftId = created.draftOrderCreate.draftOrder?.id;
  if (!draftId || created.draftOrderCreate.userErrors?.length) {
    throw new Error(`draftOrderCreate: ${JSON.stringify(created.draftOrderCreate.userErrors)}`);
  }

  const done = await adminGraphQL<{ draftOrderComplete: { draftOrder?: { order?: { id: string } | null } | null; userErrors?: { message: string }[] } }>(
    `mutation SrComplete($id: ID!, $pending: Boolean!) {
       draftOrderComplete(id: $id, paymentPending: $pending) { draftOrder { order { id } } userErrors { field message } }
     }`,
    { id: draftId, pending: o.cod }
  );
  if (!done.draftOrderComplete.draftOrder?.order || done.draftOrderComplete.userErrors?.length) {
    try {
      await adminGraphQL(`mutation Discard($id: ID!) { draftOrderDelete(input: { id: $id }) { deletedId } }`, { id: draftId });
    } catch {
      /* a leftover draft can be deleted from Shopify admin */
    }
    throw new Error(`draftOrderComplete: ${JSON.stringify(done.draftOrderComplete.userErrors)}`);
  }
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  try {
    noStore(res);
    if (req.method !== 'POST') {
      res.setHeader('Allow', 'POST');
      throw new ApiError(405, 'method_not_allowed', 'Method not allowed.');
    }
    if (!srConfigured()) throw new ApiError(503, 'not_configured', 'Not configured.');

    const raw = await rawBody(req);
    const authed = signatureOk(raw, req);
    console.log('[shiprocket-webhook] received', JSON.stringify({
      authed,
      hasHmacHeader: Boolean(header(req, 'x-api-hmac-sha256')),
      hasTokenHeader: Boolean(header(req, 'x-webhook-token')),
      createOrders: (process.env.SHIPROCKET_CREATE_SHOPIFY_ORDER ?? 'true').toLowerCase() !== 'false',
      adminConfigured: adminConfigured(),
      bodyKeys: (() => { try { return Object.keys(JSON.parse(raw) as object).slice(0, 15); } catch { return 'not-json'; } })(),
    }));
    if (!authed) throw new ApiError(401, 'bad_signature', 'Invalid signature.');

    let body: Json = {};
    try {
      body = JSON.parse(raw) as Json;
    } catch {
      throw new ApiError(400, 'bad_request', 'Body must be JSON.');
    }
    const orderId = pickString(body, 'order_id', 'orderId', 'result.order_id', 'data.order_id', 'id');
    if (!orderId) throw new ApiError(400, 'bad_request', 'No order id.');

    if ((process.env.SHIPROCKET_CREATE_SHOPIFY_ORDER ?? 'true').toLowerCase() === 'false' || !adminConfigured()) {
      res.status(200).json({ ok: true, skipped: 'shopify order creation is off' });
      return;
    }

    const details = normalise(orderId, await srPost(SR_PATHS.orderDetails(), { order_id: orderId, timestamp: new Date().toISOString() }));
    console.log('[shiprocket-webhook] order details', JSON.stringify({ ok: details.ok, lines: details.lines.length, hasPhone: /^[6-9]\d{9}$/.test(details.phone), cod: details.cod, total: details.total }));
    if (!details.ok) {
      res.status(200).json({ ok: true, skipped: 'order not successful' });
      return;
    }
    if (!/^[6-9]\d{9}$/.test(details.phone) || details.lines.length === 0) {
      console.error('[shiprocket-webhook] order has no usable phone/items', orderId);
      res.status(200).json({ ok: true, skipped: 'incomplete order' }); // retrying cannot fix missing data
      return;
    }
    if (await alreadySynced(orderId)) {
      res.status(200).json({ ok: true, duplicate: true });
      return;
    }

    await createShopifyOrder(details);
    res.status(200).json({ ok: true });
  } catch (err) {
    if (!(err instanceof ApiError)) console.error('[shiprocket-webhook] failed', err);
    // Non-API errors → 500 so Shiprocket retries the webhook.
    sendError(res, err);
  }
}