import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck, Lock, ArrowLeft, Loader2, AlertCircle, Truck, BadgeCheck, RotateCcw, Package, Minus, Plus, X, Tag, Smartphone } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { isShopifyEnabled } from '../lib/shopify';
import { startShiprocketCheckout, type UnavailableLine } from '../lib/shiprocket';
import type { CartItem } from '../types/ecommerce';

const inr = (n: number) => `₹${n.toLocaleString('en-IN')}`;
const unitPrice = (item: CartItem) => (item.selectedVariant ? item.selectedVariant.price : item.product.price);

const goldButton =
  'w-full h-12 bg-gold-gradient text-vedic-dark rounded-full font-bold text-sm shadow-[0_6px_16px_-8px_rgba(154,107,20,0.55)] hover:brightness-105 active:scale-[0.99] transition flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed';

/**
 * Review step before payment. No login or registration is needed: "Pay securely" opens Shiprocket's checkout, which
 * verifies the shopper's mobile number with an OTP (that is also what registers them), takes the address and the
 * payment (UPI / cards / COD), and then sends the shopper back to /order-success.
 */
export const CheckoutPage: React.FC = () => {
  const { cart, subtotal, savings, appliedCoupon, removeFromCart, updateQuantity } = useCart();
  const { isAuthenticated, user } = useAuth();
  const navigate = useNavigate();

  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [unavailable, setUnavailable] = useState<UnavailableLine[]>([]);

  if (cart.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <div className="w-16 h-16 rounded-full bg-vedic-card border border-vedic-gold/40 text-vedic-goldDeep flex items-center justify-center mx-auto">
          <Package className="w-8 h-8" />
        </div>
        <h2 className="font-serif font-bold text-2xl text-vedic-dark">Your Cart is Empty</h2>
        <button
          onClick={() => navigate('/')}
          className="bg-gold-gradient text-vedic-dark px-7 py-3 rounded-full text-sm font-bold shadow-gold hover:brightness-105 transition"
        >
          Continue Shopping
        </button>
      </div>
    );
  }

  const itemCount = cart.reduce((n, i) => n + i.quantity, 0);

  const pay = async (e: React.MouseEvent) => {
    if (starting) return;
    setStarting(true);
    setError(null);
    setUnavailable([]);
    const result = await startShiprocketCheckout(cart, e.nativeEvent);
    if (!result.ok) {
      setError(result.message);
      if (result.unavailable) setUnavailable(result.unavailable);
    }
    // Shiprocket's checkout opens on top of the page; the button is usable again if the shopper closes it.
    setStarting(false);
  };

  return (
    <div className="max-w-[1080px] mx-auto px-4 pt-3 pb-28 md:pb-12">
      <div className="flex items-center gap-4 mb-6">
        <button
          type="button"
          onClick={() => navigate('/cart')}
          className="inline-flex items-center gap-2.5 text-sm text-vedic-muted hover:text-vedic-dark transition-colors"
        >
          <span className="w-8 h-8 rounded-full border border-vedic-gold/30 bg-white flex items-center justify-center">
            <ArrowLeft className="w-4 h-4" />
          </span>
          Back to cart
        </button>
        <span className="h-6 w-px bg-vedic-gold/40" aria-hidden="true" />
        <h1 className="font-serif font-bold text-xl sm:text-2xl text-vedic-dark leading-none">Checkout</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] gap-5 lg:gap-7 items-start">
        {/* Items */}
        <section className="bg-white rounded-2xl border border-vedic-gold/15 shadow-[0_1px_3px_rgba(0,0,0,0.04)] p-4 sm:p-6 lg:order-1">
          <h2 className="font-serif font-bold text-lg sm:text-xl text-vedic-dark mb-4">
            Review your items <span className="text-xs font-semibold text-vedic-muted">({itemCount})</span>
          </h2>
          <ul className="divide-y divide-vedic-gold/15">
            {cart.map((item) => {
              const size = item.selectedSize ?? null;
              const label = item.selectedSize || item.selectedVariant?.name;
              return (
                <li key={`${item.product.id}-${item.selectedSize ?? ''}`} className="py-3 flex gap-3">
                  <img src={item.product.images[0]} alt={item.product.title} className="w-20 h-20 rounded-xl object-cover bg-vedic-ivory border border-vedic-gold/15 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-vedic-dark leading-snug line-clamp-2">{item.product.title}</p>
                        {label && <p className="text-[11px] text-vedic-muted mt-0.5 line-clamp-1">{label}</p>}
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.product.id, size)}
                        disabled={starting}
                        aria-label={`Remove ${item.product.title}`}
                        className="w-7 h-7 rounded-full text-vedic-muted hover:text-red-600 flex items-center justify-center disabled:opacity-40"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <div className="inline-flex items-center rounded-full border border-vedic-gold/40 bg-white overflow-hidden">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.product.id, item.quantity - 1, size)}
                          disabled={starting}
                          aria-label="Decrease quantity"
                          className="w-7 h-7 flex items-center justify-center hover:bg-vedic-card disabled:opacity-40"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-7 text-center text-[13px] font-bold" aria-live="polite">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.product.id, Math.min(20, item.quantity + 1), size)}
                          disabled={starting || item.quantity >= 20}
                          aria-label="Increase quantity"
                          className="w-7 h-7 flex items-center justify-center hover:bg-vedic-card disabled:opacity-40"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                      <span className="text-base font-extrabold text-vedic-dark">{inr(unitPrice(item) * item.quantity)}</span>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>

          <div className="mt-5 pt-5 border-t border-vedic-gold/15 grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-3">
            {[
              { icon: <ShieldCheck className="w-4 h-4" />, title: 'Secure Payments', sub: 'UPI | Cards | COD' },
              { icon: <Truck className="w-4 h-4" />, title: 'Pan-India Delivery', sub: 'Fast and reliable' },
              { icon: <RotateCcw className="w-4 h-4" />, title: 'Easy Returns', sub: 'Hassle-free process' },
              { icon: <BadgeCheck className="w-4 h-4" />, title: 'Authentic Products', sub: 'Quality checked' },
            ].map((t) => (
              <div key={t.title} className="flex items-center gap-2.5 min-w-0">
                <span className="w-8 h-8 rounded-full bg-vedic-card/80 text-vedic-goldDeep flex items-center justify-center shrink-0">{t.icon}</span>
                <span className="min-w-0 leading-tight">
                  <span className="block text-[11px] font-bold text-vedic-dark">{t.title}</span>
                  <span className="block text-[10px] text-vedic-muted mt-0.5">{t.sub}</span>
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Summary + pay */}
        <aside className="bg-white rounded-2xl border border-vedic-gold/15 shadow-[0_1px_3px_rgba(0,0,0,0.04)] p-4 space-y-3 lg:order-2 lg:sticky lg:top-28">
          <h3 className="font-serif font-bold text-lg text-vedic-dark pb-2.5 border-b border-vedic-gold/20">Order Summary</h3>
          <dl className="space-y-1.5 text-sm">
            <div className="flex justify-between">
              <dt className="text-vedic-muted">Subtotal</dt>
              <dd className="font-semibold text-vedic-dark">{inr(subtotal)}</dd>
            </div>
            {savings > 0 && (
              <div className="flex justify-between text-xs text-emerald-700 font-medium bg-emerald-50 rounded-lg px-2.5 py-1.5">
                <dt>You're saving on products</dt>
                <dd className="font-bold">-{inr(savings)}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-vedic-muted">Shipping, discounts &amp; total</dt>
              <dd className="text-xs text-vedic-muted text-right">shown in secure checkout</dd>
            </div>
          </dl>

          {appliedCoupon && (
            <p className="flex items-start gap-1.5 text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
              <Tag className="w-3.5 h-3.5 shrink-0 mt-px" />
              <span>Enter the coupon code {appliedCoupon} again inside the secure checkout to get your discount.</span>
            </p>
          )}

          <div className="flex items-start gap-2 text-[11px] text-vedic-dark bg-vedic-card/60 border border-vedic-gold/25 rounded-xl px-3 py-2.5">
            <Smartphone className="w-4 h-4 text-vedic-goldDeep shrink-0 mt-0.5" />
            <span>
              No account needed. You'll confirm your mobile number with a one-time OTP, add your address and pay. That OTP also
              creates your Veda Store profile{isAuthenticated && user ? '' : ' — afterwards just log in with the same number to see your orders'}.
            </span>
          </div>

          {error && (
            <div role="alert" className="flex items-start gap-2 text-[12px] font-semibold text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-px" />
              <span>{error}</span>
            </div>
          )}
          {unavailable.length > 0 && (
            <div className="space-y-2 text-xs bg-red-50 border border-red-200 rounded-xl p-3">
              <p className="font-bold text-red-700">Please remove these to continue:</p>
              {unavailable.map((u) => (
                <div key={`${u.productId}-${u.selectedSize ?? ''}`} className="flex items-center justify-between gap-2">
                  <span className="text-vedic-dark truncate">{u.title}</span>
                  <button
                    type="button"
                    onClick={() => {
                      removeFromCart(u.productId, u.selectedSize ?? null);
                      setUnavailable((list) => list.filter((x) => x !== u));
                    }}
                    className="text-red-700 font-bold hover:underline shrink-0"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          )}

          {isShopifyEnabled() ? (
            <button type="button" onClick={pay} disabled={starting} className={goldButton}>
              {starting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Lock className="w-4 h-4" />}
              {starting ? 'Opening secure checkout…' : 'Pay Securely'}
            </button>
          ) : (
            <p className="text-xs text-center text-vedic-muted bg-vedic-ivory border border-vedic-gold/30 rounded-xl p-3">
              Online checkout is not connected yet. Add the store environment variables to enable it.
            </p>
          )}
          <p className="text-[11px] text-center text-vedic-muted flex items-center justify-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> Your details are encrypted and never shared.
          </p>
          <p className="text-[11px] text-center text-vedic-muted">
            Already ordered before?{' '}
            <Link to="/account/orders" className="font-bold text-vedic-maroon hover:underline">Log in</Link> to see your orders.
          </p>
        </aside>
      </div>
    </div>
  );
};