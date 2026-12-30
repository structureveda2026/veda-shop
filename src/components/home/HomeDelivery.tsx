import React, { useEffect, useState } from 'react';
import { PincodeChecker } from '../PincodeChecker';
import { getPincodeSettings } from '../../services/pincodeService';
import type { SectionContent } from '../../services/homeService';

/** Pincode checker band. Same settings as on the product pages; hidden when the checker is switched off in Shopify. */
export const HomeDelivery: React.FC<{ content: SectionContent }> = ({ content }) => {
  const [available, setAvailable] = useState(false);
  useEffect(() => {
    let live = true;
    getPincodeSettings().then((settings) => live && setAvailable(settings !== null));
    return () => {
      live = false;
    };
  }, []);
  if (!available) return null;

  return (
    <section id="check-delivery" className="scroll-mt-44 bg-vedic-gold text-vedic-dark">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-12 grid grid-cols-1 gap-6 lg:grid-cols-2 lg:gap-14 items-center">
        <div className="min-w-0">
          <h2 className="font-serif font-bold text-3xl md:text-[2.4rem] leading-[1.1]">{content.title}</h2>
          {content.description && <p className="mt-2.5 text-[15px] leading-relaxed max-w-lg">{content.description}</p>}
        </div>
        <PincodeChecker className="min-w-0 border-transparent px-4 py-4 sm:px-5" />
      </div>
    </section>
  );
};