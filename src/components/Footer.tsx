import React from 'react';
import { Link } from 'react-router-dom';
import { Phone, Mail, MapPin } from 'lucide-react';
import { FooterNewsletter } from './FooterNewsletter';

const heading = 'font-serif font-bold text-sm text-vedic-maroon tracking-wider uppercase pb-2 mb-3 border-b border-vedic-gold/40 inline-block';
const link = 'text-vedic-charcoal/80 hover:text-vedic-goldDeep transition-colors';
const plain = 'text-vedic-charcoal/80';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-vedic-ivory text-vedic-charcoal pt-9 pb-24 md:pb-6 border-t-4 border-vedic-gold shadow-[0_-4px_14px_rgba(0,0,0,0.05)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Main columns */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-x-8 gap-y-8">
          {/* Brand + contact */}
          <div className="lg:col-span-4 space-y-4">
            <Link to="/" className="inline-block">
              <img
                src="/logo.png"
                alt="Veda Structure - Making Worship Easier Through Online Worldwide"
                className="h-14 md:h-16 w-auto object-contain"
              />
            </Link>

            <ul className="space-y-2 text-xs">
              <li className="flex items-start gap-3">
                <span className="w-8 h-8 rounded-full bg-vedic-gold/20 flex items-center justify-center shrink-0"><Phone className="w-4 h-4 text-vedic-goldDeep" /></span>
                <span className={`${plain} pt-2`}>+91 96348 76239 / +91 96213 04116</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-8 h-8 rounded-full bg-vedic-gold/20 flex items-center justify-center shrink-0"><Mail className="w-4 h-4 text-vedic-goldDeep" /></span>
                <span className={`${plain} pt-2 break-words min-w-0`}>Support@vedastructure.com / care@vedastructure.com</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-8 h-8 rounded-full bg-vedic-gold/20 flex items-center justify-center shrink-0"><MapPin className="w-4 h-4 text-vedic-goldDeep" /></span>
                <span className={`${plain} pt-2`}>Veda Structure, Varanasi, Uttar Pradesh 221001, India</span>
              </li>
            </ul>

            <div>
              <h5 className="text-[11px] font-bold text-vedic-maroon mb-2 uppercase tracking-wider">Safe & Encrypted Payments</h5>
              <div className="flex items-center gap-2 flex-wrap text-[10px] font-semibold text-vedic-charcoal">
                {['Razorpay', 'UPI', 'GPay', 'PhonePe', 'COD'].map((m) => (
                  <span key={m} className="px-2.5 py-1 bg-white rounded-full border border-vedic-gold/40">{m}</span>
                ))}
              </div>
            </div>
          </div>

          {/* Quick links */}
          <div className="lg:col-span-3">
            <h4 className={heading}>Quick Navigation</h4>
            <ul className="space-y-2 text-xs">
              <li><Link to="/" className={link}>Home</Link></li>
              <li><Link to="/about" className={link}>About Veda Structure</Link></li>
              <li><Link to="/contact" className={link}>Contact Us</Link></li>
              <li><Link to="/collections/rudraksha-kavach" className={link}>Rudraksha Kavach</Link></li>
              <li><Link to="/collections/rudraksha" className={link}>Nepali Rudraksha</Link></li>
              <li><Link to="/collections/bracelets" className={link}>Crystal Bracelets</Link></li>
              <li><Link to="/puja-kits" className={link}>Puja Kits</Link></li>
              <li><Link to="/yantra" className={link}>Sacred Yantras</Link></li>
              <li><Link to="/collections/sawan-special-collection" className={link}>Sawan Special Collection</Link></li>
              <li><Link to="/collections/sawan-special-puja" className={link}>Online Puja & Pandit Services</Link></li>
            </ul>
          </div>

          {/* Customer care */}
          <div className="lg:col-span-2">
            <h4 className={heading}>Customer Care</h4>
            <ul className="space-y-2 text-xs">
              <li><Link to="/track-order" className={link}>Track Your Order</Link></li>
              <li><Link to="/rashi" className={link}>Choose Rudraksha by Zodiac</Link></li>
              <li><Link to="/policies/shipping" className={link}>Shipping Policy</Link></li>
              <li><Link to="/policies/returns" className={link}>Return & Exchange Policy</Link></li>
              <li><Link to="/policies/privacy" className={link}>Privacy Policy</Link></li>
              <li><Link to="/policies/terms" className={link}>Terms & Conditions</Link></li>
            </ul>
          </div>

          {/* Vedic services */}
          <div className="lg:col-span-3">
            <h4 className={heading}>Vedic Services</h4>
            <ul className="space-y-2 text-xs">
              {['Vedic Astrology Consultations', 'Horoscope Predictions', 'Numerology Analysis', 'Vedic & Online Puja', 'Pandit Services', 'Lab Certified Gemstones', 'Astrology Reports & Courses'].map((t) => (
                <li key={t}><span className={`${plain} cursor-default`}>{t}</span></li>
              ))}
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-7 pt-4 border-t border-vedic-gold/30 flex flex-col md:flex-row md:items-center justify-between gap-4 text-[11px] text-vedic-muted">
          <div className="text-center md:text-left space-y-1">
            <p>© 2022-2026 Veda Structure. All rights reserved.</p>
            <p className="max-w-2xl text-[10px] leading-snug">
              Veda Structure is a platform combining Vedic astrology, consultations, horoscope predictions, numerology, online puja, pandit services, and authentic spiritual products.
            </p>
          </div>
          <div className="w-full md:w-[320px] shrink-0 mb-3 md:mb-0">
            <FooterNewsletter />
          </div>
        </div>
      </div>
    </footer>
  );
};