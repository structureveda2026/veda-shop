import React from 'react';
import { Link } from 'react-router-dom';
import { toAppPath } from '../../services/blogService';

/** A link typed in Shopify: "/shop" stays in the app, "#story" scrolls to that section, full URLs open normally. */
export const AboutLink: React.FC<{ to: string; className?: string; children: React.ReactNode }> = ({ to, className, children }) => {
  if (to.startsWith('#')) {
    return (
      <a
        href={to}
        className={className}
        onClick={(e) => {
          e.preventDefault();
          document.getElementById(to.slice(1))?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }}
      >
        {children}
      </a>
    );
  }
  if (/^(mailto|tel):/i.test(to)) return <a href={to} className={className}>{children}</a>;
  if (/^https?:/i.test(to)) {
    const own = toAppPath(to);
    return own ? (
      <Link to={own} className={className}>{children}</Link>
    ) : (
      <a href={to} className={className} target="_blank" rel="noopener noreferrer">{children}</a>
    );
  }
  return <Link to={`/${to.replace(/^\/+/, '')}`} className={className}>{children}</Link>;
};