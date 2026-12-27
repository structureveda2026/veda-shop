import React, { useEffect, useState } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { AboutHero } from '../components/about/AboutHero';
import { AboutLink } from '../components/about/AboutLink';
import { ABOUT_BTN, Heading, Lotus, Mandala, OUTLINE, SOLID } from '../components/about/AboutParts';
import { GhatSkyline } from '../components/about/GhatSkyline';
import { BlogCover } from '../components/blog/BlogCover';
import { usePageMeta } from '../hooks/useBlog';
import { getAboutContent } from '../services/aboutService';
import type { AboutContent, AboutSection } from '../data/aboutContent';

const WRAP = 'relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8';
const H2 = 'text-[32px] sm:text-4xl lg:text-[46px] leading-[1.12]';
const BODY = 'text-[15px] sm:text-base leading-[1.8] text-[#3B2A20]';

const Eyebrow: React.FC<{ text: string; light?: boolean }> = ({ text, light }) =>
  text ? (
    <p className={`mb-3 text-[11px] sm:text-xs font-bold tracking-[0.18em] uppercase ${light ? 'text-vedic-gold' : 'text-[#8A5207]'}`}>{text}</p>
  ) : null;

const Buttons: React.FC<{ s: AboutSection; className?: string }> = ({ s, className = '' }) => (
  <div className={`flex flex-col sm:flex-row flex-wrap justify-center gap-3 ${className}`}>
    {[s.button, s.button2].map((b, i) =>
      b.label && b.link ? (
        <AboutLink key={i} to={b.link} className={`${ABOUT_BTN} ${i === 0 ? SOLID : OUTLINE} min-h-[50px] px-8 text-sm`}>
          {b.label} <span aria-hidden="true">→</span>
        </AboutLink>
      ) : null
    )}
  </div>
);

const Intro: React.FC<{ s: AboutSection }> = ({ s }) => (
  <section className="relative overflow-hidden">
    <Mandala className="-left-32 sm:-left-48 -bottom-32 sm:-bottom-48 text-[#D9A24B]/40" />
    <div className={`${WRAP} py-16 sm:py-24 grid gap-6 lg:grid-cols-12 lg:gap-12`}>
      <div className="lg:col-span-5">
        <Eyebrow text={s.eyebrow} />
        <Heading text={s.title} className={H2} />
      </div>
      <div className={`lg:col-span-7 space-y-4 ${BODY}`}>
        {s.paragraphs.map((p, i) => (
          <p key={i} className={i === 0 ? 'font-serif font-medium text-2xl sm:text-[30px] leading-snug text-[#4A1210]' : ''}>{p}</p>
        ))}
      </div>
    </div>
  </section>
);

const Story: React.FC<{ s: AboutSection }> = ({ s }) => (
  <section id="story" className="scroll-mt-44 bg-[#FBEBD0]">
    <div className={`${WRAP} py-16 sm:py-24 grid gap-9 lg:grid-cols-2 lg:gap-14 items-center`}>
      <BlogCover
        post={{ title: 'yantra', tags: [], image: s.image ? { url: s.image, alt: '' } : null }}
        className="w-full aspect-[5/4] rounded-t-[999px] rounded-b-2xl ring-1 ring-[#9A5608]/50 ring-offset-8 ring-offset-[#FBEBD0]"
      />
      <div>
        <Eyebrow text={s.eyebrow} />
        <Heading text={s.title} className={H2} />
        <div className={`mt-6 space-y-4 ${BODY}`}>
          {s.paragraphs.map((p, i) => <p key={i}>{p}</p>)}
        </div>
        {s.highlight && <p className="mt-7 font-serif font-bold text-2xl sm:text-[28px] leading-snug text-[#9A5608]">{s.highlight}</p>}
      </div>
    </div>
  </section>
);

