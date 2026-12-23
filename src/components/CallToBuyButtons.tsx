import React, { useMemo, useState } from 'react';
import { Check, Copy, MessageCircle, Phone } from 'lucide-react';
import { SALES_PHONE_DISPLAY, SALES_PHONE_TEL, SALES_WHATSAPP } from '../lib/contact';

interface CallToBuyButtonsProps {
  productTitle: string;
  sku?: string;
  /** 'stack' = two full-width buttons one under the other (buy box); 'row' = side by side, compact (mobile sticky bar) */
  layout?: 'stack' | 'row';
}

/**
 * "CALL US" + "CHAT WITH AN EXPERT" for products that are bought by enquiry.
 *  • Phone / tablet (touch screen): CALL US opens the dialer with the number filled in.
 *  • Laptop / desktop: there is no dialer, so CALL US reveals the number (with a Copy button) instead.
 */
export const CallToBuyButtons: React.FC<CallToBuyButtonsProps> = ({ productTitle, sku, layout = 'stack' }) => {
  const isTouchDevice = useMemo(
    () => typeof window !== 'undefined' && window.matchMedia('(hover: none) and (pointer: coarse)').matches,
    []
  );
  const [revealed, setRevealed] = useState(false);
  const [copied, setCopied] = useState(false);

  const row = layout === 'row';
  const base = `${row ? 'py-2.5 px-3 text-xs rounded-full' : 'py-3.5 px-4 text-sm rounded-lg'} flex-1 inline-flex items-center justify-center gap-2 font-bold uppercase tracking-wide shadow-md transition-all`;
  const callClasses = `${base} bg-gold-gradient text-vedic-dark hover:brightness-105`;

  const message = encodeURIComponent(
    `Hi, I'm interested in ${productTitle}${sku ? ` (SKU ${sku})` : ''}. Please share the price and details.\n${
      typeof window !== 'undefined' ? window.location.href : ''
    }`
  );

  const copyNumber = async () => {
    try {
      await navigator.clipboard.writeText(SALES_PHONE_DISPLAY);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard blocked — the number is on screen to select by hand */
    }
  };

  return (
    <div className={`flex ${row ? 'flex-row gap-2 w-full' : 'flex-col gap-3'}`}>
      {isTouchDevice ? (
        <a href={`tel:${SALES_PHONE_TEL}`} className={callClasses}>
          <Phone className="w-4 h-4" />
          <span>Call Us</span>
        </a>
      ) : revealed ? (
        <div className={`${callClasses} !justify-between select-text`}>
          <span className="inline-flex items-center gap-2 normal-case tracking-normal text-base">
            <Phone className="w-4 h-4 shrink-0" />
            <span>{SALES_PHONE_DISPLAY}</span>
          </span>
          <button
            type="button"
            onClick={copyNumber}
            className="inline-flex items-center gap-1 text-[11px] font-bold uppercase bg-white/70 hover:bg-white rounded-full px-3 py-1"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
      ) : (
        <button type="button" onClick={() => setRevealed(true)} className={callClasses}>
          <Phone className="w-4 h-4" />
          <span>Call Us</span>
        </button>
      )}

      <a
        href={`https://wa.me/${SALES_WHATSAPP}?text=${message}`}
        target="_blank"
        rel="noopener noreferrer"
        className={`${base} bg-[#25D366] text-white hover:brightness-105`}
      >
        <MessageCircle className="w-4 h-4" />
        <span>{row ? 'Chat' : 'Chat with an Expert'}</span>
      </a>
    </div>
  );
};