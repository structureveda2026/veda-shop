import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation } from 'react-router-dom';
import { ChevronDown, Heart, Phone, Truck, User, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useWishlist } from '../context/WishlistContext';
import { CATEGORIES } from '../data/categories';

interface MobileMenuProps {
  isOpen: boolean;
  onClose: () => void;
}

interface MenuLink {
  label: string;
  to: string;
}

interface MenuSection {
  label: string;
  /** Plain row: goes straight to this page. */
  to?: string;
  /** Row that opens: the main page of the section, then its links. */
  main?: MenuLink;
  /** Short labels shown as small tiles. */
  tiles?: MenuLink[];
  links?: MenuLink[];
  /** The section counts as current on these paths. */
  match?: RegExp;
}

// Types come from data/categories.ts — same source as the desktop menu.
const typesOf = (category: string, page: string): MenuLink[] =>
  (CATEGORIES.find((c) => c.slug === category)?.subcategories ?? []).map((t) => ({ label: t.name, to: `${page}?type=${t.slug}` }));

const MENU: MenuSection[] = [
  { label: 'Home', to: '/', match: /^\/$/ },
  {
    label: 'Rudraksha',
    match: /^\/(rudraksha|collections\/rudraksha|guides\/rudraksha)|^\/products\/.*rudraksha/,
    main: { label: 'Visit the Rudraksha page', to: '/rudraksha' },
    tiles: Array.from({ length: 14 }, (_, i) => ({ label: `${i + 1} Mukhi`, to: `/products/${i + 1}-mukhi-rudraksha` })),
    links: [
      { label: 'Gauri Shankar Rudraksha', to: '/products/gauri-shankar-rudraksha' },
      { label: 'Ganesha Rudraksha', to: '/products/ganesh-rudraksha' },
      { label: 'All Rudraksha products', to: '/collections/rudraksha' },
    ],
  },
  {
    label: 'Bracelets & Malas',
    match: /^\/(bracelets|collections\/(bracelets|mala))/,
    main: { label: 'Visit the Bracelets page', to: '/bracelets' },
    links: [
      { label: 'All bracelets', to: '/collections/bracelets' },
      { label: '108 bead & sacred malas', to: '/collections/mala' },
    ],
  },
  {
    label: 'Gemstones',
    match: /^\/(gemstones|planets|custom-gemstone|guides\/gemstone)/,
    main: { label: 'Visit the Gemstones page', to: '/gemstones' },
    links: [
      { label: 'Find my gemstone', to: '/gemstones#find-my-gemstone' },
      { label: 'Custom jewellery builder', to: '/custom-gemstone-jewellery' },
      { label: 'Gemstone buying guide', to: '/guides/gemstone' },
      { label: 'Gemstone consultation', to: '/contact?subject=Gemstone%20Consultation' },
    ],
  },
  { label: 'Spiritual Essentials', to: '/collections/spiritual-essentials', match: /^\/collections\/spiritual-essentials/ },
  {
    label: 'Yantras',
    match: /^\/(yantra|collections\/yantra)/,
    main: { label: 'Visit the Yantras page', to: '/yantra' },
    links: [...typesOf('yantra', '/yantra'), { label: 'Puja & energization services', to: '/yantra#yantra-energization' }],
  },
  {
    label: 'Puja Kits & Samagri',
    match: /^\/(puja-kits|collections\/puja|guides\/puja)/,
    main: { label: 'Visit the Puja Kits page', to: '/puja-kits' },
    links: [...typesOf('puja-kits', '/puja-kits'), { label: 'Puja samagri & essentials', to: '/collections/puja-samagri' }],
  },
  { label: 'Blog', to: '/blog', match: /^\/blog/ },
  { label: 'About Us', to: '/about', match: /^\/about/ },
];

const FOCUS = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-vedic-goldDeep';
const ROW = `w-full min-h-[clamp(46px,6.4dvh,56px)] px-5 flex items-center justify-between text-left font-serif font-bold text-[19px] leading-tight ${FOCUS}`;