const Philosophy: React.FC<{ s: AboutSection }> = ({ s }) => (
  <section className={`${WRAP} py-16 sm:py-24 text-center`}>
    <Lotus className="mb-4" />
    <Eyebrow text={s.eyebrow} />
    <Heading text={s.title} className={`${H2} max-w-3xl mx-auto`} stacked />
    <div className={`mt-6 space-y-3 max-w-2xl mx-auto ${BODY}`}>
      {s.paragraphs.map((p, i) => <p key={i}>{p}</p>)}
    </div>
    {s.highlight && (
      <figure className="relative overflow-hidden mt-10 sm:mt-14 rounded-3xl bg-vedic-gold px-6 py-12 sm:px-14 sm:py-16">
        <Mandala className="-right-32 sm:-right-44 -top-32 sm:-top-44 text-[#9A5608]/30" />
        <blockquote className="relative font-serif font-bold text-3xl sm:text-5xl leading-[1.18] max-w-4xl mx-auto text-[#4A1210] [text-wrap:balance]">“{s.highlight}”</blockquote>
        {s.highlightLabel && <figcaption className="relative mt-5 text-sm font-semibold text-[#4A1210]">{s.highlightLabel}</figcaption>}
      </figure>
    )}
  </section>
);

const Collections: React.FC<{ s: AboutSection }> = ({ s }) => (
  <section className="bg-[#FBEBD0]">
    <div className={`${WRAP} py-16 sm:py-24`}>
      <div className="max-w-2xl mx-auto text-center">
        <Eyebrow text={s.eyebrow} />
        <Heading text={s.title} className={H2} />
        {s.paragraphs.map((p, i) => <p key={i} className={`mt-4 ${BODY}`}>{p}</p>)}
      </div>
      <ul className="mt-10 grid gap-4 sm:gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {s.items.map((item, i) => (
          <li key={i}>
            <AboutLink
              to={item.link || '/shop'}
              className="group flex h-full flex-col overflow-hidden rounded-3xl bg-[#FFFBF3] border border-[#9A5608]/25 hover:border-[#9A5608] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4A1210]"
            >
              <BlogCover post={{ title: item.title, tags: [], image: item.image ? { url: item.image, alt: '' } : null }} className="w-full aspect-[8/5]" />
              <div className="flex flex-1 flex-col p-5">
                <h3 className="font-serif font-bold text-[23px] leading-tight text-[#4A1210]">{item.title}</h3>
                <p className="mt-2 text-sm text-[#5C4A3E] leading-relaxed">{item.text}</p>
                <span className="mt-auto pt-5 inline-flex items-center gap-1.5 text-sm font-bold text-[#8A5207]">
                  {item.buttonLabel || 'Explore'} <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </span>
              </div>
            </AboutLink>
          </li>
        ))}
      </ul>
      <Buttons s={s} className="mt-10" />
    </div>
  </section>
);

const Values: React.FC<{ s: AboutSection }> = ({ s }) => (
  <section className={`${WRAP} py-16 sm:py-24`}>
    <Eyebrow text={s.eyebrow} />
    <Heading text={s.title} className={`${H2} max-w-2xl`} />
    <ol className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
      {s.items.map((item, i) => (
        <li key={i} className="border-t-2 border-[#9A5608] pt-5">
          <span className="font-serif text-4xl font-bold text-[#9A5608]">{String(i + 1).padStart(2, '0')}</span>
          <h3 className="mt-3 font-serif font-bold text-2xl leading-tight text-[#4A1210]">{item.title}</h3>
          <p className="mt-2 text-sm text-[#5C4A3E] leading-relaxed">{item.text}</p>
        </li>
      ))}
    </ol>
  </section>
);

const Kashi: React.FC<{ s: AboutSection }> = ({ s }) => (
  <section className="relative overflow-hidden bg-[#4A1210] text-[#FFF1D6]">
    <div className={`${WRAP} pt-16 sm:pt-24 grid gap-6 lg:grid-cols-12 lg:gap-12`}>
      <div className="lg:col-span-5">
        <Eyebrow text={s.eyebrow} light />
        <Heading text={s.title} className={H2} light stacked />
      </div>
      <div className="lg:col-span-7 space-y-4 text-[15px] sm:text-base leading-[1.8] text-[#FFF1D6]/85">
        {s.paragraphs.map((p, i) => <p key={i}>{p}</p>)}
      </div>
    </div>
    {s.image ? (
      <div className={`${WRAP} py-12`}>
        <img src={s.image} alt="" loading="lazy" className="w-full max-h-[460px] object-cover rounded-3xl" />
      </div>
    ) : (
      <GhatSkyline className="block w-full h-36 sm:h-52 lg:h-64 mt-10 text-vedic-gold" />
    )}
  </section>
);

