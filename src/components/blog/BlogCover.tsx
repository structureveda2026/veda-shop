import React, { useState } from 'react';
import type { BlogPostSummary } from '../../services/blogService';

/* Posts without a featured image get a drawing of their subject instead of an empty box. */

export type Motif = 'rudraksha' | 'gem' | 'yantra' | 'diya' | 'mala' | 'lotus';

const MOTIFS: [RegExp, Motif][] = [
  [/bracelet|mala\b/i, 'mala'],
  [/rudraksha|mukhi/i, 'rudraksha'],
  [/gem|stone|sapphire|ruby|rashi|ratna/i, 'gem'],
  [/yantra|vastu/i, 'yantra'],
  [/puja|pooja|ritual|festival|diya|mantra/i, 'diya'],
];

const PALETTE: Record<Motif, { bg: string; line: string; fill: string }> = {
  rudraksha: { bg: '#F5B041', line: '#5C3A08', fill: '#E9A331' },
  gem: { bg: '#FFE9B8', line: '#9A6B14', fill: '#FFF5DE' },
  yantra: { bg: '#2C2C2C', line: '#F5B041', fill: '#3A342A' },
  diya: { bg: '#E9A331', line: '#4A2E06', fill: '#FFF5DE' },
  mala: { bg: '#F4E3BF', line: '#9A6B14', fill: '#F5B041' },
  lotus: { bg: '#FFF5DE', line: '#9A6B14', fill: '#F4EFE6' },
};

const ring = (n: number) => Array.from({ length: n }, (_, i) => (i * 360) / n);
const at = (deg: number, r: number) => {
  const a = ((deg - 90) * Math.PI) / 180;
  return [200 + r * Math.cos(a), 125 + r * Math.sin(a)] as const;
};
const polygon = (n: number, r: number, turn = 0) => ring(n).map((d) => at(d + turn, r).map((v) => v.toFixed(1)).join(',')).join(' ');

export const Drawing: React.FC<{ motif: Motif; fill: string }> = ({ motif, fill }) => {
  switch (motif) {
    case 'rudraksha': // five faces (mukhi) meeting at the centre
      return (
        <>
          <path
            d={`M${ring(5).map((d) => {
              const [x, y] = at(d + 36, 82);
              const [cx, cy] = at(d + 72, 122);
              const [nx, ny] = at(d + 108, 82);
              return `${x} ${y} Q${cx} ${cy} ${nx} ${ny}`;
            }).join(' L')} Z`}
            fill={fill}
          />
          {ring(5).map((d) => (
            <g key={d} transform={`rotate(${d} 200 125)`}>
              <path d="M200 115 Q194 80 200 43" transform="rotate(36 200 125)" />
              <path d="M200 98 C178 88 178 58 200 42 C222 58 222 88 200 98Z" />
              <path d="M200 86 C190 80 190 64 200 55 C210 64 210 80 200 86Z" />
            </g>
          ))}
          <circle cx="200" cy="125" r="10" />
        </>
      );
    case 'gem': // brilliant cut seen from above
      return (
        <>
          <polygon points={polygon(8, 100, 22.5)} fill={fill} />
          <polygon points={polygon(8, 72)} />
          <polygon points={polygon(8, 46, 22.5)} />
          {ring(8).map((d) => {
            const [ax, ay] = at(d + 22.5, 100);
            const [bx, by] = at(d, 72);
            const [cx, cy] = at(d + 45, 72);
            const [ex, ey] = at(d + 22.5, 46);
            return <path key={d} d={`M${bx} ${by}L${ax} ${ay}L${cx} ${cy}L${ex} ${ey}L${bx} ${by}`} />;
          })}
        </>
      );
    case 'yantra':
      return (
        <>
          <path d="M100 25h75v-10h50v10h75v75h10v50h-10v75h-75v10h-50v-10h-75v-75h-10v-50h10z" fill={fill} />
          {ring(16).map((d) => (
            <path key={d} d="M200 40 C188 48 188 58 200 66 C212 58 212 48 200 40Z" transform={`rotate(${d} 200 125)`} />
          ))}
          <circle cx="200" cy="125" r="60" />
          {[54, 38, 22].map((r) => (
            <React.Fragment key={r}>
              <polygon points={polygon(3, r)} />
              <polygon points={polygon(3, r, 180)} />
            </React.Fragment>
          ))}
          <circle cx="200" cy="125" r="3" fill="currentColor" />
        </>
      );
    case 'diya':
      return (
        <>
          {ring(24).map((d) => (
            <path key={d} d="M200 -35V-10" transform={`rotate(${d} 200 95)`} opacity=".45" />
          ))}
          <path d="M200 38 C172 78 172 112 200 130 C228 112 228 78 200 38Z" fill={fill} />
          <path d="M200 78 C189 95 189 112 200 122 C211 112 211 95 200 78Z" />
          <path d="M96 138 H304 C296 188 250 206 200 206 C150 206 104 188 96 138Z" fill={fill} />
          <path d="M112 156 C150 172 250 172 288 156 M160 206 C160 216 240 216 240 206" />
        </>
      );
    case 'mala':
      return (
        <>
          {ring(24).map((d) => {
            const [cx, cy] = at(d, 88);
            return (
              <g key={d}>
                <circle cx={cx} cy={cy} r="11" fill={fill} />
                <path d={`M${cx} ${cy - 11}Q${cx - 6} ${cy} ${cx} ${cy + 11}`} />
              </g>
            );
          })}
          <circle cx="200" cy="37" r="16" fill={fill} />
          <circle cx="200" cy="37" r="7" />
        </>
      );
    default:
      return (
        <>
          {[102, 74, 46].map((r, i) => (
            <g key={r} transform={`rotate(${i * 15} 200 125)`}>
              {ring(12).map((d) => (
                <path key={d} d={`M200 125 C${180} ${125 - r * 0.5} ${186} ${125 - r * 0.85} 200 ${125 - r} C214 ${125 - r * 0.85} 220 ${125 - r * 0.5} 200 125Z`} fill={fill} transform={`rotate(${d} 200 125)`} />
              ))}
            </g>
          ))}
          <circle cx="200" cy="125" r="12" fill={fill} />
        </>
      );
  }
};

interface BlogCoverProps {
  post: Pick<BlogPostSummary, 'title' | 'tags' | 'image'>;
  /** Set for the image at the top of the page; the others load as they come into view. */
  eager?: boolean;
  className?: string;
}

export const BlogCover: React.FC<BlogCoverProps> = ({ post, eager = false, className = '' }) => {
  const [failed, setFailed] = useState(false);

  if (post.image && !failed) {
    return (
      <img
        src={post.image.url}
        alt={post.image.alt}
        loading={eager ? 'eager' : 'lazy'}
        onError={() => setFailed(true)}
        className={`object-cover bg-vedic-sand ${className}`}
      />
    );
  }

  const subject = [...post.tags, post.title].join(' ');
  const motif = MOTIFS.find(([test]) => test.test(subject))?.[1] ?? 'lotus';
  const { bg, line, fill } = PALETTE[motif];
  return (
    <div className={`overflow-hidden ${className}`} style={{ background: bg, color: line }} aria-hidden="true">
      <svg viewBox="0 0 400 250" preserveAspectRatio="xMidYMid meet" className="w-full h-full" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round">
        <Drawing motif={motif} fill={fill} />
      </svg>
    </div>
  );
};