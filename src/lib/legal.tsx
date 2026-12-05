import React from 'react';
import { createRoot } from 'react-dom/client';
import { LegalHost } from '../components/legal/LegalHost';
import { LEGAL_VERSION, LegalType } from '../data/legalContent';
import { getLegalState, setLegalState } from './legalStore';
import { track } from './analytics';

/**
 * Popups for the Privacy Policy and Terms & Conditions, and the "accept before booking" gate.
 * The popup layer mounts itself the first time it is needed, so no provider or App change is required.
 */
let mounted = false;
function ensureHost() {
  if (mounted || typeof document === 'undefined') return;
  mounted = true;
  const el = document.createElement('div');
  el.id = 'veda-legal-root';
  document.body.appendChild(el);
  createRoot(el).render(<LegalHost />);
}

export function openLegal(type: LegalType) {
  ensureHost();
  const { docs } = getLegalState();
  if (docs[docs.length - 1] !== type) setLegalState({ docs: [...docs, type] });
}

export function closeLegal() {
  setLegalState({ docs: getLegalState().docs.slice(0, -1) });
}

/* ---- consent before booking ---- */
/** true  → once accepted, the buyer is not asked again in this browser until the policies change.
 *  false → ask on every booking. */
const REMEMBER_CONSENT = true;
const KEY = 'veda.checkoutConsent';

function alreadyAccepted(): boolean {
  if (!REMEMBER_CONSENT) return false;
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    return !!saved && saved.version === LEGAL_VERSION;
  } catch {
    return false;
  }
}

export function recordConsent() {
  try {
    localStorage.setItem(KEY, JSON.stringify({ version: LEGAL_VERSION, at: new Date().toISOString() }));
  } catch {
    /* storage blocked — they will simply be asked again next time */
  }
  track('checkout_terms_accepted', { version: LEGAL_VERSION });
}

/**
 * Call this right before a booking starts. Resolves true when the buyer has accepted the
 * Terms & Conditions and Privacy Policy (now or earlier), false if they dismissed the dialog.
 */
export function ensureCheckoutConsent(): Promise<boolean> {
  if (alreadyAccepted()) return Promise.resolve(true);
  ensureHost();
  return new Promise<boolean>((resolve) => {
    const prev = getLegalState().consent;
    prev?.resolve(false);
    setLegalState({ consent: { resolve } });
  });
}