export const MobileMenu: React.FC<MobileMenuProps> = ({ isOpen, onClose }) => {
  const [openSection, setOpenSection] = useState<string | null>(null);
  const { isAuthenticated, user, openAuthModal } = useAuth();
  const { wishlistCount } = useWishlist();
  const { pathname } = useLocation();
  const closeRef = useRef<HTMLButtonElement>(null);
  const navRef = useRef<HTMLElement>(null);

  // While open: the page behind doesn't scroll, Escape closes, and so does widening to the desktop layout.
  useEffect(() => {
    if (!isOpen) return;
    setOpenSection(null);
    navRef.current?.scrollTo(0, 0);
    const opener = document.activeElement as HTMLElement | null;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus({ preventScroll: true });

    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    const desktop = window.matchMedia('(min-width: 768px)');
    const onWiden = () => desktop.matches && onClose();
    window.addEventListener('keydown', onKey);
    desktop.addEventListener('change', onWiden);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener('keydown', onKey);
      desktop.removeEventListener('change', onWiden);
      opener?.focus({ preventScroll: true });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const toggle = (label: string, row: HTMLElement) => {
    const opening = openSection !== label;
    setOpenSection(opening ? label : null);
    // Once it has unfolded, bring the opened section to the top of the list.
    if (opening) {
      window.setTimeout(() => navRef.current?.scrollTo({ top: row.offsetTop, behavior: 'smooth' }), 220);
    }
  };

  const closeOnLink = (e: React.MouseEvent) => {
    if ((e.target as Element).closest('a')) onClose();
  };

  const quick = `flex flex-col items-center justify-center gap-1 min-h-[56px] rounded-xl bg-white border border-vedic-gold/40 text-xs font-semibold text-vedic-dark ${FOCUS}`;

  // Rendered at the end of <body>, so the fixed bottom navigation can never sit on top of it.
  return createPortal(
    <div
      className={`md:hidden fixed inset-0 z-[55] transition-[visibility] duration-300 ${isOpen ? 'visible' : 'invisible pointer-events-none'}`}
      role="dialog"
      aria-modal="true"
      aria-label="Menu"
      aria-hidden={!isOpen}
      onClick={closeOnLink}
    >
      <div className={`absolute inset-0 bg-black/60 transition-opacity duration-300 ${isOpen ? 'opacity-100' : 'opacity-0'}`} onClick={onClose} />

      <div
        className={`absolute inset-y-0 left-0 w-[88%] max-w-[380px] h-[100dvh] flex flex-col bg-vedic-ivory text-vedic-dark shadow-2xl transition-transform duration-300 ease-out motion-reduce:transition-none ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="shrink-0 h-[68px] pl-5 pr-3 flex items-center justify-between bg-white border-b-2 border-vedic-gold">
          <Link to="/" className={`rounded ${FOCUS}`}>
            <img src="/logo.png" alt="Veda Structure home" className="h-10 w-auto max-w-[210px] object-contain object-left" />
          </Link>
          <button ref={closeRef} type="button" onClick={onClose} aria-label="Close menu" className={`w-11 h-11 rounded-full bg-vedic-card flex items-center justify-center ${FOCUS}`}>
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav ref={navRef} aria-label="Main" className="relative flex-1 min-h-0 overflow-y-auto overscroll-contain">
          <ul className="divide-y divide-vedic-gold/25">
            {MENU.map((section) => {
              const open = openSection === section.label;
              const current = section.match?.test(pathname) ?? false;
              const mark = current ? 'shadow-[inset_4px_0_0_#F5B041] bg-vedic-card' : '';

              if (section.to) {
                return (
                  <li key={section.label}>
                    <Link to={section.to} aria-current={current ? 'page' : undefined} className={`${ROW} ${mark}`}>{section.label}</Link>
                  </li>
                );
              }

              const panelId = `menu-${section.label.toLowerCase().replace(/[^a-z]+/g, '-')}`;
              return (
                <li key={section.label}>
                  <button
                    type="button"
                    aria-expanded={open}
                    aria-controls={panelId}
                    onClick={(e) => toggle(section.label, e.currentTarget)}
                    className={`${ROW} ${open ? 'bg-vedic-card' : mark}`}
                  >
                    {section.label}
                    <ChevronDown className={`w-5 h-5 text-vedic-goldDeep transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
                  </button>

                  <div
                    id={panelId}
                    className={`grid transition-[grid-template-rows,visibility] duration-200 motion-reduce:transition-none ${open ? 'grid-rows-[1fr] visible' : 'grid-rows-[0fr] invisible'}`}
                  >
                    <div className="overflow-hidden bg-white">
                      <div className="px-5 py-4">
                        {section.main && (
                          <Link to={section.main.to} className="flex items-center justify-center min-h-[44px] rounded-full bg-vedic-gold text-sm font-bold">
                            {section.main.label}
                          </Link>
                        )}
                        {section.tiles && (
                          <div className="mt-3 grid grid-cols-3 gap-2">
                            {section.tiles.map((t) => (
                              <Link key={t.to} to={t.to} className="flex items-center justify-center min-h-[42px] rounded-lg bg-vedic-ivory border border-vedic-gold/40 text-[13px] font-semibold">
                                {t.label}
                              </Link>
                            ))}
                          </div>
                        )}
                        {section.links && (
                          <ul className="mt-2">
                            {section.links.map((l) => (
                              <li key={l.label}>
                                <Link to={l.to} className={`flex items-center min-h-[42px] text-[15px] font-medium text-vedic-charcoal ${FOCUS}`}>{l.label}</Link>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="shrink-0 px-4 pt-3 pb-[max(0.875rem,env(safe-area-inset-bottom))] bg-vedic-card border-t border-vedic-gold/50 space-y-2.5">
          <div className="grid grid-cols-3 gap-2">
            {isAuthenticated ? (
              <Link to="/account" className={quick}>
                <User className="w-5 h-5 text-vedic-goldDeep" />
                <span className="max-w-full px-1 truncate">{(user?.fullName || 'Account').split(' ')[0]}</span>
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  openAuthModal();
                }}
                className={quick}
              >
                <User className="w-5 h-5 text-vedic-goldDeep" /> Login
              </button>
            )}
            <Link to="/track-order" className={quick}>
              <Truck className="w-5 h-5 text-vedic-goldDeep" /> Track order
            </Link>
            <Link to="/wishlist" className={quick}>
              <Heart className="w-5 h-5 text-vedic-goldDeep" /> Wishlist{wishlistCount > 0 && ` (${wishlistCount})`}
            </Link>
          </div>
          <Link
            to="/contact?subject=Vedic%20Astrology%20Consultation"
            className="flex items-center justify-center gap-2 min-h-[48px] rounded-full bg-vedic-dark text-vedic-goldLight text-sm font-bold"
          >
            <Phone className="w-4 h-4" /> Consult an astrologer
          </Link>
        </div>
      </div>
    </div>,
    document.body
  );
};