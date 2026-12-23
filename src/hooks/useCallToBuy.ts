import { useEffect, useState } from 'react';
import { fetchProductFacts, isShopifyEnabled } from '../lib/shopify';
import { GEM_SPEC_KEYS, specValue } from '../lib/gemstoneSpecs';

export interface CallToBuyState {
  /** true while the product's switch is still being read from Shopify */
  loading: boolean;
  /** product has `custom.call_to_buy` = true → show Call / WhatsApp instead of Add to Cart / Buy Now */
  callToBuy: boolean;
  /** optional `custom.call_to_buy_note` text for the box above the buttons */
  note: string;
}

/**
 * Reads the per-product "call to buy" switch from Shopify (metafield `custom.call_to_buy`, type True/false,
 * Storefront access ON). Uses the same cached request as the Product Detail section, so it costs no extra call.
 * Without Shopify / without a product handle it is simply off.
 */
export function useCallToBuy(productHandle?: string): CallToBuyState {
  const enabled = isShopifyEnabled() && Boolean(productHandle);
  const [state, setState] = useState<CallToBuyState>({ loading: enabled, callToBuy: false, note: '' });

  useEffect(() => {
    if (!enabled || !productHandle) {
      setState({ loading: false, callToBuy: false, note: '' });
      return;
    }
    let live = true;
    setState({ loading: true, callToBuy: false, note: '' });
    fetchProductFacts(productHandle, GEM_SPEC_KEYS)
      .then((facts) => {
        if (!live) return;
        const mf = facts?.metafields ?? {};
        if (!facts) {
          console.warn(`[call-to-buy] Shopify returned no product for handle "${productHandle}".`);
        } else if (!('call_to_buy' in mf)) {
          // Shopify only sends a metafield when its key is right AND "Storefront access" is on AND the product has a value.
          console.warn(
            '[call-to-buy] custom.call_to_buy did not come back from Shopify for this product. Check: ' +
              '(1) definition key is exactly "call_to_buy" in namespace "custom", ' +
              '(2) its Storefront access is ON, (3) the toggle is saved on THIS product. ' +
              `Metafields that did come back: ${Object.keys(mf).join(', ') || 'none'}.`
          );
        }
        setState({
          loading: false,
          callToBuy: /^(true|1|yes)$/i.test((mf.call_to_buy ?? '').trim()),
          note: specValue(mf.call_to_buy_note),
        });
      })
      .catch(() => live && setState({ loading: false, callToBuy: false, note: '' }));
    return () => {
      live = false;
    };
  }, [productHandle, enabled]);

  return state;
}