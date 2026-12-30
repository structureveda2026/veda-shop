import React, { useEffect, useState } from 'react';
import { MapPin, CheckCircle2, XCircle } from 'lucide-react';
import {
  checkPincode,
  getPincodeSettings,
  isValidPincode,
  lookupCity,
  type PincodeSettings,
} from '../services/pincodeService';

const STORAGE_KEY = 'veda_pincode';

const readSaved = (): string => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY) ?? '';
    return isValidPincode(saved) ? saved : '';
  } catch {
    return '';
  }
};

const dateAfter = (days: number): string => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
};

interface PincodeCheckerProps {
  /** Use on gemstone pages: adds `gemstone_extra_days` to the estimate. */
  gemstone?: boolean;
  className?: string;
}

/** Compact delivery / COD check. The shopper's pincode is remembered, so other pages show the answer at once. */
export const PincodeChecker: React.FC<PincodeCheckerProps> = ({ gemstone = false, className = '' }) => {
  const [settings, setSettings] = useState<PincodeSettings | null>(null);
  const [input, setInput] = useState(readSaved);
  const [checked, setChecked] = useState(readSaved);
  const [city, setCity] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let live = true;
    getPincodeSettings().then((next) => live && setSettings(next));
    return () => {
      live = false;
    };
  }, []);

  useEffect(() => {
    setCity('');
    if (!checked || !settings?.showCity) return;
    let live = true;
    lookupCity(checked).then((name) => live && setCity(name));
    return () => {
      live = false;
    };
  }, [checked, settings]);

  if (!settings) return null;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidPincode(input)) {
      setChecked('');
      setError('Enter a valid 6-digit pincode.');
      return;
    }
    setError('');
    setChecked(input);
    try {
      localStorage.setItem(STORAGE_KEY, input);
    } catch {
      /* private mode — the check still works */
    }
  };

  const result = checked ? checkPincode(checked, settings) : null;
  const extra = gemstone ? settings.gemstoneExtraDays : 0;
  const place = city ? `${city} (${checked})` : checked;

  return (
    <div className={`rounded-xl border border-vedic-gold/40 bg-vedic-ivory px-3 py-2 ${className}`}>
      <form onSubmit={submit} className="flex items-center gap-2" noValidate>
        <MapPin className="w-4 h-4 text-vedic-maroon shrink-0" />
        <label className="flex-1 min-w-0 flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="text-xs font-bold text-vedic-dark">{settings.heading}</span>
          <input
            type="text"
            inputMode="numeric"
            autoComplete="postal-code"
            maxLength={6}
            value={input}
            onChange={(e) => {
              setInput(e.target.value.replace(/\D/g, '').slice(0, 6));
              setChecked('');
              setError('');
            }}
            placeholder="Enter pincode"
            aria-invalid={Boolean(error)}
            className="flex-1 min-w-[7rem] h-8 px-2.5 text-base sm:text-xs font-semibold bg-white text-vedic-dark rounded-lg border border-vedic-gold/40 focus:outline-none focus:border-vedic-gold"
          />
        </label>
        <button
          type="submit"
          className="h-8 px-4 shrink-0 rounded-lg bg-vedic-gold text-vedic-dark text-xs font-bold hover:brightness-110 transition"
        >
          Check
        </button>
      </form>

      <div aria-live="polite">
        {error && <p className="mt-1.5 text-[11px] font-semibold text-red-700">{error}</p>}

        {result && !result.serviceable && (
          <p className="mt-1.5 flex items-start gap-1.5 text-[11px] font-semibold text-red-700">
            <XCircle className="w-3.5 h-3.5 shrink-0 mt-px" />
            <span>
              {settings.unavailableMessage} <span className="font-normal">{place}</span>
            </span>
          </p>
        )}

        {result?.serviceable && (
          <p className="mt-1.5 flex items-start gap-1.5 text-[11px] text-vedic-dark">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-px text-emerald-600" />
            <span>
              Delivery by{' '}
              <strong>
                {dateAfter(result.days[0] + extra)}
                {result.days[1] > result.days[0] && ` – ${dateAfter(result.days[1] + extra)}`}
              </strong>{' '}
              to {place} · {result.cod ? 'Cash on Delivery available' : 'Prepaid only'}
              {settings.note && <span className="block text-vedic-muted">{settings.note}</span>}
            </span>
          </p>
        )}
      </div>
    </div>
  );
};