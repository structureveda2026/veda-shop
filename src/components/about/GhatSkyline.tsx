import React from 'react';

/* The Kashi riverfront in line: temple spires and chhatris above the ghat steps, the Ganga below. */

const temple = (x: number, w: number, h: number) => {
  const base = 150;
  const top = base - h;
  const neck = top + 14;
  return `M${x - w / 2} ${base}V${base - h * 0.28}H${x - w * 0.38}C${x - w * 0.36} ${base - h * 0.62} ${x - w * 0.2} ${neck + 8} ${x - 6} ${neck}H${x + 6}C${x + w * 0.2} ${neck + 8} ${x + w * 0.36} ${base - h * 0.62} ${x + w * 0.38} ${base - h * 0.28}H${x + w / 2}V${base}M${x - 9} ${neck}C${x - 9} ${neck - 9} ${x + 9} ${neck - 9} ${x + 9} ${neck}M${x} ${neck - 7}V${top - 12}l14 4-14 5M${x - w * 0.14} ${base}v-14a${w * 0.14} ${w * 0.14} 0 0 1 ${w * 0.28} 0v14`;
};

const chhatri = (x: number) =>
  `M${x - 24} 150V112M${x + 24} 150V112M${x - 8} 150v-26a8 8 0 0 1 16 0v26M${x - 30} 112H${x + 30}M${x - 24} 112C${x - 24} 88 ${x - 6} 90 ${x} 78C${x + 6} 90 ${x + 24} 88 ${x + 24} 112M${x} 78v-10`;

const wall = (x: number, n: number) =>
  `M${x} 150v-30h${n * 22}v30` + Array.from({ length: n }, (_, i) => `M${x + 5 + i * 22} 150v-13a6 6 0 0 1 12 0v13`).join('');

const DRAWING = [
  wall(10, 4), temple(140, 60, 96), chhatri(215), temple(292, 74, 130), wall(345, 3), chhatri(455),
  temple(540, 56, 88), temple(610, 92, 138), temple(678, 52, 80), wall(720, 5), chhatri(875),
  temple(955, 70, 118), wall(1005, 3), chhatri(1110), temple(1175, 60, 92),
].join('');

export const GhatSkyline: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg viewBox="0 0 1220 200" preserveAspectRatio="xMidYMax slice" className={className} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d={DRAWING} />
    <path d="M0 150H1220M0 158H1220M0 166H1220" />
    <path opacity=".6" d={[180, 192].map((y, i) => `M${i * 30} ${y}` + 'q15 -6 30 0t30 0 '.repeat(20)).join('')} />
  </svg>
);