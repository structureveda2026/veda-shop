import React from 'react';

/** Three small illustrated faces, overlapping, shown beside the review count (decorative — not real customers). */
const Face: React.FC<{ bg: string; skin: string; hair: string; kind: 'long' | 'short' | 'cap'; shirt: string }> = ({ bg, skin, hair, kind, shirt }) => (
  <svg viewBox="0 0 40 40" className="w-full h-full" aria-hidden="true">
    <rect width="40" height="40" fill={bg} />
    <ellipse cx="20" cy="39" rx="14" ry="9" fill={shirt} />
    {kind === 'long' && <path d="M9.5 22C8 7 32 7 30.5 22L30.5 31 26 31 26 20 14 20 14 31 9.5 31Z" fill={hair} />}
    <rect x="17.5" y="24" width="5" height="6" rx="2" fill={skin} />
    <ellipse cx="20" cy="19" rx="7.6" ry="8.4" fill={skin} />
    {kind === 'long' && <path d="M12 18Q20 7 28 18Q21 13.5 12 18Z" fill={hair} />}
    {kind === 'short' && <path d="M11.8 17.5Q12 9 20 9Q28 9 28.2 17.5Q24 13 20 13Q16 13 11.8 17.5Z" fill={hair} />}
    {kind === 'cap' && (
      <>
        <path d="M11.6 17Q12 8.6 20 8.6Q28 8.6 28.4 17Q24 12.6 20 12.6Q16 12.6 11.6 17Z" fill={hair} />
        <path d="M14 25Q20 33 26 25Q24 29 20 29Q16 29 14 25Z" fill={hair} opacity="0.85" />
      </>
    )}
    <circle cx="16.9" cy="19.4" r="1" fill="#2B1B17" />
    <circle cx="23.1" cy="19.4" r="1" fill="#2B1B17" />
    <path d="M17.2 23Q20 25.4 22.8 23" stroke="#8A4B3C" strokeWidth="1.1" fill="none" strokeLinecap="round" />
  </svg>
);

/**
 * Put 3 real photos in /public/reviewers/ as r1.jpg, r2.jpg, r3.jpg (square, ~120x120).
 * Until a photo exists, the illustrated face is shown instead.
 */
const FACES = [
  { src: '/reviewers/r1.jpg', bg: '#F8E3D3', skin: '#F1C6A2', hair: '#2B1B17', shirt: '#C2476B', kind: 'long' as const },
  { src: '/reviewers/r2.jpg', bg: '#DCE8F5', skin: '#E2AE86', hair: '#3A2A22', shirt: '#2F5D8C', kind: 'short' as const },
  { src: '/reviewers/r3.jpg', bg: '#E8E2F3', skin: '#B9805A', hair: '#1E1613', shirt: '#6B7A3A', kind: 'cap' as const },
];

const Avatar: React.FC<(typeof FACES)[number]> = ({ src, ...face }) => {
  const [failed, setFailed] = React.useState(false);
  return (
    <span className="w-8 h-8 rounded-full overflow-hidden ring-2 ring-white shadow-sm bg-vedic-sand">
      {failed ? (
        <Face {...face} />
      ) : (
        <img src={src} alt="" loading="lazy" onError={() => setFailed(true)} className="w-full h-full object-cover" />
      )}
    </span>
  );
};

export const ReviewerAvatars: React.FC<{ className?: string }> = ({ className = '' }) => (
  <span className={`flex -space-x-2.5 ${className}`} aria-hidden="true">
    {FACES.map((f) => (
      <Avatar key={f.src} {...f} />
    ))}
  </span>
);