const Commitment: React.FC<{ s: AboutSection }> = ({ s }) => (
  <section className={`${WRAP} py-16 sm:py-24 grid gap-8 lg:grid-cols-12 lg:gap-12`}>
    <div className="lg:col-span-5">
      <div className="lg:sticky lg:top-48">
        <Eyebrow text={s.eyebrow} />
        <Heading text={s.title} className={H2} />
        {s.paragraphs.map((p, i) => <p key={i} className={`mt-4 ${BODY}`}>{p}</p>)}
      </div>
    </div>
    <ul className="lg:col-span-7 divide-y divide-[#9A5608]/20 rounded-3xl bg-[#FFFBF3] border border-[#9A5608]/25 px-5 sm:px-8">
      {s.items.map((item, i) => (
        <li key={i} className="flex gap-4 py-6">
          <span className="mt-0.5 w-8 h-8 shrink-0 rounded-full bg-[#9A5608] text-white flex items-center justify-center">
            <Check className="w-4 h-4" strokeWidth={3} />
          </span>
          <div>
            <h3 className="font-serif font-bold text-[23px] leading-tight text-[#4A1210]">{item.title}</h3>
            <p className="mt-1.5 text-sm text-[#5C4A3E] leading-relaxed">{item.text}</p>
          </div>
        </li>
      ))}
    </ul>
  </section>
);

const Cta: React.FC<{ s: AboutSection }> = ({ s }) => (
  <section className={`${WRAP} pb-24 md:pb-20`}>
    <div className="relative overflow-hidden rounded-3xl bg-[#FBEBD0] px-6 py-14 sm:py-20 text-center">
      <Mandala className="-left-32 sm:-left-44 -top-32 sm:-top-44 text-[#D9A24B]/60" />
      <Mandala className="-right-32 sm:-right-44 -bottom-32 sm:-bottom-44 text-[#D9A24B]/60" />
      <div className="relative">
        <Lotus className="mb-4" />
        <Eyebrow text={s.eyebrow} />
        <Heading text={s.title} className={H2} />
        <div className={`mt-4 space-y-1 max-w-xl mx-auto ${BODY}`}>
          {s.paragraphs.map((p, i) => <p key={i}>{p}</p>)}
        </div>
        <Buttons s={s} className="mt-8" />
      </div>
    </div>
  </section>
);

const SECTIONS = [
  ['hero', AboutHero], ['intro', Intro], ['story', Story], ['philosophy', Philosophy], ['collections', Collections],
  ['values', Values], ['kashi', Kashi], ['commitment', Commitment], ['cta', Cta],
] as const;

/** /about — every section is editable in Shopify (see services/aboutService.ts). The footer is the site's own. */
export const AboutPage: React.FC = () => {
  const [content, setContent] = useState<AboutContent | null>(null);

  useEffect(() => {
    let live = true;
    getAboutContent().then((next) => live && setContent(next));
    return () => {
      live = false;
    };
  }, []);

  usePageMeta(content ? 'About Us | Veda Store' : '', content?.hero.paragraphs[0] ?? '');

  if (!content) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center bg-vedic-ivory" role="status" aria-label="Loading">
        <div className="w-10 h-10 rounded-full border-2 border-vedic-gold/30 border-t-vedic-gold animate-spin" />
      </div>
    );
  }

  return (
    <div className="bg-vedic-ivory text-vedic-dark">
      {SECTIONS.map(([key, Section]) => content[key].visible && <Section key={key} s={content[key]} />)}
    </div>
  );
};