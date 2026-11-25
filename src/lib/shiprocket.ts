import { resolveMerchandiseId } from './shopify';
import type { CartItem } from '../types/ecommerce';

/**
 * Opens Shiprocket's secure checkout for the cart. Guests are fine: Shiprocket asks for the mobile number
 * (OTP), address and payment itself. The SDK (<script> in index.html) provides `window.HeadlessCheckout`.
 *
 *   browser → POST /api/checkout (variants + quantities) → signed token → HeadlessCheckout.addToCart(event, token)
 */

declare global {
  interface Window {
    HeadlessCheckout?: {
      addToCart: (event: unknown, token: string, options?: { fallbackUrl?: string }) => void;
    };
  }
}

const env = ((import.meta as unknown as { env?: Record<string, string | undefined> }).env ?? {});
const CHECKOUT_API = env.VITE_CHECKOUT_API_URL || '/api/checkout';

export interface UnavailableLine {
  productId: string;
  selectedSize?: string;
  title: string;
}

export type StartCheckoutResult =
  | { ok: true }
  | { ok: false; message: string; unavailable?: UnavailableLine[] };

export async function startShiprocketCheckout(cart: CartItem[], event: unknown): Promise<StartCheckoutResult> {
  // 1) Every line must be a real store variant.
  const lines: { variantId: string; quantity: number }[] = [];
  const unavailable: UnavailableLine[] = [];
  for (const item of cart) {
    const variantId = await resolveMerchandiseId(item);
    if (variantId) lines.push({ variantId, quantity: item.quantity });
    else unavailable.push({ productId: item.product.id, selectedSize: item.selectedSize, title: item.product.title });
  }
  if (unavailable.length) {
    return { ok: false, message: 'Some items are not available for online ordering. Please remove them to continue.', unavailable };
  }

  // 2) Signed checkout token from our server.
  let token: string;
  try {
    const res = await fetch(CHECKOUT_API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lines }),
    });
    const json = (await res.json()) as { token?: string; error?: { message?: string } };
    if (!res.ok || !json.token) return { ok: false, message: json.error?.message || 'Could not start the secure checkout. Please try again.' };
    token = json.token;
  } catch {
    return { ok: false, message: 'Could not reach the server. Check your connection and try again.' };
  }

  // 3) Hand over to Shiprocket.
  if (!window.HeadlessCheckout) {
    return { ok: false, message: 'The secure checkout is still loading. Please wait a moment and try again.' };
  }
  window.HeadlessCheckout.addToCart(event, token, { fallbackUrl: `${window.location.origin}/cart` });
  return { ok: true };
}