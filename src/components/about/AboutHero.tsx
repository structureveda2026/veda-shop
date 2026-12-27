import React, { useState } from 'react';
import type { AboutSection } from '../../data/aboutContent';
import { AboutLink } from './AboutLink';
import { ABOUT_BTN, SOLID, OUTLINE, Heading, Lotus } from './AboutParts';
import { GhatSkyline } from './GhatSkyline';

/*
 * The banner picture (1672 × 941) already contains the heading and text. On large screens it is shown as it is, with real
 * buttons over the blank space left for them. On phones and tablets that lettering would be too small to read, so only
 * the right side of the picture is shown and the text is written on the page.
 *
 * New banner with a different layout? Adjust the button row here (percent of the visible banner).
 */
const BUTTON_ROW: React.CSSProperties = { left: '6%', top: '77.3%', height: '7.1%', gap: '2.4%', width: '34%' };

export const AboutHero: React.FC<{ s: AboutSection }> = ({ s }) => {
  const [failed, setFailed] = useState(false);
  const hasImage = Boolean(s.image) && !failed;
  const buttons = [s.button, s.button2].map((b, i) => ({ ...b, style: i === 0 ? SOLID : OUTLINE })).filter((b) => b.label && b.link);

  return (
    <header className="relative overflow-hidden bg-[#FBEBD0]">
      {hasImage && (
        <div className="hidden lg:block relative w-full aspect-[2/1]" style={{ containerType: 'inline-size' }}>
          <img src={s.image} alt="" onError={() => setFailed(true)} className="absolute inset-0 w-full h-full object-cover" />
          <div className="absolute flex" style={BUTTON_ROW}>
            {buttons.map((b) => (
              <AboutLink key={b.label} to={b.link} className={`${ABOUT_BTN} ${b.style} h-full px-[1.4cqw] text-[1.08cqw]`}>
                {b.label} <span aria-hidden="true">→</span>
              </AboutLink>
            ))}
          </div>
        </div>
      )}

      {/* Phones and tablets; also every screen when there is no picture. */}
      <div className={hasImage ? 'lg:sr-only' : ''}>
        <div className={hasImage ? 'grid md:grid-cols-2 md:items-center' : ''}>
          {hasImage && (
            <img
              src={s.image}
              alt=""
              onError={() => setFailed(true)}
              className="w-full aspect-[23/24] max-h-[56vh] md:max-h-none md:order-2 md:h-full object-cover object-right"
            />
          )}
          <div className="px-5 sm:px-8 py-10 sm:py-14 text-center max-w-3xl mx-auto">
            <Lotus />
            {s.eyebrow && <p className="mt-3 text-[11px] sm:text-xs font-bold tracking-[0.18em] uppercase text-[#8A5207]">{s.eyebrow}</p>}
            <Heading as="h1" text={s.title} className="mt-3 text-[42px] sm:text-5xl lg:text-7xl leading-[1.04] tracking-tight" stacked />
            <div className="mt-5 space-y-2 max-w-xl mx-auto text-[15px] sm:text-base text-vedic-charcoal leading-relaxed">
              {s.paragraphs.map((p, i) => <p key={i}>{p}</p>)}
            </div>
            <div className={`mt-7 flex flex-col sm:flex-row md:flex-col ${hasImage ? '' : 'lg:flex-row'} justify-center gap-3 ${hasImage ? 'lg:hidden' : ''}`}>
              {buttons.map((b) => (
                <AboutLink key={b.label} to={b.link} className={`${ABOUT_BTN} ${b.style} min-h-[48px] px-7 text-sm`}>
                  {b.label} <span aria-hidden="true">→</span>
                </AboutLink>
              ))}
            </div>
          </div>
        </div>
        {!hasImage && <GhatSkyline className="block w-full h-32 sm:h-44 lg:h-56 text-[#8A5207]/70" />}
      </div>
    </header>
  );
};