import React, { useEffect, useState } from 'react';
import { X, Phone, Loader2, ArrowRight, ArrowLeft, ShieldCheck, KeyRound } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

/**
 * Background of the sign-in screen. Served from /public now; to switch it to a Shopify-hosted image later,
 * set VITE_AUTH_BG_URL to the image URL (Shopify → Content → Files) — nothing else needs to change.
 */
const AUTH_BG: string = import.meta.env.VITE_AUTH_BG_URL || '/images/auth/auth-bg.jpg';

const inputCls =
  'w-full pl-10 pr-3 py-3 bg-white/80 rounded-xl border border-vedic-gold/30 focus:outline-none focus:border-vedic-maroon text-sm text-vedic-dark placeholder:text-vedic-muted';

/** 10-digit Indian mobile number, or '' when what was typed isn't one. */
const normalizePhone = (value: string): string => {
  let d = value.replace(/\D/g, '');
  if (d.length === 12 && d.startsWith('91')) d = d.slice(2);
  else if (d.length === 11 && d.startsWith('0')) d = d.slice(1);
  return /^[6-9]\d{9}$/.test(d) ? d : '';
};

/**
 * Global Login popup, opened from anywhere via `useAuth().openAuthModal(reason)`. There is NO sign-up here:
 * shoppers are registered by Shiprocket (mobile OTP) when they place their first order, and this popup just logs
 * them in with the same mobile number + OTP.
 */
export const AuthModal: React.FC = () => {
  const {
    isAuthModalOpen,
    authModalReason,
    closeAuthModal,
    authError,
    isSubmitting,
    clearAuthError,
    shopifyAuth,
    sendLoginOtp,
    confirmLoginOtp,
  } = useAuth();

  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [challenge, setChallenge] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (isAuthModalOpen) {
      setFormError(null);
      setOtp('');
      setChallenge(null);
      clearAuthError();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthModalOpen]);

  useEffect(() => {
    if (!isAuthModalOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && closeAuthModal();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [isAuthModalOpen, closeAuthModal]);

  if (!isAuthModalOpen) return null;

  const displayError = formError || authError;
  const mobile = normalizePhone(phone);

  const sendOtp = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setFormError(null);
    if (!mobile) return setFormError('Please enter a valid 10-digit mobile number.');
    const c = await sendLoginOtp(mobile);
    if (c) {
      setChallenge(c);
      setOtp('');
    }
  };

  const confirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!/^\d{4,8}$/.test(otp)) return setFormError('Please enter the OTP you received.');
    await confirmLoginOtp(mobile, otp, challenge || '');
  };

  const step2 = challenge !== null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div
        className="fixed inset-0 bg-cover bg-center scale-110 blur-[3px]"
        style={{ backgroundImage: `url(${AUTH_BG})` }}
        onClick={closeAuthModal}
        aria-hidden="true"
      />
      <div className="fixed inset-0 bg-black/40" onClick={closeAuthModal} aria-hidden="true" />

      <div
        role="dialog"
        aria-modal="true"
        aria-label="Log in"
        className="relative z-10 w-full max-w-[400px] my-auto bg-vedic-ivory/95 rounded-3xl shadow-2xl border border-vedic-gold/30 px-5 sm:px-7 py-7 max-h-[94vh] overflow-y-auto"
      >
        {step2 ? (
          <button
            onClick={() => {
              setChallenge(null);
              setFormError(null);
              clearAuthError();
            }}
            className="absolute top-3 left-3 p-2 rounded-full bg-white/80 hover:bg-vedic-maroon hover:text-white transition-colors shadow"
            aria-label="Change mobile number"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
        ) : null}
        <button
          onClick={closeAuthModal}
          className="absolute top-3 right-3 p-2 rounded-full bg-white/80 hover:bg-vedic-maroon hover:text-white transition-colors shadow"
          aria-label="Close"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="text-center">
          <img src="/logo.png" alt="Veda Store" className="h-14 w-auto mx-auto object-contain" />
          <h2 className="font-serif font-bold text-2xl sm:text-3xl text-vedic-maroonDark mt-3">Welcome Back</h2>
          <p className="text-xs sm:text-sm text-vedic-muted mt-1.5 leading-relaxed">
            {step2 ? `Enter the OTP sent to +91 ${mobile}` : 'Log in with your mobile number to see your profile and orders'}
          </p>
        </div>

        {authModalReason && (
          <div className="mt-4 flex items-start gap-2 bg-vedic-gold/10 border border-vedic-gold/30 rounded-xl px-3 py-2 text-[11px] text-vedic-maroon font-semibold">
            <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-vedic-goldDark" />
            <span>{authModalReason}</span>
          </div>
        )}

        {displayError && (
          <div className="mt-4 text-[11px] font-semibold text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
            {displayError}
          </div>
        )}

        {!shopifyAuth ? (
          <p className="mt-5 text-xs text-center text-vedic-muted bg-white/70 border border-vedic-gold/30 rounded-xl p-3">
            Login is not connected yet. Add the store environment variables first.
          </p>
        ) : !step2 ? (
          <form onSubmit={sendOtp} className="mt-5 space-y-3.5 text-xs">
            <div>
              <label className="block font-semibold text-vedic-dark mb-1">Mobile Number</label>
              <div className="relative">
                <Phone className="w-4 h-4 text-vedic-muted absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="tel"
                  inputMode="numeric"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="10-digit mobile number"
                  autoComplete="tel"
                  autoFocus
                  className={inputCls}
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full bg-vedic-maroon text-vedic-dark py-3 rounded-xl text-sm font-bold shadow-md hover:bg-vedic-maroonDark transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              Send OTP
              {!isSubmitting && <ArrowRight className="w-4 h-4" />}
            </button>
          </form>
        ) : (
          <form onSubmit={confirm} className="mt-5 space-y-3.5 text-xs">
            <div>
              <label className="block font-semibold text-vedic-dark mb-1">One-Time Password</label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-vedic-muted absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={8}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                  placeholder="Enter OTP"
                  autoFocus
                  className={`${inputCls} tracking-[0.3em]`}
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full bg-vedic-maroon text-vedic-dark py-3 rounded-xl text-sm font-bold shadow-md hover:bg-vedic-maroonDark transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              Verify & Log In
            </button>
            <button type="button" onClick={() => void sendOtp()} disabled={isSubmitting} className="w-full text-center font-bold text-vedic-maroon hover:underline disabled:opacity-60">
              Resend OTP
            </button>
          </form>
        )}

        <p className="mt-5 text-center text-[11px] text-vedic-muted leading-relaxed">
          New here? No sign-up needed — just add items and check out. You are registered automatically with a mobile OTP
          at checkout, and can log in here with the same number afterwards.
        </p>
      </div>
    </div>
  );
};