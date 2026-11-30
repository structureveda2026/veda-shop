import React, { useState } from 'react';
import { Loader2, AlertCircle } from 'lucide-react';
import { useCart } from '../context/CartContext';

/** Shiprocket wordmark: uses /shiprocket-logo.png from /public if you add the official file, else plain text. */
const ShiprocketMark: React.FC = () => {
  const [missing, setMissing] = useState(false);
  return missing ? (
    <span className="font-extrabold text-[15px] tracking-tight text-[#5A2FC2]">shiprocket</span>
  ) : (
    <img src="/shiprocket-logo.png" alt="Shiprocket" className="h-5 w-auto" onError={() => setMissing(true)} draggable={false} />
  );
};

/**
 * Between clicking Book Now / Proceed to Checkout and Shiprocket's checkout appearing: a blurred backdrop with a
 * centred "Proceed to checkout" loader, so the short wait looks like part of the official checkout. If the checkout
 * can't start, the same card shows why.
 */
export const CheckoutLoader: React.FC = () => {
  const { checkoutStarting, checkoutError, dismissCheckoutError, setIsCartOpen } = useCart();
  if (!checkoutStarting && !checkoutError) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-[100000] flex items-center justify-center bg-black/25 backdrop-blur-md animate-in fade-in duration-150"
    >
      <div className="w-[min(320px,90vw)] rounded-2xl bg-white shadow-2xl border border-vedic-gold/25 px-6 py-7 text-center">
        {checkoutError ? (
          <>
            <AlertCircle className="w-9 h-9 text-red-600 mx-auto" />
            <p className="mt-3 text-sm font-semibold text-vedic-dark">{checkoutError}</p>
            <div className="mt-4 flex gap-2 justify-center">
              <button
                onClick={() => {
                  dismissCheckoutError();
                  setIsCartOpen(true);
                }}
                className="px-4 py-2 rounded-full bg-gold-gradient text-vedic-dark text-xs font-bold"
              >
                Review cart
              </button>
              <button onClick={dismissCheckoutError} className="px-4 py-2 rounded-full border border-vedic-gold/40 text-xs font-bold text-vedic-dark">
                Close
              </button>
            </div>
          </>
        ) : (
          <>
            <Loader2 className="w-9 h-9 text-vedic-goldDeep animate-spin mx-auto" />
            <p className="mt-4 font-serif font-bold text-lg text-vedic-dark">Proceed to checkout</p>
            <p className="mt-1 text-xs text-vedic-muted">Opening your secure checkout…</p>
            <div className="mt-5 pt-4 border-t border-vedic-gold/20 flex items-center justify-center gap-2 text-[11px] text-vedic-muted">
              <span>Powered by</span>
              <ShiprocketMark />
            </div>
          </>
        )}
      </div>
    </div>
  );
};