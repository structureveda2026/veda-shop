import React from 'react';
import { Link } from 'react-router-dom';
import { Phone, Mail, MapPin } from 'lucide-react';
import { FooterNewsletter } from './FooterNewsletter';
import { LegalLink } from './legal/LegalLink';

/* Current official brand marks (Instagram, YouTube, Facebook: Simple Icons; LinkedIn: drawn "in" tile). */
const Icon = ({ d, className = 'w-[18px] h-[18px]' }: { d: string; className?: string }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d={d} />
  </svg>
);

const INSTAGRAM =
  'M7.0301.084c-1.2768.0602-2.1487.264-2.911.5634-.7888.3075-1.4575.72-2.1228 1.3877-.6652.6677-1.075 1.3368-1.3802 2.127-.2954.7638-.4956 1.6365-.552 2.914-.0564 1.2775-.0689 1.6882-.0626 4.947.0062 3.2586.0206 3.6671.0825 4.9473.061 1.2765.264 2.1482.5635 2.9107.308.7889.72 1.4573 1.388 2.1228.6679.6655 1.3365 1.0743 2.1285 1.38.7632.295 1.6361.4961 2.9134.552 1.2773.056 1.6884.069 4.9462.0627 3.2578-.0062 3.668-.0207 4.9478-.0814 1.28-.0607 2.147-.2652 2.9098-.5633.7889-.3086 1.4578-.72 2.1228-1.3881.665-.6682 1.0745-1.3378 1.3795-2.1284.2957-.7632.4966-1.636.552-2.9124.056-1.2809.0692-1.6898.063-4.948-.0063-3.2583-.021-3.6668-.0817-4.9465-.0607-1.2797-.264-2.1487-.5633-2.9117-.3084-.7889-.72-1.4568-1.3876-2.1228C21.2982 1.33 20.628.9208 19.8378.6165 19.074.321 18.2017.1197 16.9244.0645 15.6471.0093 15.236-.005 11.977.0014 8.718.0076 8.31.0215 7.0301.0839m.1402 21.6932c-1.17-.0509-1.8053-.2453-2.2287-.408-.5606-.216-.96-.4771-1.3819-.895-.422-.4178-.6811-.8186-.9-1.378-.1644-.4234-.3624-1.058-.4171-2.228-.0595-1.2645-.072-1.6442-.079-4.848-.007-3.2037.0053-3.583.0607-4.848.05-1.169.2456-1.805.408-2.2282.216-.5613.4762-.96.895-1.3816.4188-.4217.8184-.6814 1.3783-.9003.423-.1651 1.0575-.3614 2.227-.4171 1.2655-.06 1.6447-.072 4.848-.079 3.2033-.007 3.5835.005 4.8495.0608 1.169.0508 1.8053.2445 2.228.408.5608.216.96.4754 1.3816.895.4217.4194.6816.8176.9005 1.3787.1653.4217.3617 1.056.4169 2.2263.0602 1.2655.0739 1.645.0796 4.848.0058 3.203-.0055 3.5834-.061 4.848-.051 1.17-.245 1.8055-.408 2.2294-.216.5604-.4763.96-.8954 1.3814-.419.4215-.8181.6811-1.3783.9-.4224.1649-1.0577.3617-2.2262.4174-1.2656.0595-1.6448.072-4.8493.079-3.2045.007-3.5825-.006-4.848-.0608M16.953 5.5864A1.44 1.44 0 1 0 18.39 4.144a1.44 1.44 0 0 0-1.437 1.4424M5.8385 12.012c.0067 3.4032 2.7706 6.1557 6.173 6.1493 3.4026-.0065 6.157-2.7701 6.1506-6.1733-.0065-3.4032-2.771-6.1565-6.174-6.1498-3.403.0067-6.156 2.771-6.1496 6.1738M8 12.0077a4 4 0 1 1 4.008 3.9921A3.9996 3.9996 0 0 1 8 12.0077';
