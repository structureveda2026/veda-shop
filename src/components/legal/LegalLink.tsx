import React from 'react';
import { openLegal } from '../../lib/legal';
import type { LegalType } from '../../data/legalContent';

/**
 * A link that opens the Privacy Policy / Terms as a popup. Keeps a real href, so
 * "open in new tab", right-click and crawlers still reach /policies/privacy and /policies/terms.
 */
export const LegalLink: React.FC<{ type: LegalType; className?: string; children?: React.ReactNode; onBeforeOpen?: () => void }> = ({
  type,
  className,
  children,
  onBeforeOpen,
}) => (
  <a
    href={`/policies/${type}`}
    className={className}
    onClick={(e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return;
      e.preventDefault();
      onBeforeOpen?.();
      openLegal(type);
    }}
  >
    {children ?? (type === 'privacy' ? 'Privacy Policy' : 'Terms & Conditions')}
  </a>
);