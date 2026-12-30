import React from 'react';

/*
 * Small shaded pictures of the real things (bead, stone, bracelet, copper yantra, brass diya, bell), drawn as SVG so they stay
 * sharp at any size and need no image files. A `logo` picture on the category's home_category entry in Shopify replaces them.
 */

const TAU = Math.PI * 2;
const f = (n: number) => n.toFixed(1);
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const at = (cx: number, cy: number, r: number, turn: number) => [cx + r * Math.sin(turn * TAU), cy - r * Math.cos(turn * TAU)] as const;
const poly = (points: (readonly [number, number])[]) => points.map(([x, y]) => `${f(x)},${f(y)}`).join(' ');

const Stops: React.FC<{ colors: [offset: number, color: string][] }> = ({ colors }) => (
  <>{colors.map(([offset, color]) => <stop key={offset} offset={`${offset}%`} stopColor={color} />)}</>
);

const Shadow: React.FC<{ y: number; rx?: number }> = ({ y, rx = 54 }) => <ellipse cx="100" cy={y} rx={rx} ry="7" fill="#5C3A08" opacity=".2" />;

/* Knobbly skin of a five-faced bead: bumps placed on a sphere, leaving the grooves between the faces free. */
const BUMPS = range(9).flatMap((row) => {
  const lat = ((row + 0.5) / 9 - 0.5) * Math.PI * 0.94;
  return range(28).flatMap((i) => {
    const wobble = Math.sin(row * 12.9 + i * 78.2) * 0.5;
    const lon = ((i + (row % 2) / 2 + wobble * 0.35) / 28) * TAU;
    const groove = Math.abs((((lon / TAU) * 5 + 0.5) % 1) - 0.5);
    const depth = Math.cos(lat) * Math.cos(lon);
    if (depth < 0.12 || groove < 0.1) return [];
    return [{ x: 100 + 70 * Math.cos(lat) * Math.sin(lon), y: 102 + 72 * Math.sin(lat), r: 3.4 + 3.2 * depth + wobble * 1.4, depth }];
  });
});
const GROOVES = [-1, 0, 1].map((k) => Math.sin((k / 5) * TAU) * 70);

const Rudraksha = () => (
  <>
    <defs>
      <radialGradient id="art-bead" cx="38%" cy="32%" r="72%"><Stops colors={[[0, '#C9814A'], [45, '#8F4A22'], [100, '#4A1F0C']]} /></radialGradient>
    </defs>
    <Shadow y={179} />
    <ellipse cx="100" cy="102" rx="73" ry="75" fill="url(#art-bead)" />
    {BUMPS.map((b, i) => (
      <g key={i}>
        <ellipse cx={f(b.x + 1.3)} cy={f(b.y + 1.6)} rx={f(b.r * (0.45 + 0.55 * b.depth))} ry={f(b.r)} fill="#3E190A" opacity=".55" />
        <ellipse cx={f(b.x - 0.6)} cy={f(b.y - 0.8)} rx={f(b.r * (0.4 + 0.45 * b.depth))} ry={f(b.r * 0.8)} fill={b.x + b.y < 185 ? '#D79158' : '#A65B2E'} opacity=".85" />
      </g>
    ))}
    {GROOVES.map((x) => (
      <path key={x} d={`M100 30Q${f(100 + x * 1.33)} 102 100 174`} fill="none" stroke="#321206" strokeWidth="4.5" strokeLinecap="round" />
    ))}
    <ellipse cx="100" cy="31" rx="13" ry="6" fill="#5B2A12" />
    <ellipse cx="100" cy="31" rx="6.5" ry="3" fill="#1F0A03" />
  </>
);

const BLUES = ['#8FC4FF', '#2F6FE0', '#1B49B4', '#5B9BF5', '#123890', '#3E82EE', '#0F2F7D', '#6FAEFA'];
const Gem = () => {
  const outer = range(16).map((i) => at(100, 100, 82, i / 16));
  const mid = range(8).map((i) => at(100, 100, 60, i / 8 + 1 / 16));
  const table = range(8).map((i) => at(100, 100, 38, i / 8));
  return (
    <>
      <defs>
        <linearGradient id="art-table" x1="0" y1="0" x2="1" y2="1"><Stops colors={[[0, '#CFE6FF'], [40, '#5C9DF8'], [100, '#1C4DBB']]} /></linearGradient>
      </defs>
      <Shadow y={184} />
      <polygon points={poly(outer)} fill="#1B49B4" />
      {range(8).map((i) => {
        const [a, b, c] = [outer[(2 * i) % 16], outer[2 * i + 1], outer[(2 * i + 2) % 16]];
        const [m, prev] = [mid[i], mid[(i + 7) % 8]];
        const [t, next] = [table[i], table[(i + 1) % 8]];
        return (
          <g key={i} stroke="#DCEBFF" strokeOpacity=".45" strokeWidth=".8" strokeLinejoin="round">
            <polygon points={poly([a, b, m])} fill={BLUES[i]} />
            <polygon points={poly([b, c, m])} fill={BLUES[(i + 3) % 8]} />
            <polygon points={poly([a, m, t, prev])} fill={BLUES[(i + 5) % 8]} />
            <polygon points={poly([t, m, next])} fill={BLUES[(i + 1) % 8]} />
          </g>
        );
      })}
      <polygon points={poly(table)} fill="url(#art-table)" stroke="#E8F2FF" strokeOpacity=".7" />
      <polygon points={poly([table[6], table[7], table[0], [92, 96]])} fill="#fff" opacity=".4" />
      <path d="M150 34l3.5 10.5L164 48l-10.500 3.500L150 62l-3.500-10.500L136 48l10.500-3.500z" fill="#fff" />
    </>
  );
};