const YOUTUBE =
  'M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z';
const FACEBOOK =
  'M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z';

const LinkedInIcon = () => (
  <svg viewBox="0 0 24 24" className="w-[18px] h-[18px]" aria-hidden="true">
    <rect x="2" y="2" width="20" height="20" rx="3.4" fill="currentColor" />
    <circle cx="7.3" cy="7.6" r="1.45" fill="#fff" />
    <rect x="6.05" y="10.1" width="2.5" height="7.6" fill="#fff" />
    <path d="M10.4 10.1h2.4v1.05c.45-.75 1.3-1.25 2.4-1.25 2.1 0 2.8 1.35 2.8 3.3v4.5h-2.5v-4c0-.95-.35-1.6-1.2-1.6s-1.4.65-1.4 1.65v3.95h-2.5z" fill="#fff" />
  </svg>
);

/* Links are placeholders — replace the href values with your real profiles. */
const SOCIALS = [
  { name: 'Instagram', href: 'https://www.instagram.com/', hover: 'hover:text-[#FF0069] hover:border-[#FF0069]', icon: <Icon d={INSTAGRAM} /> },
  { name: 'LinkedIn', href: 'https://www.linkedin.com/', hover: 'hover:text-[#0A66C2] hover:border-[#0A66C2]', icon: <LinkedInIcon /> },
  { name: 'YouTube', href: 'https://www.youtube.com/', hover: 'hover:text-[#FF0000] hover:border-[#FF0000]', icon: <Icon d={YOUTUBE} /> },
  { name: 'Facebook', href: 'https://www.facebook.com/', hover: 'hover:text-[#0866FF] hover:border-[#0866FF]', icon: <Icon d={FACEBOOK} /> },
];

const Heading: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <h4 className="inline-block font-serif font-bold text-sm tracking-[0.12em] uppercase text-vedic-goldDeep border-b border-vedic-gold/40 pb-2 mb-4">
    {children}
  </h4>
);

const linkCls = 'text-vedic-charcoal hover:text-vedic-goldDeep transition-colors';

