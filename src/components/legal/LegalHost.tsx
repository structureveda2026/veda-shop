import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { X, ShieldCheck } from 'lucide-react';
import { LEGAL_DOCS } from '../../data/legalContent';
import { LegalDocument } from './LegalDocument';
import { closeLegal, openLegal, recordConsent } from '../../lib/legal';
import { getLegalState, setLegalState, subscribeLegal } from '../../lib/legalStore';

const Overlay: React.FC<{ z: number; active: boolean; onClose: () => void; labelledBy: string; children: React.ReactNode }> = ({ z, active, onClose, labelledBy, children }) => {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!active) return;
    ref.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [active, onClose]);
  return (
    <div
      className="fixed inset-0 flex items-end sm:items-center justify-center sm:p-6 bg-black/55 backdrop-blur-[2px]"
      style={{ zIndex: z }}
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        className="w-full sm:max-w-3xl max-h-[92vh] sm:max-h-[86vh] flex flex-col bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl border border-vedic-gold/30 outline-none overflow-hidden"
      >
        {children}
      </div>
    </div>
  );
};

const DocPopup: React.FC<{ type: 'privacy' | 'terms'; z: number; active: boolean }> = ({ type, z, active }) => {
  const doc = LEGAL_DOCS[type];
  return (
    <Overlay z={z} active={active} onClose={closeLegal} labelledBy={`legal-title-${type}`}>
      <div className="flex items-center justify-between gap-4 px-5 md:px-7 py-4 border-b border-vedic-gold/25 bg-vedic-ivory">
        <h2 id={`legal-title-${type}`} className="font-serif font-extrabold text-xl md:text-2xl text-vedic-dark">{doc.title}</h2>
        <button type="button" onClick={closeLegal} aria-label="Close" className="p-2 rounded-full hover:bg-vedic-gold/20 transition-colors">
          <X className="w-5 h-5" />
        </button>
      </div>
      <div className="overflow-y-auto overscroll-contain px-5 md:px-7 py-5">
        <LegalDocument doc={doc} idPrefix={`popup-${type}`} />
      </div>
      <div className="px-5 md:px-7 py-3.5 border-t border-vedic-gold/25 bg-white flex justify-end">
        <button type="button" onClick={closeLegal} className="px-6 py-2.5 rounded-full bg-vedic-gold hover:bg-vedic-goldDark text-vedic-dark text-xs font-bold transition-colors">
          Close
        </button>
      </div>
    </Overlay>
  );
};

const ConsentDialog: React.FC<{ z: number; active: boolean }> = ({ z, active }) => {
  const [checked, setChecked] = useState(false);
  const finish = (accepted: boolean) => {
    const c = getLegalState().consent;
    setLegalState({ consent: null });
    c?.resolve(accepted);
  };
  return (
    <Overlay z={z} active={active} onClose={() => finish(false)} labelledBy="consent-title">
      <div className="flex items-start justify-between gap-4 px-5 md:px-7 pt-6 pb-2">
        <div className="flex items-center gap-3">
          <span className="w-11 h-11 rounded-full bg-vedic-gold/20 text-vedic-goldDeep flex items-center justify-center shrink-0"><ShieldCheck className="w-5 h-5" /></span>
          <div>
            <h2 id="consent-title" className="font-serif font-extrabold text-xl md:text-2xl text-vedic-dark leading-tight">Before you book</h2>
            <p className="text-xs text-vedic-muted mt-0.5">Please accept our policies to continue to secure checkout.</p>
          </div>
        </div>
        <button type="button" onClick={() => finish(false)} aria-label="Close" className="p-2 rounded-full hover:bg-vedic-gold/20 transition-colors -mt-1">
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="px-5 md:px-7 py-4 space-y-4">
        <label className="flex items-start gap-3 p-4 rounded-2xl border border-vedic-gold/40 bg-vedic-ivory cursor-pointer select-none">
          <input
            type="checkbox"
            checked={checked}
            onChange={(e) => setChecked(e.target.checked)}
            className="mt-0.5 w-5 h-5 shrink-0 accent-[#F5B041] cursor-pointer"
          />
          <span className="text-[13px] leading-relaxed text-vedic-charcoal">
            I have read and agree to the{' '}
            <button type="button" onClick={(e) => { e.preventDefault(); openLegal('terms'); }} className="font-bold text-vedic-goldDeep underline underline-offset-2">Terms &amp; Conditions</button>
            {' '}and the{' '}
            <button type="button" onClick={(e) => { e.preventDefault(); openLegal('privacy'); }} className="font-bold text-vedic-goldDeep underline underline-offset-2">Privacy Policy</button>
            , including the returns and shipping rules they refer to.
          </span>
        </label>
        <p className="text-[11px] text-vedic-muted leading-relaxed">
          Our products follow Vedic traditions and are not a substitute for medical, legal or financial advice, and no specific result is guaranteed.
        </p>
      </div>

      <div className="px-5 md:px-7 py-4 border-t border-vedic-gold/25 flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
        <button type="button" onClick={() => finish(false)} className="px-6 py-3 rounded-full border border-vedic-gold/50 text-xs font-bold text-vedic-dark hover:bg-vedic-gold/10 transition-colors">
          Cancel
        </button>
        <button
          type="button"
          disabled={!checked}
          onClick={() => { recordConsent(); finish(true); }}
          className="px-7 py-3 rounded-full bg-vedic-gold hover:bg-vedic-goldDark text-vedic-dark text-xs font-bold shadow-md transition-colors disabled:opacity-40 disabled:cursor-not-allowed disabled:shadow-none"
        >
          Agree &amp; Continue
        </button>
      </div>
    </Overlay>
  );
};

export const LegalHost: React.FC = () => {
  const s = useSyncExternalStore(subscribeLegal, getLegalState, getLegalState);
  const open = s.docs.length > 0 || !!s.consent;

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, [open]);

  return (
    <>
      {s.consent && <ConsentDialog z={2147483000} active={s.docs.length === 0} />}
      {s.docs.map((t, i) => <DocPopup key={`${t}-${i}`} type={t} z={2147483100 + i} active={i === s.docs.length - 1} />)}
    </>
  );
};