const Beads: React.FC<{ n: number; cx?: number; cy?: number; rx: number; ry: number; r: number; fill: (i: number) => string }> = ({ n, cx = 100, cy = 100, rx, ry, r, fill }) => (
  <>
    {range(n).map((i) => {
      const a = (i / n) * TAU;
      const [x, y] = [cx + rx * Math.sin(a), cy - ry * Math.cos(a)];
      return (
        <g key={i}>
          <circle cx={f(x)} cy={f(y)} r={r} fill={fill(i)} />
          <ellipse cx={f(x - r * 0.32)} cy={f(y - r * 0.38)} rx={f(r * 0.3)} ry={f(r * 0.2)} fill="#fff" opacity=".75" />
        </g>
      );
    })}
  </>
);

const Bracelet = () => (
  <>
    <defs>
      <radialGradient id="art-amethyst" cx="36%" cy="30%" r="75%"><Stops colors={[[0, '#E3C6FF'], [40, '#9A5BD0'], [100, '#43157A']]} /></radialGradient>
      <radialGradient id="art-gold" cx="36%" cy="30%" r="75%"><Stops colors={[[0, '#FFF3C4'], [45, '#E8AE3C'], [100, '#8A5A0C']]} /></radialGradient>
    </defs>
    <Shadow y={186} rx={50} />
    <Beads n={16} rx={68} ry={68} r={13.6} fill={(i) => (i % 4 === 0 ? 'url(#art-gold)' : 'url(#art-amethyst)')} />
  </>
);

const Mala = () => (
  <>
    <defs>
      <radialGradient id="art-seed" cx="36%" cy="30%" r="75%"><Stops colors={[[0, '#D8975F'], [45, '#93502A'], [100, '#451B0A']]} /></radialGradient>
      <linearGradient id="art-tassel" x1="0" x2="1"><Stops colors={[[0, '#B3261E'], [50, '#E5533D'], [100, '#8E1B14']]} /></linearGradient>
    </defs>
    <Beads n={26} cy={84} rx={64} ry={66} r={8.6} fill={() => 'url(#art-seed)'} />
    <circle cx="100" cy="153" r="11" fill="url(#art-seed)" />
    <path d="M93 164h14l7 30H86z" fill="url(#art-tassel)" />
    <path d="M92 168h16" stroke="#F2C14E" strokeWidth="4" />
  </>
);

const Yantra = () => {
  const tri = (r: number, down = false, dy = 0) => poly([0, 1, 2].map((i) => at(100, 100 + dy, r, i / 3 + (down ? 0.5 : 0))));
  return (
    <>
      <defs>
        <linearGradient id="art-copper" x1="0" y1="0" x2="1" y2="1"><Stops colors={[[0, '#FFDDB0'], [30, '#E79A5B'], [55, '#C46F35'], [78, '#EBA567'], [100, '#8F4516']]} /></linearGradient>
        <radialGradient id="art-disc" cx="40%" cy="35%" r="75%"><Stops colors={[[0, '#FFE9C2'], [60, '#EDAE66'], [100, '#C9763A']]} /></radialGradient>
      </defs>
      <Shadow y={186} rx={70} />
      <rect x="20" y="18" width="160" height="160" rx="6" fill="#7A3A12" />
      <rect x="20" y="15" width="160" height="160" rx="6" fill="url(#art-copper)" />
      <g transform="translate(0 -5)" fill="none" stroke="#6B2A0A" strokeLinejoin="round">
        <path d="M32 32h50v-7h36v7h50v50h7v36h-7v50h-50v7H82v-7H32v-50h-7V82h7z" strokeWidth="2.600" />
        <circle cx="100" cy="100" r="62" fill="url(#art-disc)" strokeWidth="2.400" />
        {range(16).map((i) => <path key={i} d="M100 39.500C93 46 93 52 100 58C107 52 107 46 100 39.500Z" strokeWidth="1.600" fill="#F7CD8F" transform={`rotate(${i * 22.5} 100 100)`} />)}
        <circle cx="100" cy="100" r="41" strokeWidth="2" />
        <g strokeWidth="2">
          <polygon points={tri(39)} /><polygon points={tri(39, true)} />
          <polygon points={tri(27, false, 2)} /><polygon points={tri(27, true, -2)} />
          <polygon points={tri(14, true)} />
        </g>
        <circle cx="100" cy="100" r="3" fill="#6B2A0A" />
      </g>
    </>
  );
};