export const Footer: React.FC = () => (
  <footer className="bg-vedic-ivory text-vedic-charcoal pt-14 pb-24 md:pb-8 border-t-4 border-vedic-gold">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1.25fr_1fr_0.9fr_1fr_1.35fr] gap-x-10 gap-y-10">
      {/* Brand + newsletter */}
      <div>
        <Link to="/" className="inline-block">
          <img src="/logo.png" alt="Veda Structure - Making Worship Easier Through Online Worldwide" className="h-16 w-auto object-contain" />
        </Link>
      </div>

      {/* Quick links */}
      <div>
        <Heading>Quick Navigation</Heading>
        <ul className="space-y-2.5 text-sm">
          <li><Link to="/" className={linkCls}>Home</Link></li>
          <li><Link to="/about" className={linkCls}>About Veda Structure</Link></li>
          <li><Link to="/contact" className={linkCls}>Contact Us</Link></li>
          <li><Link to="/collections/rudraksha-kavach" className={linkCls}>Rudraksha Kavach</Link></li>
          <li><Link to="/collections/rudraksha" className={linkCls}>Nepali Rudraksha</Link></li>
          <li><Link to="/collections/bracelets" className={linkCls}>Crystal Bracelets</Link></li>
          <li><Link to="/puja-kits" className={linkCls}>Puja Kits</Link></li>
          <li><Link to="/yantra" className={linkCls}>Sacred Yantras</Link></li>
          <li><Link to="/collections/sawan-special-collection" className={linkCls}>Sawan Special Collection</Link></li>
          <li><Link to="/collections/sawan-special-puja" className={linkCls}>Online Puja &amp; Pandit Services</Link></li>
        </ul>
      </div>

      {/* Customer care */}
      <div>
        <Heading>Customer Care</Heading>
        <ul className="space-y-2.5 text-sm">
          <li><Link to="/track-order" className={linkCls}>Track Your Order</Link></li>
          <li><Link to="/rashi" className={linkCls}>Choose Rudraksha by Zodiac</Link></li>
          <li><Link to="/policies/shipping" className={linkCls}>Shipping Policy</Link></li>
          <li><Link to="/policies/returns" className={linkCls}>Return &amp; Exchange Policy</Link></li>
          <li><LegalLink type="privacy" className={linkCls}>Privacy Policy</LegalLink></li>
          <li><LegalLink type="terms" className={linkCls}>Terms &amp; Conditions</LegalLink></li>
        </ul>
      </div>

      {/* Vedic services */}
      <div>
        <Heading>Vedic Services</Heading>
        <ul className="space-y-2.5 text-sm text-vedic-charcoal">
          <li>Vedic Astrology Consultations</li>
          <li>Horoscope Predictions</li>
          <li>Numerology Analysis</li>
          <li>Vedic &amp; Online Puja</li>
          <li>Pandit Services</li>
          <li>Lab Certified Gemstones</li>
          <li>Astrology Reports &amp; Courses</li>
        </ul>
      </div>

      {/* Contact + follow — far right */}
      <div className="sm:col-span-2 lg:col-span-1 lg:justify-self-end w-full lg:max-w-[20rem]">
        <Heading>Contact Us</Heading>
        <ul className="space-y-3.5 text-sm">
          <li>
            <a href="tel:+919621340116" className="flex items-center gap-3 group">
              <span className="w-10 h-10 rounded-full bg-vedic-gold/15 text-vedic-goldDeep flex items-center justify-center shrink-0"><Phone className="w-[18px] h-[18px]" /></span>
              <span className="group-hover:text-vedic-goldDeep transition-colors">+91 9621340116</span>
            </a>
          </li>
          <li>
            <a href="mailto:support@vedastructure.com" className="flex items-center gap-3 group">
              <span className="w-10 h-10 rounded-full bg-vedic-gold/15 text-vedic-goldDeep flex items-center justify-center shrink-0"><Mail className="w-[18px] h-[18px]" /></span>
              <span className="group-hover:text-vedic-goldDeep transition-colors break-all">support@vedastructure.com</span>
            </a>
          </li>
          <li className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-full bg-vedic-gold/15 text-vedic-goldDeep flex items-center justify-center shrink-0"><MapPin className="w-[18px] h-[18px]" /></span>
            <span>Veda Structure, Varanasi, Uttar Pradesh 221001, India</span>
          </li>
        </ul>

        <p className="mt-6 mb-3 text-[11px] font-bold uppercase tracking-[0.14em] text-vedic-goldDeep">Follow us</p>
        <div className="flex items-center gap-2.5">
          {SOCIALS.map((s) => (
            <a
              key={s.name}
              href={s.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={s.name}
              title={s.name}
              className={`w-10 h-10 rounded-full bg-white border border-vedic-gold/40 text-vedic-goldDeep flex items-center justify-center shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md ${s.hover}`}
            >
              {s.icon}
            </a>
          ))}
        </div>
      </div>
    </div>

    {/* Bottom bar: newsletter on the left just under the line, copyright + description on the right */}
    <div className="max-w-7xl mx-auto px-4 sm:px-6 mt-12 pt-6 border-t border-vedic-gold/30 flex flex-col lg:flex-row lg:items-center justify-between gap-6 text-[11px] text-vedic-muted">
      <div className="w-full lg:w-[22rem] shrink-0 pb-4 lg:pb-0">
        <FooterNewsletter />
      </div>
      <div className="space-y-1.5 max-w-2xl lg:text-right">
        <p>© 2022-2026 Veda Structure. All rights reserved.</p>
        <p className="text-[10.5px] leading-snug">
          Veda Structure is a platform combining Vedic astrology, consultations, horoscope predictions, numerology, online puja, pandit services, and authentic spiritual products.
        </p>
      </div>
    </div>
  </footer>
);