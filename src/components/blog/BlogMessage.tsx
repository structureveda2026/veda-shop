import React from 'react';

/** Empty, not-found and connection states of the blog. */
export const BlogMessage: React.FC<{ title: string; text: string; children?: React.ReactNode }> = ({ title, text, children }) => (
  <div className="py-16 sm:py-20 text-center max-w-md mx-auto px-4">
    <h2 className="font-serif font-bold text-2xl sm:text-3xl text-vedic-dark">{title}</h2>
    <p className="mt-3 text-sm text-vedic-muted leading-relaxed">{text}</p>
    <div className="mt-6 flex flex-wrap justify-center gap-3">{children}</div>
  </div>
);

export const blogButton =
  'inline-flex items-center justify-center gap-2 min-h-[44px] px-6 rounded-full bg-vedic-gold hover:bg-vedic-goldDark text-vedic-dark text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vedic-goldDeep focus-visible:ring-offset-2';