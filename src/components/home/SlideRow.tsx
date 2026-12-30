import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

/**
 * A row that slides: swipe on touch screens, arrows at the sides on larger ones. An arrow disappears when there is nothing
 * more on its side, and a row that fits is simply centred.
 */
export const SlideRow: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => {
  const rowRef = useRef<HTMLUListElement>(null);
  const [edges, setEdges] = useState({ start: true, end: true });

  const measure = useCallback(() => {
    const el = rowRef.current;
    if (!el) return;
    const start = el.scrollLeft < 8;
    const end = el.scrollLeft + el.clientWidth > el.scrollWidth - 8;
    setEdges((prev) => (prev.start === start && prev.end === end ? prev : { start, end }));
  }, []);

  useEffect(() => {
    measure();
    const el = rowRef.current;
    if (!el) return;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [measure, children]);

  const slide = (direction: 1 | -1) => {
    const el = rowRef.current;
    if (!el) return;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollBy({ left: direction * el.clientWidth * 0.9, behavior: calm ? 'auto' : 'smooth' });
  };

  const arrow =
    'hidden md:flex absolute top-1/2 -translate-y-1/2 z-10 w-12 h-12 items-center justify-center rounded-full bg-white border border-vedic-gold text-vedic-dark shadow-[0_6px_18px_rgba(26,26,26,0.14)] hover:bg-vedic-gold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vedic-goldDeep';

  return (
    <div className="relative">
      <ul
        ref={rowRef}
        onScroll={measure}
        aria-label={label}
        className="flex gap-3 md:gap-5 overflow-x-auto snap-x snap-mandatory no-scrollbar -mx-4 px-4 scroll-px-4 sm:mx-0 sm:px-0 sm:scroll-px-0 py-2 [&>*:first-child]:ml-auto [&>*:last-child]:mr-auto"
      >
        {children}
      </ul>
      {!edges.start && (
        <button type="button" onClick={() => slide(-1)} aria-label={`${label}: previous`} className={`${arrow} -left-3 xl:-left-6`}>
          <ChevronLeft className="w-5 h-5" />
        </button>
      )}
      {!edges.end && (
        <button type="button" onClick={() => slide(1)} aria-label={`${label}: next`} className={`${arrow} -right-3 xl:-right-6`}>
          <ChevronRight className="w-5 h-5" />
        </button>
      )}
    </div>
  );
};