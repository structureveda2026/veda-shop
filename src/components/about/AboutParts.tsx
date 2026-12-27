import React from 'react';

/* Pieces taken from the About banner: maroon + bronze lettering, lotus divider, corner mandalas, bronze buttons. */

export const ABOUT_BTN =
  'inline-flex items-center justify-center gap-[0.6em] rounded-full font-semibold whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4A1210] focus-visible:ring-offset-2';
export const SOLID = 'bg-[#9A5608] hover:bg-[#7E4505] text-white';
export const OUTLINE = 'border border-[#9A5608] bg-white/50 hover:bg-white text-[#2B1108]';

/** "First sentence. Second sentence." → the second one in bronze, like the banner. */
export const Heading: React.FC<{ text: string; as?: 'h1' | 'h2'; className?: string; stacked?: boolean; light?: boolean }> = ({
  text, as: Tag = 'h2', className = '', stacked = false, light = false,
}) => {
  const match = text.match(/^(.+?[.!?])\s+(.+)$/);
  return (
    <Tag className={`font-serif font-bold [text-wrap:balance] ${light ? 'text-[#FFF1D6]' : 'text-[#4A1210]'} ${className}`}>
      {match ? (
        <>
          {match[1]}{' '}
          <span className={`${stacked ? 'block' : ''} ${light ? 'text-vedic-gold' : 'text-[#9A5608]'}`}>{match[2]}</span>
        </>
      ) : (
        text
      )}
    </Tag>
  );
};

export const Lotus: React.FC<{ light?: boolean; className?: string }> = ({ light, className = '' }) => (
  <div aria-hidden="true" className={`flex items-center justify-center gap-4 ${light ? 'text-vedic-gold' : 'text-[#9A5608]'} ${className}`}>
    <span className="h-px w-16 sm:w-24 bg-current opacity-60" />
    <svg viewBox="0 0 64 42" className="w-11 h-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
      <path d="M32 3C22 14 22 28 32 38C42 28 42 14 32 3Z" />
      <path d="M24 16C19 12 15 11 13 11C12 24 19 34 32 38C45 34 52 24 51 11C49 11 45 12 40 16" />
      <path d="M13 21C8 20 5 21 2 23C7 33 18 39 32 38C46 39 57 33 62 23C59 21 56 20 51 21" />
    </svg>
    <span className="h-px w-16 sm:w-24 bg-current opacity-60" />
  </div>
);

/** Large mandala, meant to be cut off by the corner of its section. */
export const Mandala: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg aria-hidden="true" viewBox="-150 -150 300 300" className={`absolute pointer-events-none w-64 h-64 sm:w-96 sm:h-96 ${className}`} fill="none" stroke="currentColor" strokeWidth="1.3">
    {[20, 46, 86, 128].map((r) => <circle key={r} r={r} />)}
    {([[8, 20, 46, 9], [16, 46, 86, 10], [24, 86, 128, 12], [36, 128, 146, 8]] as const).map(([n, a, b, w]) =>
      Array.from({ length: n }, (_, i) => (
        <path key={`${n}-${i}`} transform={`rotate(${(i * 360) / n})`} d={`M0 ${-a}C${-w * 1.4} ${-(a + (b - a) * 0.4)} ${-w * 0.7} ${-(a + (b - a) * 0.8)} 0 ${-b}C${w * 0.7} ${-(a + (b - a) * 0.8)} ${w * 1.4} ${-(a + (b - a) * 0.4)} 0 ${-a}Z`} />
      ))
    )}
  </svg>
);