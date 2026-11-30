import React, { useState } from 'react';
import { subscribeToNewsletter } from '../services/homeService';
import { track } from '../lib/analytics';

type Status = 'idle' | 'submitting' | 'success' | 'error';

/** Newsletter signup for the footer: one email field with the Subscribe button inside it. */
export const FooterNewsletter: React.FC = () => {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<Status>('idle');
  const [message, setMessage] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const value = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      setStatus('error');
      setMessage('Please enter a valid email address.');
      return;
    }
    setStatus('submitting');
    try {
      await subscribeToNewsletter(value);
      track('newsletter_signup');
      setStatus('success');
      setMessage("Thank you — you're on the list.");
      setEmail('');
    } catch {
      setStatus('error');
      setMessage("We couldn't sign you up just now. Please try again.");
    }
  };

  return (
    <div className="relative w-full">
      <form onSubmit={handleSubmit} noValidate className="relative">
        <label htmlFor="footer-newsletter-email" className="sr-only">Email address for newsletter</label>
        <input
          id="footer-newsletter-email"
          type="email"
          inputMode="email"
          autoComplete="email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (status === 'error') setStatus('idle');
          }}
          placeholder="Enter your email"
          aria-invalid={status === 'error'}
          className="w-full rounded-full border border-vedic-gold/50 bg-white pl-4 pr-[6rem] py-2.5 text-xs text-vedic-dark placeholder:text-vedic-muted focus:outline-none focus:border-vedic-gold focus:ring-2 focus:ring-vedic-gold/30"
        />
        <button
          type="submit"
          disabled={status === 'submitting'}
          className="absolute right-1 top-1 bottom-1 rounded-full bg-vedic-maroon px-4 text-[11px] font-bold text-vedic-ivory hover:bg-vedic-maroonDark disabled:opacity-60 transition"
        >
          {status === 'submitting' ? '…' : 'Subscribe'}
        </button>
      </form>

      {/* Floats under the field so the footer doesn't grow when it appears */}
      <p
        role="status"
        aria-live="polite"
        className={`absolute left-4 top-full mt-1 text-[11px] ${status === 'error' ? 'text-red-600' : 'text-emerald-700'}`}
      >
        {status === 'success' || status === 'error' ? message : ''}
      </p>
    </div>
  );
};