const Diya = () => (
  <>
    <defs>
      <radialGradient id="art-glow"><stop offset="0%" stopColor="#FFB52E" stopOpacity=".75" /><stop offset="100%" stopColor="#FFB52E" stopOpacity="0" /></radialGradient>
      <linearGradient id="art-flame" x1="0" y1="0" x2="0" y2="1"><Stops colors={[[0, '#FF8A1F'], [55, '#FFC933'], [100, '#FFF6D0']]} /></linearGradient>
      <linearGradient id="art-brass" x1="0" x2="1"><Stops colors={[[0, '#8A5A0C'], [22, '#F6D174'], [42, '#D7952A'], [68, '#FBE199'], [100, '#7C4C08']]} /></linearGradient>
    </defs>
    <circle cx="100" cy="66" r="62" fill="url(#art-glow)" />
    <Shadow y={184} />
    <path d="M78 146h44l6 14c10 3 18 9 20 18H52c2-9 10-15 20-18z" fill="url(#art-brass)" />
    <path d="M52 178h96v5H52z" fill="#7C4C08" />
    <path d="M22 106H178C172 138 144 152 100 152C56 152 28 138 22 106Z" fill="url(#art-brass)" />
    <ellipse cx="100" cy="106" rx="78" ry="14" fill="#F9DD90" />
    <ellipse cx="100" cy="107" rx="68" ry="10" fill="#8A4E0A" />
    <ellipse cx="100" cy="109" rx="60" ry="7" fill="#D98F1E" />
    <path d="M98 88h4v20h-4z" fill="#4A2A10" />
    <path d="M100 18C84 46 78 60 78 74C78 88 88 97 100 97C112 97 122 88 122 74C122 60 116 46 100 18Z" fill="url(#art-flame)" />
    <path d="M100 56C92 68 90 74 90 81C90 89 95 94 100 94C105 94 110 89 110 81C110 74 108 68 100 56Z" fill="#FFFBE6" />
  </>
);

const Bell = () => (
  <>
    <defs>
      <linearGradient id="art-bell" x1="0" x2="1"><Stops colors={[[0, '#7C4C08'], [20, '#F3C962'], [38, '#FFF0B8'], [58, '#D7952A'], [80, '#F0C25A'], [100, '#6E4206']]} /></linearGradient>
    </defs>
    <Shadow y={186} rx={60} />
    <circle cx="100" cy="24" r="11" fill="none" stroke="url(#art-bell)" strokeWidth="7" />
    <rect x="92" y="34" width="16" height="12" rx="3" fill="url(#art-bell)" />
    <circle cx="100" cy="170" r="12" fill="url(#art-bell)" />
    <path d="M72 58C76 47 88 43 100 43C112 43 124 47 128 58C134 78 134 104 142 126C148 141 158 146 164 154H36C42 146 52 141 58 126C66 104 66 78 72 58Z" fill="url(#art-bell)" />
    <path d="M30 154H170C171 163 164 168 156 168H44C36 168 29 163 30 154Z" fill="url(#art-bell)" />
    <path d="M30 154H170" stroke="#6E4206" strokeWidth="2" opacity=".6" />
    <path d="M70 66Q100 74 130 66M59 122Q100 134 141 122M56 129Q100 141 144 129" fill="none" stroke="#6E4206" strokeWidth="2.400" opacity=".65" />
  </>
);

const ART: Record<string, React.FC> = {
  rudraksha: Rudraksha,
  'rudraksha-kavach': Mala,
  mala: Mala,
  gemstones: Gem,
  bracelets: Bracelet,
  yantra: Yantra,
  'puja-kits': Diya,
  'puja-samagri': Diya,
};

export const CategoryArt: React.FC<{ category: string; className?: string }> = ({ category, className }) => {
  const Art = ART[category] ?? Bell;
  return (
    <svg viewBox="0 0 200 200" className={className} aria-hidden="true">
      <Art />
    </svg>
  );
};