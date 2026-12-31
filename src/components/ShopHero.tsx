import React, { useEffect, useState } from 'react';
import { BadgeCheck, ShieldCheck, Truck } from 'lucide-react';
import { getShopBanners, type ShopBanners } from '../services/shopBannerService';

interface ShopHeroProps {
  title: string;
  description: string;
  /** Slug of the category being viewed, if any. */
  category?: string;
}

const PROMISES = [
  { icon: ShieldCheck, text: 'Lab Certified' },
  { icon: BadgeCheck, text: 'Energized in Kashi' },
  { icon: Truck, text: 'Free Shipping above ₹999' },
];

/** Full-width picture banner of /shop. A soft cream veil on the left keeps the text readable on any picture. */
export const ShopHero: React.FC<ShopHeroProps> = ({ title, description, category = '' }) => {
  const [banners, setBanners] = useState<ShopBanners | null>(null);
  const [failed, setFailed] = useState('');

  useEffect(() => {
    let live = true;
    getShopBanners().then((next) => live && setBanners(next));
    return () => {
      live = false;
    };
  }, []);

  const own = category ? banners?.[category] : undefined;
  const banner = own ?? banners?.[''];
  // The shop-wide wording must not replace a category's own name.
  const words = own ?? (category ? undefined : banner);
  const showText = banner?.showText !== false || failed === banner?.image;
  const heading = words?.title || title;

  return (
    <header className="relative overflow-hidden bg-[#FBEBD0] text-vedic-dark border-b-[3px] border-vedic-gold">
      {banner && failed !== banner.image && (
        <img
          key={banner.image}
          src={banner.image}
          alt=""
          onError={() => setFailed(banner.image)}
          className="absolute inset-0 w-full h-full object-cover object-right"
        />
      )}
      {showText && (
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-[#FBEBD0] via-[#FBEBD0]/90 to-[#FBEBD0]/60 md:via-[#FBEBD0]/70 md:via-45% md:to-transparent md:to-70%" />
      )}

      <div className="relative max-w-[1680px] mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-4 min-h-[170px] lg:min-h-[205px] flex items-center">
        <div className={showText ? 'max-w-[44rem]' : 'sr-only'}>
          <h1 className="font-serif font-bold text-[32px] sm:text-4xl xl:text-[46px] leading-[1.06] [text-wrap:balance]">{heading}</h1>
          <p className="mt-2 text-[13px] sm:text-[15px] leading-relaxed text-vedic-charcoal max-w-xl md:max-w-md lg:max-w-xl">{words?.description || description}</p>
          <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-xs sm:text-[13px] font-bold">
            {PROMISES.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-1.5"><Icon className="w-4 h-4 text-[#8A5207]" /> {text}</li>
            ))}
          </ul>
        </div>
      </div>
    </header>
  );
};