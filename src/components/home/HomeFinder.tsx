import React from 'react';
import { ChevronRight } from 'lucide-react';
import { HomeSection, SectionHeader } from './HomeSection';
import { HomeLink } from './HomeCta';
import { resolveIcon } from './homeIcons';
import { track } from '../../lib/analytics';
import type { FinderOption, SectionContent } from '../../services/homeService';

/** "Find Your Products" — four starting points, each one a link that can be changed in Shopify (`home_finder`). */
export const HomeFinder: React.FC<{ content: SectionContent; options: FinderOption[] }> = ({ content, options }) => {
  if (!options.length) return null;
  return (
    <HomeSection id="find-your-product" tone="ivory">
      <SectionHeader title={content.title} eyebrow={content.eyebrow} description={content.description} />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 md:gap-5">
        {options.map((option) => {
          const Icon = resolveIcon(option.icon);
          return (
            <HomeLink
              key={option.id}
              href={option.href}
              onClick={() => track('finder_start', { option: option.id })}
              className="group grid grid-cols-[auto_1fr] sm:flex sm:flex-col sm:items-center gap-x-4 h-full rounded-2xl bg-white border border-vedic-gold/40 hover:border-vedic-gold p-5 sm:px-6 sm:pt-8 sm:pb-6 sm:text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vedic-goldDeep"
            >
              <span className="row-span-3 w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-vedic-card flex items-center justify-center text-vedic-goldDeep">
                <Icon className="w-6 h-6 sm:w-7 sm:h-7" strokeWidth={1.5} aria-hidden="true" />
              </span>
              <h3 className="sm:mt-5 font-serif font-bold text-[23px] leading-tight text-vedic-dark">{option.title}</h3>
              {option.description && <p className="mt-1.5 sm:mt-2 text-sm leading-relaxed text-vedic-muted">{option.description}</p>}
              <span className="mt-4 sm:mt-auto sm:pt-6 justify-self-start">
                <span className="inline-flex items-center gap-1 rounded-full bg-vedic-gold group-hover:bg-vedic-goldDark px-5 py-2.5 text-sm font-semibold text-vedic-dark transition-colors">
                  {option.ctaLabel} <ChevronRight className="w-4 h-4" aria-hidden="true" />
                </span>
              </span>
            </HomeLink>
          );
        })}
      </div>
    </HomeSection>
  );
};