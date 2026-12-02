import React, { useState } from 'react';
import { Plus, X } from 'lucide-react';

export interface AccordionSection {
  key: string;
  title: string;
  content: React.ReactNode;
}

/** The product page's detail sections: one row per topic, one open at a time. Rows with no content are skipped. */
export const ProductAccordion: React.FC<{ sections: AccordionSection[]; openKey?: string | null; onOpenChange?: (key: string | null) => void }> = ({ sections, openKey: controlled, onOpenChange }) => {
  const visible = sections.filter((s) => s.content);
  const [inner, setInner] = useState<string | null>(visible[0]?.key ?? null);
  const openKey = controlled !== undefined ? controlled : inner;
  const setOpenKey = (k: string | null) => (onOpenChange ? onOpenChange(k) : setInner(k));

  return (
    <div className="bg-white rounded-3xl border border-vedic-gold/20 shadow-card px-5 md:px-7 py-2">
      {visible.map((s, i) => {
        const open = openKey === s.key;
        return (
          <div key={s.key} className={i < visible.length - 1 ? 'border-b border-vedic-gold/20' : ''}>
            <h3>
              <button
                type="button"
                onClick={() => setOpenKey(open ? null : s.key)}
                aria-expanded={open}
                aria-controls={`acc-${s.key}`}
                className="w-full flex items-center justify-between gap-4 py-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vedic-gold rounded-lg"
              >
                <span className={`font-serif font-bold text-[15px] md:text-base transition-colors ${open ? 'text-vedic-maroon' : 'text-vedic-dark'}`}>
                  {s.title}
                </span>
                {open ? <X className="w-4 h-4 text-vedic-goldDeep shrink-0" /> : <Plus className="w-4 h-4 text-vedic-goldDeep shrink-0" />}
              </button>
            </h3>
            {open && (
              <div id={`acc-${s.key}`} className="pb-5 animate-in fade-in duration-200">
                {s.content}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};