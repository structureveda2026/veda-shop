import type { LegalType } from '../data/legalContent';

/** Tiny store behind the legal popups (kept outside React so any component or context can call it). */
export interface LegalState {
  /** Stack of open documents — the last one is on top (a document can be opened from the consent dialog). */
  docs: LegalType[];
  consent: { resolve: (accepted: boolean) => void } | null;
}

let state: LegalState = { docs: [], consent: null };
const listeners = new Set<() => void>();

export const getLegalState = () => state;
export const subscribeLegal = (fn: () => void) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};
export const setLegalState = (next: Partial<LegalState>) => {
  state = { ...state, ...next };
  listeners.forEach((fn) => fn());
};