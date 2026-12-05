import React from 'react';
import { LegalDoc, LEGAL_UPDATED } from '../../data/legalContent';
import { openLegal } from '../../lib/legal';

const LINKS: Record<string, { href: string; label: string; popup?: 'privacy' | 'terms' }> = {
  privacy: { href: '/policies/privacy', label: 'Privacy Policy', popup: 'privacy' },
  terms: { href: '/policies/terms', label: 'Terms & Conditions', popup: 'terms' },
  shipping: { href: '/policies/shipping', label: 'Shipping Policy' },
  returns: { href: '/policies/returns', label: 'Return & Exchange Policy' },
};

/** Turns [[privacy]] / [[terms]] / [[shipping]] / [[returns]] markers into links. */
const Rich: React.FC<{ text: string }> = ({ text }) => {
  const parts = text.split(/(\[\[(?:privacy|terms|shipping|returns)\]\])/g);
  return (
    <>
      {parts.map((p, i) => {
        const m = p.match(/^\[\[(\w+)\]\]$/);
        if (!m) return <React.Fragment key={i}>{p}</React.Fragment>;
        const l = LINKS[m[1]];
        return (
          <a
            key={i}
            href={l.href}
            onClick={l.popup ? (e) => { e.preventDefault(); openLegal(l.popup!); } : undefined}
            target={l.popup ? undefined : '_blank'}
            rel="noopener"
            className="font-semibold text-vedic-goldDeep underline underline-offset-2 hover:text-vedic-dark"
          >
            {l.label}
          </a>
        );
      })}
    </>
  );
};

export const LegalDocument: React.FC<{ doc: LegalDoc; idPrefix?: string }> = ({ doc, idPrefix = 'legal' }) => (
  <div className="text-[13px] md:text-sm text-vedic-charcoal leading-relaxed">
    <p className="text-[11px] font-bold uppercase tracking-wider text-vedic-goldDeep mb-3">Last updated: {LEGAL_UPDATED}</p>
    <p className="mb-6"><Rich text={doc.intro} /></p>

    <nav aria-label="Sections" className="mb-8 rounded-2xl bg-vedic-ivory border border-vedic-gold/25 p-4">
      <p className="text-[11px] font-bold uppercase tracking-wider text-vedic-muted mb-2">In this document</p>
      <ol className="grid sm:grid-cols-2 gap-x-6 gap-y-1 text-xs">
        {doc.sections.map((s) => (
          <li key={s.id}>
            <a
              href={`#${idPrefix}-${s.id}`}
              onClick={(e) => {
                e.preventDefault();
                document.getElementById(`${idPrefix}-${s.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
              className="hover:text-vedic-goldDeep hover:underline"
            >
              {s.title}
            </a>
          </li>
        ))}
      </ol>
    </nav>

    <div className="space-y-7">
      {doc.sections.map((s) => (
        <section key={s.id} id={`${idPrefix}-${s.id}`} className="scroll-mt-4">
          <h3 className="font-serif font-bold text-lg text-vedic-dark mb-2">{s.title}</h3>
          <div className="space-y-3">
            {s.blocks.map((b, i) =>
              typeof b === 'string' ? (
                <p key={i}><Rich text={b} /></p>
              ) : (
                <ul key={i} className="space-y-1.5 pl-1">
                  {b.list.map((li, j) => (
                    <li key={j} className="flex gap-2">
                      <span className="text-vedic-gold mt-[0.2em]">•</span>
                      <span><Rich text={li} /></span>
                    </li>
                  ))}
                </ul>
              ),
            )}
          </div>
        </section>
      ))}
    </div>
  </div>
);