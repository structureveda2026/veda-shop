import React from 'react';
import { HomeSection, SectionHeader } from './HomeSection';
import { resolveIcon } from './homeIcons';
import type { SectionContent, ValueItem } from '../../services/homeService';

/** "Why Veda Store?" — six short promises. */
export const HomeWhy: React.FC<{ content: SectionContent; items: ValueItem[] }> = ({ content, items }) => {
  if (!items.length) return null;
  return (
    <HomeSection id="why-veda-store" tone="white">
      <SectionHeader eyebrow={content.eyebrow} title={content.title} description={content.description} />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-10 gap-y-8">
        {items.map((item) => {
          const Icon = resolveIcon(item.icon);
          return (
            <div key={item.id} className="flex gap-4">
              <Icon className="w-7 h-7 shrink-0 mt-0.5 text-vedic-goldDeep" strokeWidth={1.5} aria-hidden="true" />
              <div>
                <h3 className="font-serif font-bold text-[22px] leading-tight text-vedic-dark">{item.title}</h3>
                {item.description && <p className="mt-1.5 text-sm leading-relaxed text-vedic-muted">{item.description}</p>}
              </div>
            </div>
          );
        })}
      </div>
    </HomeSection>
  );
};