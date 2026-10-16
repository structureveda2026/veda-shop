import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useAuth, getDefaultAddress } from '../context/AuthContext';
import {
  ShieldCheck,
  Lock,
  CreditCard,
  Banknote,
  ArrowRight,
  ArrowLeft,
  MapPin,
  Plus,
  User,
  Loader2,
  AlertCircle,
  Check,
  ChevronDown,
  Truck,
  BadgeCheck,
  RotateCcw,
  Pencil,
  Tag,
  X,
  Package,
  Minus,
  Trash2,
  Mail,
  Phone,
  Gift,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { isShopifyEnabled, resolveMerchandiseId } from '../lib/shopify';
import { CheckoutApiError, getCodConfig, placeCodOrder, type CodConfig } from '../lib/codApi';
import type { UnavailableLine } from '../context/CartContext';
import type { CartItem } from '../types/ecommerce';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const INDIAN_STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa', 'Gujarat', 'Haryana',
  'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur',
  'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana',
  'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal', 'Andaman and Nicobar Islands', 'Chandigarh',
  'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Jammu and Kashmir', 'Ladakh', 'Lakshadweep', 'Puducherry',
];

const inr = (n: number) => `₹${n.toLocaleString('en-IN')}`;

/** Returns the 10-digit Indian mobile number, or '' if what was typed isn't one. */
const normalizePhone = (value: string): string => {
  let d = value.replace(/\D/g, '');
  if (d.length === 12 && d.startsWith('91')) d = d.slice(2);
  else if (d.length === 11 && d.startsWith('0')) d = d.slice(1);
  return /^[6-9]\d{9}$/.test(d) ? d : '';
};

const unitPrice = (item: CartItem) => (item.selectedVariant ? item.selectedVariant.price : item.product.price);

const emptyAddressFields = { addressLine1: '', addressLine2: '', city: '', state: '', pincode: '' };

type PayMethod = 'online' | 'cod';

const inputBase =
  'w-full h-10 px-3.5 rounded-xl bg-white border text-base sm:text-sm text-vedic-dark placeholder:text-vedic-muted/60 ' +
  'transition-colors focus:outline-none focus:border-vedic-gold focus:ring-2 focus:ring-vedic-gold/25';

const Field: React.FC<{ label: string; error?: string; className?: string; children: React.ReactNode }> = ({
  label,
  error,
  className = '',
  children,
}) => (
  <div className={className}>
    <label className="block text-xs font-semibold text-vedic-dark mb-1.5">{label}</label>
    {children}
    {error && (
      <p className="mt-1 text-[11px] font-medium text-red-600 flex items-center gap-1">
        <AlertCircle className="w-3 h-3 shrink-0" /> {error}
      </p>
    )}
  </div>
);

const Stepper: React.FC<{ step: 1 | 2; onBack: () => void }> = ({ step, onBack }) => {
  const items = [
    { n: 1, label: 'Delivery', sub: 'Your details & address' },
    { n: 2, label: 'Payment', sub: 'Choose payment method' },
    { n: 3, label: 'Confirmation', sub: 'Order placed' },
  ];
  return (
    <ol className="flex items-center gap-3 sm:gap-4 w-full">
      {items.map((it, i) => {
        const done = it.n < step;
        const active = it.n === step;
        const body = (
          <>
            <span
              className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border-2 shrink-0 transition-colors ${
                done
                  ? 'bg-emerald-600 border-emerald-600 text-white'
                  : active
                  ? 'bg-gold-gradient border-vedic-gold text-white ring-4 ring-vedic-gold/15'
                  : 'bg-vedic-card/70 border-vedic-gold/20 text-vedic-muted'
              }`}
            >
              {done ? <Check className="w-4 h-4" /> : it.n}
            </span>
            <span className="hidden sm:block text-left leading-tight">
              <span className={`block text-[13px] font-bold ${active || done ? 'text-vedic-goldDeep' : 'text-vedic-dark/70'}`}>{it.label}</span>
              <span className="block text-[11px] text-vedic-muted mt-0.5">{it.sub}</span>
            </span>
          </>
        );
        return (
          <React.Fragment key={it.n}>
            <li className="flex items-center gap-3 shrink-0">
              {done ? (
                <button type="button" onClick={onBack} className="flex items-center gap-3" aria-label={`Back to ${it.label}`}>
                  {body}
                </button>
              ) : (
                body
              )}
            </li>
            {i < items.length - 1 && <span className={`h-px flex-1 ${it.n < step ? 'bg-emerald-500' : 'bg-vedic-gold/30'}`} />}
          </React.Fragment>
        );
      })}
    </ol>
  );
};

/** A white section card with the numbered title row used on the left side. */
const SectionCard: React.FC<{
  n?: number;
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
  children: React.ReactNode;
}> = ({ n, title, subtitle, right, children }) => (
  <section className="bg-white rounded-2xl border border-vedic-gold/15 shadow-[0_1px_3px_rgba(0,0,0,0.04)] p-4 sm:p-6">
    <div className="flex items-start justify-between gap-3 mb-4">
      <div className="flex items-start gap-3.5 min-w-0">
        {n != null && (
          <span className="w-8 h-8 rounded-full bg-vedic-card border border-vedic-gold/30 text-vedic-goldDeep text-sm font-bold flex items-center justify-center shrink-0">
            {n}
          </span>
        )}
        <div className="min-w-0">
          <h2 className="font-serif font-bold text-lg sm:text-xl text-vedic-dark leading-tight">{title}</h2>
          {subtitle && <p className="text-xs text-vedic-muted mt-0.5">{subtitle}</p>}
        </div>
      </div>
      {right}
    </div>
    {children}
  </section>
);

const IconInput: React.FC<{ icon: React.ReactNode; hasError?: boolean } & React.InputHTMLAttributes<HTMLInputElement>> = ({
  icon,
  hasError,
  className = '',
  ...props
}) => (
  <div className="relative">
    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-vedic-muted pointer-events-none">{icon}</span>
    <input {...props} className={`${inputBase} pl-11 ${hasError ? 'border-red-400' : 'border-vedic-gold/30'} ${className}`} />
  </div>
);

const ANIM_CSS = `
@keyframes vedaSlideNext{from{opacity:0;transform:translateX(18px)}to{opacity:1;transform:none}}
@keyframes vedaSlidePrev{from{opacity:0;transform:translateX(-18px)}to{opacity:1;transform:none}}
@keyframes vedaFadeUp{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
.veda-slide-next{animation:vedaSlideNext .32s cubic-bezier(.22,.61,.36,1) both}
.veda-slide-prev{animation:vedaSlidePrev .32s cubic-bezier(.22,.61,.36,1) both}
.veda-fade-up{animation:vedaFadeUp .3s ease-out both}
@media (prefers-reduced-motion:reduce){.veda-slide-next,.veda-slide-prev,.veda-fade-up{animation:none}}
`;

const PayOption: React.FC<{
  selected: boolean;
  disabled?: boolean;
  onSelect: () => void;
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  badge?: string;
  children?: React.ReactNode;
}> = ({ selected, disabled, onSelect, icon, title, subtitle, badge, children }) => (
  <div
    className={`rounded-xl border transition-all ${
      disabled
        ? 'border-vedic-gold/15 bg-vedic-ivory/60 opacity-70'
        : selected
        ? 'border-vedic-gold bg-vedic-card/40 ring-1 ring-vedic-gold/40'
        : 'border-vedic-gold/25 bg-white hover:border-vedic-gold/60'
    }`}
  >
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      disabled={disabled}
      onClick={onSelect}
      className="w-full flex items-center gap-3 p-3.5 text-left disabled:cursor-not-allowed"
    >
      <span
        className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
          selected ? 'border-vedic-gold bg-vedic-gold' : 'border-vedic-muted/40 bg-white'
        }`}
      >
        {selected && <Check className="w-3 h-3 text-vedic-dark" strokeWidth={3} />}
      </span>
      <span className="w-9 h-9 rounded-lg bg-vedic-ivory border border-vedic-gold/25 flex items-center justify-center text-vedic-goldDeep shrink-0">
        {icon}
      </span>
      <span className="flex-1 min-w-0">
        <span className="block text-sm font-bold text-vedic-dark">{title}</span>
        <span className="block text-[11px] text-vedic-muted leading-snug mt-0.5">{subtitle}</span>
      </span>
      {badge && (
        <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full shrink-0">{badge}</span>
      )}
    </button>
    {selected && children && <div className="px-3.5 pb-3.5 pl-[4.25rem] -mt-1">{children}</div>}
  </div>
);

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

export const CheckoutPage: React.FC = () => {
  const {
    cart,
    grandTotal,
    subtotal,
    discountAmount,
    shippingFee,
    savings,
    freeShippingThreshold,
    clearCart,
    beginCheckout,
    removeFromCart,
    updateQuantity,
    appliedCoupon,
    applyCoupon,
    removeCoupon,
  } = useCart();
  const { isAuthenticated, user, placeOrder, addAddress, updateAddress, removeAddress, setDefaultAddress, openAuthModal } = useAuth();
  const navigate = useNavigate();

  const shopifyMode = isShopifyEnabled();

  const [step, setStep] = useState<1 | 2>(1);
  const defaultAddress = getDefaultAddress(user);
  const [selectedAddressId, setSelectedAddressId] = useState<string | 'new' | null>(
    defaultAddress ? defaultAddress.id : user && user.addresses.length ? user.addresses[0].id : 'new'
  );

  const [formData, setFormData] = useState(() => ({
    fullName: user?.fullName || '',
    email: user?.email || '',
    phone: user?.phone || '',
    ...(defaultAddress
      ? {
          addressLine1: defaultAddress.addressLine1,
          addressLine2: defaultAddress.addressLine2 || '',
          city: defaultAddress.city,
          state: defaultAddress.state,
          pincode: defaultAddress.pincode,
        }
      : emptyAddressFields),
  }));
  const [errors, setErrors] = useState<Record<string, string>>({});
  // Which address form is open: null = just show the saved addresses, 'new' = adding, <id> = editing that address.
  const [editor, setEditor] = useState<string | null>(user && user.addresses.length === 0 ? 'new' : null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [saveNewAddress, setSaveNewAddress] = useState(true);

  // Payment
  const [payMethod, setPayMethod] = useState<PayMethod>('online');
  const [cod, setCod] = useState<CodConfig | null>(shopifyMode ? null : { enabled: true, fee: 0, maxOrderValue: 0 });
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);
  const [unavailable, setUnavailable] = useState<UnavailableLine[]>([]);
  const [couponIssue, setCouponIssue] = useState<string | null>(null);

  // Summary (collapsible on mobile) + coupon box
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [dir, setDir] = useState<'next' | 'prev' | null>(null); // last carousel direction (drives the slide animation)
  const [slide, setSlide] = useState(0); // which cart item the summary carousel is showing
  const touchX = useRef<number | null>(null);
  // The site header is sticky and tall — keep the summary just below it, wherever its height ends up.
  const [stickyTop, setStickyTop] = useState(176);
  const cardRef = useRef<HTMLDivElement>(null);
  const [cardH, setCardH] = useState(0);
  const [viewH, setViewH] = useState(typeof window === 'undefined' ? 800 : window.innerHeight);
  const [couponInput, setCouponInput] = useState('');
  const [couponMsg, setCouponMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Every unauthenticated visit to /checkout (e.g. straight from a "Buy Now" click) gets the login popup.
  useEffect(() => {
    if (!isAuthenticated) {
      openAuthModal('Please sign in or create an account to complete your order.');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated]);

  useEffect(() => {
    const header = document.querySelector('header');
    if (!header) return;
    const measure = () => {
      setStickyTop(Math.round(header.getBoundingClientRect().height) + 16);
      setViewH(window.innerHeight);
      if (cardRef.current) setCardH(Math.round(cardRef.current.getBoundingClientRect().height));
    };
    measure();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    ro?.observe(header);
    if (cardRef.current) ro?.observe(cardRef.current);
    window.addEventListener('resize', measure);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [isAuthenticated, cart.length === 0]);

  // Is Cash on Delivery switched on in the store settings (api/checkout.ts)?
  useEffect(() => {
    if (!shopifyMode) return;
    let alive = true;
    getCodConfig().then((c) => alive && setCod(c));
    return () => {
      alive = false;
    };
  }, [shopifyMode]);

  // Keep the form in sync with the user's saved profile/address once signed in.
  useEffect(() => {
    if (!user) return;
    const addr = user.addresses.find((a) => a.id === selectedAddressId);
    setFormData((prev) => ({
      ...prev,
      fullName: addr?.fullName || prev.fullName || user.fullName,
      email: prev.email || user.email,
      phone: addr?.phone || prev.phone || user.phone,
      ...(addr
        ? {
            addressLine1: addr.addressLine1,
            addressLine2: addr.addressLine2 || '',
            city: addr.city,
            state: addr.state,
            pincode: addr.pincode,
          }
        : {}),
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, selectedAddressId]);

  // If the account has no saved address, open the form; if it has some but none is picked yet, pick the default.
  useEffect(() => {
    if (!user) return;
    if (user.addresses.length === 0) {
      setEditor((e) => e ?? 'new');
    } else if (selectedAddressId === 'new' && editor === null) {
      const pick = getDefaultAddress(user) ?? user.addresses[0];
      setSelectedAddressId(pick.id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, user?.addresses.length]);

  // Normally the summary sticks just under the site header. If it is taller than the space left, stick it by its
  // bottom edge instead — the whole card is then reachable by scrolling the page, with no scrollbar inside the card.
  const stickyTopEff = Math.min(stickyTop, viewH - cardH - 16);

  // ----- COD availability for THIS order -----
  const codFee = cod?.fee ?? 0;
  const codBlockedReason = useMemo(() => {
    if (!cod) return null; // still loading
    if (!cod.enabled) return 'Cash on Delivery is not available right now.';
    if (cod.maxOrderValue > 0 && grandTotal + codFee > cod.maxOrderValue) {
      return `Available on orders up to ${inr(cod.maxOrderValue)}. Please pay online for this order.`;
    }
    return null;
  }, [cod, grandTotal, codFee]);
  const codUsable = Boolean(cod) && !codBlockedReason;
  const method: PayMethod = payMethod === 'cod' && codUsable ? 'cod' : 'online';
  const payable = grandTotal + (method === 'cod' ? codFee : 0);

  const stateOptions = useMemo(
    () => (formData.state && !INDIAN_STATES.includes(formData.state) ? [formData.state, ...INDIAN_STATES] : INDIAN_STATES),
    [formData.state]
  );

  // ----- gates -----
  if (!isAuthenticated || !user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <div className="w-16 h-16 rounded-full bg-vedic-card border border-vedic-gold/40 text-vedic-goldDeep flex items-center justify-center mx-auto">
          <User className="w-8 h-8" />
        </div>
        <h2 className="font-serif font-bold text-2xl text-vedic-dark">Sign In to Complete Your Order</h2>
        <p className="text-sm text-vedic-muted">Please sign in or create an account to proceed to checkout.</p>
        <button
          onClick={() => openAuthModal('Please sign in or create an account to complete your order.')}
          className="bg-gold-gradient text-vedic-dark px-7 py-3 rounded-full text-sm font-bold shadow-gold hover:brightness-105 transition"
        >
          Sign In / Register
        </button>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <div className="w-16 h-16 rounded-full bg-vedic-card border border-vedic-gold/40 text-vedic-goldDeep flex items-center justify-center mx-auto">
          <Package className="w-8 h-8" />
        </div>
        <h2 className="font-serif font-bold text-2xl text-vedic-dark">Your Cart is Empty</h2>
        <button
          onClick={() => navigate('/')}
          className="bg-gold-gradient text-vedic-dark px-7 py-3 rounded-full text-sm font-bold shadow-gold hover:brightness-105 transition"
        >
          Continue Shopping
        </button>
      </div>
    );
  }

  // ----- handlers -----
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    let { name, value } = e.target;
    if (name === 'pincode') value = value.replace(/\D/g, '').slice(0, 6);
    if (name === 'phone') value = value.replace(/[^\d+\s-]/g, '').slice(0, 16);
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const selectNewAddress = () => {
    setSelectedAddressId('new');
    setEditor('new');
    setFormData((prev) => ({ ...prev, ...emptyAddressFields }));
  };

  const pickAddress = (id: string) => {
    setSelectedAddressId(id);
    setEditor(null);
    setErrors({});
  };

  const editAddress = (id: string) => {
    setSelectedAddressId(id);
    setEditor(id);
    setErrors({});
  };

  const deleteAddress = async (id: string) => {
    if (!window.confirm('Remove this saved address?')) return;
    const ok = await removeAddress(id);
    if (!ok) return;
    const rest = user.addresses.filter((a) => a.id !== id);
    if (selectedAddressId === id) {
      if (rest.length) {
        const next = rest.find((a) => a.isDefault) ?? rest[0];
        setSelectedAddressId(next.id);
        setEditor(null);
      } else {
        setSelectedAddressId('new');
        setEditor('new');
        setFormData((prev) => ({ ...prev, ...emptyAddressFields }));
      }
    }
  };

  const validate = () => {
    const next: Record<string, string> = {};
    if (formData.fullName.trim().length < 2) next.fullName = 'Please enter your full name.';
    if (!normalizePhone(formData.phone)) next.phone = 'Enter a valid 10-digit mobile number.';
    if (!/^\S+@\S+\.\S+$/.test(formData.email.trim())) next.email = 'Enter a valid email address.';
    if (formData.addressLine1.trim().length < 5) next.addressLine1 = 'Please enter your house no. / street address.';
    if (!formData.city.trim()) next.city = 'Please enter your city.';
    if (!formData.state) next.state = 'Please select your state.';
    if (!/^[1-9]\d{5}$/.test(formData.pincode)) next.pincode = 'Enter a valid 6-digit pincode.';
    setErrors(next);
    return next;
  };

  const handleAddressSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) {
      // An error in a hidden address field → open the address form so the user can see and fix it.
      if (!editor && ['addressLine1', 'city', 'state', 'pincode'].some((k) => errs[k])) {
        setEditor(selectedAddressId && selectedAddressId !== 'new' ? selectedAddressId : 'new');
      }
      return;
    }
    const fields = {
      fullName: formData.fullName,
      phone: formData.phone,
      addressLine1: formData.addressLine1,
      addressLine2: formData.addressLine2,
      city: formData.city,
      state: formData.state,
      pincode: formData.pincode,
    };
    if (editor === 'new' && saveNewAddress) {
      await addAddress({ ...fields, country: 'India', isDefault: user.addresses.length === 0 });
    } else if (editor && editor !== 'new') {
      await updateAddress(editor, fields);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setStep(2);
  };

  const splitName = () => {
    const [firstName, ...rest] = formData.fullName.trim().split(/\s+/);
    return { firstName, lastName: rest.join(' ') };
  };

  // Online payment — Shopify's secure hosted checkout takes the money and creates the order.
  const handlePay = async () => {
    if (paying) return;
    setPaying(true);
    setPayError(null);
    setUnavailable([]);
    const { firstName, lastName } = splitName();
    const phone = `+91${normalizePhone(formData.phone)}`;
    const result = await beginCheckout(
      {
        email: formData.email.trim(),
        phone,
        address: {
          firstName,
          lastName,
          address1: formData.addressLine1,
          address2: formData.addressLine2 || undefined,
          city: formData.city,
          province: formData.state,
          zip: formData.pincode,
          country: 'India',
          phone,
        },
      },
      { acceptCouponIssue: Boolean(couponIssue) }
    );
    if (result.ok) {
      window.location.assign(result.url);
      return;
    }
    if (result.code === 'coupon') setCouponIssue(result.message);
    else setPayError(result.message);
    if (result.unavailable) setUnavailable(result.unavailable);
    setPaying(false);
  };

  // Cash on Delivery — order is created in Shopify as "payment pending" (api/checkout.ts).
  const handleCod = async () => {
    if (paying) return;
    setPaying(true);
    setPayError(null);
    setUnavailable([]);
    try {
      const lines: { variantId: string; quantity: number }[] = [];
      const missing: UnavailableLine[] = [];
      for (const item of cart) {
        const variantId = await resolveMerchandiseId(item);
        if (variantId) lines.push({ variantId, quantity: item.quantity });
        else missing.push({ productId: item.product.id, selectedSize: item.selectedSize, title: item.product.title });
      }
      if (missing.length) {
        setUnavailable(missing);
        setPayError('Some items are not available for online ordering. Please remove them to continue.');
        setPaying(false);
        return;
      }
      const { firstName, lastName } = splitName();
      const startedAt = Date.now();
      const order = await placeCodOrder({
        lines,
        buyer: {
          phone: `+91${normalizePhone(formData.phone)}`,
          address: {
            firstName,
            lastName,
            address1: formData.addressLine1,
            address2: formData.addressLine2 || undefined,
            city: formData.city,
            province: formData.state,
            zip: formData.pincode,
          },
        },
        couponCode: appliedCoupon,
      });
      navigate('/order-success', { replace: true, state: { fromCheckout: true, since: startedAt, cod: true, orderName: order.name } });
      clearCart();
    } catch (err) {
      if (err instanceof CheckoutApiError && err.status === 401) openAuthModal('Your session has expired. Please sign in again.');
      setPayError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
      setPaying(false);
    }
  };

  const handleDemoOrder = () => {
    const order = placeOrder({
      items: cart,
      subtotal,
      discountAmount,
      shippingFee,
      total: payable,
      shippingAddress: {
        fullName: formData.fullName,
        email: formData.email,
        phone: formData.phone,
        addressLine1: formData.addressLine1,
        addressLine2: formData.addressLine2,
        city: formData.city,
        state: formData.state,
        pincode: formData.pincode,
      },
      paymentMethod: method === 'cod' ? 'cod' : 'upi',
    });
    clearCart();
    navigate('/order-success', { state: { orderId: order.id, formData, grandTotal: payable, cod: method === 'cod' } });
  };

  const handlePlaceOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!shopifyMode) return handleDemoOrder();
    return method === 'cod' ? void handleCod() : void handlePay();
  };

  const handleApplyCoupon = () => {
    if (!couponInput.trim()) return;
    const r = applyCoupon(couponInput);
    setCouponMsg({ ok: r.success, text: r.message });
    if (r.success) setCouponInput('');
  };

  const toFreeShipping = Math.max(0, freeShippingThreshold - subtotal);
  const shippingProgress = Math.min(100, Math.round((subtotal / freeShippingThreshold) * 100));
  const itemCount = cart.reduce((n, i) => n + i.quantity, 0);
  const totalSaved = savings + discountAmount;

  const payLabel = paying
    ? method === 'cod'
      ? 'Placing your order…'
      : 'Preparing secure payment…'
    : method === 'cod'
    ? `Place COD Order · ${inr(payable)}`
    : `Pay ${inr(payable)} Securely`;

  const goldButton =
    'w-full h-12 bg-gold-gradient text-vedic-dark rounded-full font-bold text-sm shadow-[0_6px_16px_-8px_rgba(154,107,20,0.55)] hover:brightness-105 active:scale-[0.99] transition flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed';

  // -------------------------------------------------------------------------
  // Trust card
  // -------------------------------------------------------------------------
  const trustCard = (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-3 pt-1">
      {[
        { icon: <ShieldCheck className="w-4 h-4" />, title: 'Secure Payments', sub: 'UPI | Cards | NetBanking' },
        { icon: <Truck className="w-4 h-4" />, title: 'Pan-India Delivery', sub: 'Fast and reliable' },
        { icon: <RotateCcw className="w-4 h-4" />, title: 'Easy Returns', sub: 'Hassle-free process' },
        { icon: <BadgeCheck className="w-4 h-4" />, title: 'Authentic Products', sub: 'Quality checked' },
      ].map((t) => (
        <div key={t.title} className="flex items-center gap-2.5 min-w-0">
          <span className="w-8 h-8 rounded-full bg-vedic-card/80 text-vedic-goldDeep flex items-center justify-center shrink-0">{t.icon}</span>
          <span className="min-w-0 leading-tight">
            <span className="block text-[11px] font-bold text-vedic-dark">{t.title}</span>
            <span className="block text-[10px] text-vedic-muted mt-0.5">{t.sub}</span>
          </span>
        </div>
      ))}
    </div>
  );

  // -------------------------------------------------------------------------
  // Order summary (right column, narrow). Its button submits the same form as the one on the left.
  // -------------------------------------------------------------------------
  const summaryCard = (
    <aside className="bg-white rounded-2xl border border-vedic-gold/15 shadow-[0_1px_3px_rgba(0,0,0,0.04)] overflow-hidden">
      <button
        type="button"
        onClick={() => setSummaryOpen((o) => !o)}
        className="lg:hidden w-full flex items-center justify-between gap-3 px-5 py-4 bg-vedic-card/60 text-left"
        aria-expanded={summaryOpen}
      >
        <span className="flex items-center gap-2 text-sm font-bold text-vedic-dark">
          <Package className="w-4 h-4 text-vedic-goldDeep" /> {summaryOpen ? 'Hide' : 'Show'} order summary
          <ChevronDown className={`w-4 h-4 transition-transform ${summaryOpen ? 'rotate-180' : ''}`} />
        </span>
        <span className="text-base font-extrabold text-vedic-dark">{inr(payable)}</span>
      </button>

      <div className={`${summaryOpen ? 'block' : 'hidden'} lg:block p-4 space-y-3`}>
        <div className="hidden lg:flex items-baseline justify-between pb-2.5 border-b border-vedic-gold/20">
          <h3 className="font-serif font-bold text-lg text-vedic-dark">Order Summary</h3>
          <span className="text-xs font-semibold text-vedic-muted">
            {itemCount} {itemCount === 1 ? 'item' : 'items'}
          </span>
        </div>

        {/* Items — one at a time, swipe / arrows (no inner scrolling) */}
        {(() => {
          const idx = Math.min(slide, cart.length - 1);
          const item = cart[idx];
          const label = item.selectedSize || item.selectedVariant?.name;
          const size = item.selectedSize ?? null;
          const go = (d: number) => {
            setDir(d > 0 ? 'next' : 'prev');
            setSlide((idx + d + cart.length) % cart.length);
          };
          return (
            <div>
              <div
                className="relative h-40 rounded-xl bg-vedic-ivory border border-vedic-gold/15 overflow-hidden"
                onTouchStart={(e) => {
                  touchX.current = e.touches[0].clientX;
                }}
                onTouchEnd={(e) => {
                  if (touchX.current == null || cart.length < 2) return;
                  const dx = e.changedTouches[0].clientX - touchX.current;
                  touchX.current = null;
                  if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
                }}
              >
                <img
                  key={`${item.product.id}-${item.selectedSize ?? ''}`}
                  src={item.product.images[0]}
                  alt={item.product.title}
                  className={`absolute inset-0 h-full w-full object-cover ${dir === 'next' ? 'veda-slide-next' : dir === 'prev' ? 'veda-slide-prev' : ''}`}
                />
                <button
                  type="button"
                  onClick={() => {
                    setDir(null);
                    removeFromCart(item.product.id, size);
                  }}
                  disabled={paying}
                  aria-label={`Remove ${item.product.title}`}
                  className="group absolute top-2 right-2 w-7 h-7 rounded-full bg-white/90 border border-vedic-gold/20 text-vedic-muted hover:text-red-600 flex items-center justify-center transition-colors disabled:opacity-40"
                >
                  <X className="w-4 h-4" />
                  <span className="pointer-events-none absolute right-9 top-1/2 -translate-y-1/2 whitespace-nowrap rounded-md bg-vedic-dark px-2 py-1 text-[10px] font-semibold text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                    Remove item
                  </span>
                </button>
                {cart.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() => go(-1)}
                      aria-label="Previous item"
                      className="absolute left-1.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-white/90 border border-vedic-gold/20 text-vedic-dark hover:bg-vedic-card flex items-center justify-center transition-colors"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => go(1)}
                      aria-label="Next item"
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-white/90 border border-vedic-gold/20 text-vedic-dark hover:bg-vedic-card flex items-center justify-center transition-colors"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                    <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex items-center gap-1.5 rounded-full bg-black/30 px-2 py-1 backdrop-blur-sm" aria-hidden="true">
                      {cart.map((c, i) => (
                        <span
                          key={`${c.product.id}-${c.selectedSize ?? ''}`}
                          className={`h-1.5 rounded-full transition-all ${i === idx ? 'w-4 bg-white' : 'w-1.5 bg-white/60'}`}
                        />
                      ))}
                    </div>
                  </>
                )}
              </div>

              <div key={`${item.product.id}-${item.selectedSize ?? ''}`} className={`mt-2.5 space-y-1.5 ${dir ? 'veda-fade-up' : ''}`}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-vedic-dark leading-snug line-clamp-2">{item.product.title}</p>
                    {label && <p className="text-[11px] text-vedic-muted mt-0.5 leading-snug line-clamp-2">{label}</p>}
                  </div>
                  {cart.length > 1 && <span className="text-[11px] font-semibold text-vedic-muted shrink-0 mt-0.5">{idx + 1}/{cart.length}</span>}
                </div>
                <div className="flex items-center justify-between gap-2">
                  <div className="inline-flex items-center rounded-full border border-vedic-gold/40 bg-white overflow-hidden">
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.product.id, item.quantity - 1, size)}
                      disabled={paying}
                      aria-label="Decrease quantity"
                      className="w-7 h-7 flex items-center justify-center text-vedic-dark hover:bg-vedic-card transition-colors disabled:opacity-40"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="w-7 text-center text-[13px] font-bold text-vedic-dark" aria-live="polite">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.product.id, Math.min(20, item.quantity + 1), size)}
                      disabled={paying || item.quantity >= 20}
                      aria-label="Increase quantity"
                      className="w-7 h-7 flex items-center justify-center text-vedic-dark hover:bg-vedic-card transition-colors disabled:opacity-40"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                  <span className="text-base font-extrabold text-vedic-dark">{inr(unitPrice(item) * item.quantity)}</span>
                </div>
              </div>
            </div>
          );
        })()}

        {/* Coupon */}
        <div className="border-t border-vedic-gold/20 pt-3">
          {appliedCoupon ? (
            <div className="flex items-center justify-between gap-2 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2.5">
              <span className="flex items-center gap-1.5 text-xs font-bold text-emerald-800">
                <Tag className="w-3.5 h-3.5" /> {appliedCoupon} applied
              </span>
              <button
                type="button"
                onClick={() => {
                  removeCoupon();
                  setCouponMsg(null);
                  setCouponIssue(null);
                }}
                aria-label="Remove coupon"
                className="text-emerald-800 hover:text-emerald-950"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <>
              <div className="flex gap-2">
                <div className="relative flex-1 min-w-0">
                  <Tag className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-vedic-muted pointer-events-none" />
                  <input
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleApplyCoupon();
                      }
                    }}
                    placeholder="Coupon code"
                    className={`${inputBase} border-vedic-gold/30 pl-9 pr-2 uppercase placeholder:normal-case`}
                  />
                </div>
                <button
                  type="button"
                  onClick={handleApplyCoupon}
                  className="px-3.5 h-10 rounded-xl bg-gold-gradient text-vedic-dark text-xs font-bold hover:brightness-105 transition shrink-0"
                >
                  Apply
                </button>
              </div>
              {couponMsg && (
                <p className={`mt-1.5 text-[11px] font-medium ${couponMsg.ok ? 'text-emerald-700' : 'text-red-600'}`}>{couponMsg.text}</p>
              )}
            </>
          )}
        </div>

        {toFreeShipping > 0 && (
          <div className="bg-vedic-card/60 border border-vedic-gold/25 rounded-xl px-3.5 py-3">
            <p className="text-[11px] font-semibold text-vedic-dark flex items-center gap-1.5">
              <Truck className="w-3.5 h-3.5 text-vedic-goldDeep" />
              Add <span className="font-extrabold">{inr(toFreeShipping)}</span> more for free shipping
            </p>
            <div className="mt-2 h-1.5 rounded-full bg-white overflow-hidden">
              <div className="h-full bg-gold-gradient rounded-full transition-all" style={{ width: `${shippingProgress}%` }} />
            </div>
          </div>
        )}

        {/* Totals */}
        <dl className="space-y-1.5 text-sm border-t border-vedic-gold/20 pt-3">
          <div className="flex justify-between">
            <dt className="text-vedic-muted">Subtotal</dt>
            <dd className="font-semibold text-vedic-dark">{inr(subtotal)}</dd>
          </div>
          {discountAmount > 0 && (
            <div className="flex justify-between text-emerald-700">
              <dt>Coupon discount</dt>
              <dd className="font-semibold">-{inr(discountAmount)}</dd>
            </div>
          )}
          <div className="flex justify-between items-center">
            <dt className="text-vedic-muted">Shipping</dt>
            <dd
              className={
                shippingFee === 0
                  ? 'text-[11px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-md'
                  : 'font-semibold text-vedic-dark'
              }
            >
              {shippingFee === 0 ? 'FREE' : inr(shippingFee)}
            </dd>
          </div>
          {method === 'cod' && codFee > 0 && (
            <div className="flex justify-between">
              <dt className="text-vedic-muted">COD charge</dt>
              <dd className="font-semibold text-vedic-dark">{inr(codFee)}</dd>
            </div>
          )}
          {savings > 0 && (
            <div className="flex justify-between items-center text-xs text-emerald-700 font-medium bg-emerald-50 rounded-lg px-2.5 py-1.5">
              <dt>You're saving on products</dt>
              <dd className="font-bold">-{inr(savings)}</dd>
            </div>
          )}
        </dl>

        <div className="flex justify-between items-end pt-3 border-t border-vedic-gold/20">
          <div>
            <p className="font-serif font-bold text-lg text-vedic-dark">{method === 'cod' ? 'Pay on delivery' : 'Total'}</p>
            <p className="text-[10px] text-vedic-muted mt-0.5">
              {shopifyMode && method === 'online' ? 'Taxes & final shipping confirmed at payment' : 'Inclusive of all charges'}
            </p>
          </div>
          <p className="text-2xl leading-none font-extrabold text-vedic-dark font-serif">{inr(payable)}</p>
        </div>

        {totalSaved > 0 && (
          <div className="flex items-center gap-2.5 bg-emerald-50/70 border border-emerald-100 rounded-xl px-3 py-2">
            <Gift className="w-4 h-4 text-emerald-700 shrink-0" />
            <p className="text-[11px] text-emerald-800 leading-snug">
              <span className="block text-xs font-bold">You're saving {inr(totalSaved)} on this order!</span>
              {shippingFee === 0 && 'Free shipping applied.'}
            </p>
          </div>
        )}

        {/* Same action as the button on the left — submits whichever step's form is showing */}
        <div className="space-y-2 pt-1">
          <button type="submit" form="checkout-form" disabled={paying} className={goldButton}>
            {step === 1 ? (
              <>
                Continue to Payment <ArrowRight className="w-4 h-4" />
              </>
            ) : (
              <>
                {paying ? <Loader2 className="w-4 h-4 animate-spin" /> : method === 'cod' ? <Banknote className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                {payLabel}
              </>
            )}
          </button>
          {step === 2 && payError && (
            <p role="alert" className="text-[11px] font-semibold text-red-600 flex items-start gap-1">
              <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-px" /> {payError}
            </p>
          )}
          <p className="text-[11px] text-center text-vedic-muted flex items-center justify-center gap-1.5">
            <Lock className="w-3 h-3" /> Your information is safe with us
          </p>
        </div>
      </div>
    </aside>
  );

  // -------------------------------------------------------------------------
  // Render
  // -------------------------------------------------------------------------
  const addressFormOpen = editor !== null;

  return (
    <div className="max-w-[1080px] mx-auto px-4 pt-3 pb-28 md:pb-12">
      <style>{ANIM_CSS}</style>
      <div className="flex items-center gap-4 mb-6">
        <button
          type="button"
          onClick={() => navigate('/cart')}
          className="inline-flex items-center gap-2.5 text-sm text-vedic-muted hover:text-vedic-dark transition-colors"
        >
          <span className="w-8 h-8 rounded-full border border-vedic-gold/30 bg-white flex items-center justify-center">
            <ArrowLeft className="w-4 h-4" />
          </span>
          Back to cart
        </button>
        <span className="h-6 w-px bg-vedic-gold/40" aria-hidden="true" />
        <h1 className="font-serif font-bold text-xl sm:text-2xl text-vedic-dark leading-none">Checkout</h1>
      </div>

      <div className="mb-10">
        <Stepper step={step} onBack={() => setStep(1)} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] gap-5 lg:gap-7 items-start">
        {/* Right column: on desktop it stays fixed in view while the left side scrolls; on mobile it's a collapsible bar on top */}
        <div ref={cardRef} className="lg:order-2 lg:sticky lg:self-start" style={{ top: stickyTopEff }}>
          {summaryCard}
        </div>

        <div className="lg:order-1 min-w-0">
          {step === 1 ? (
            <form id="checkout-form" onSubmit={handleAddressSubmit} noValidate className="space-y-6">
              {/* Card 1 — contact */}
              <SectionCard
                n={1}
                title="Contact details"
                subtitle="We'll use this information to keep you updated about your order."
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field label="Full name *" error={errors.fullName}>
                    <IconInput
                      icon={<User className="w-4 h-4" />}
                      type="text"
                      name="fullName"
                      autoComplete="name"
                      value={formData.fullName}
                      onChange={handleInputChange}
                      hasError={Boolean(errors.fullName)}
                    />
                  </Field>
                  <Field label="Mobile number *" error={errors.phone}>
                    <IconInput
                      icon={<Phone className="w-4 h-4" />}
                      type="tel"
                      name="phone"
                      inputMode="tel"
                      autoComplete="tel"
                      placeholder="10-digit mobile number"
                      value={formData.phone}
                      onChange={handleInputChange}
                      hasError={Boolean(errors.phone)}
                    />
                  </Field>
                  <Field label="Email address *" error={errors.email} className="sm:col-span-2">
                    <IconInput
                      icon={<Mail className="w-4 h-4" />}
                      type="email"
                      name="email"
                      autoComplete="email"
                      value={formData.email}
                      onChange={handleInputChange}
                      hasError={Boolean(errors.email)}
                    />
                  </Field>
                </div>
              </SectionCard>

              {/* Card 2 — delivery address */}
              <SectionCard
                n={2}
                title="Delivery address"
                subtitle={user.addresses.length ? 'Choose a saved address or add a new one.' : 'Where should we deliver your order?'}
                right={
                  user.addresses.length > 0 ? (
                    <button
                      type="button"
                      onClick={selectNewAddress}
                      className="shrink-0 inline-flex items-center gap-1.5 px-3 sm:px-3.5 h-9 rounded-xl border border-vedic-gold/60 text-vedic-goldDeep text-xs font-bold hover:bg-vedic-card transition-colors"
                    >
                      <Plus className="w-4 h-4" /> <span className="hidden sm:inline">Add new address</span>
                      <span className="sm:hidden">Add new</span>
                    </button>
                  ) : undefined
                }
              >
                {user.addresses.length > 0 && (
                  <div className="space-y-3" role="radiogroup" aria-label="Saved addresses">
                    {user.addresses.map((addr) => {
                      const on = selectedAddressId === addr.id;
                      const open = expandedId === addr.id;
                      return (
                        <div
                          key={addr.id}
                          className={`rounded-xl border transition-all ${
                            on ? 'border-vedic-gold bg-vedic-card/40 ring-1 ring-vedic-gold/40' : 'border-vedic-gold/25 bg-white hover:border-vedic-gold/60'
                          }`}
                        >
                          <div
                            role="radio"
                            aria-checked={on}
                            tabIndex={0}
                            onClick={() => pickAddress(addr.id)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                pickAddress(addr.id);
                              }
                            }}
                            className="flex items-center gap-3 p-3.5 cursor-pointer"
                          >
                            <span
                              className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                                on ? 'border-vedic-gold bg-vedic-gold' : 'border-vedic-muted/40 bg-white'
                              }`}
                            >
                              {on && <Check className="w-3 h-3 text-white" strokeWidth={3} />}
                            </span>
                            <span className="hidden sm:flex w-9 h-9 rounded-full bg-white border border-vedic-gold/20 text-vedic-goldDeep items-center justify-center shrink-0">
                              <MapPin className="w-5 h-5" />
                            </span>
                            <div className="flex-1 min-w-0">
                              <p className="flex flex-wrap items-center gap-2 text-sm font-bold text-vedic-dark">
                                {addr.fullName}
                                {addr.isDefault && (
                                  <span className="text-[10px] font-bold text-vedic-goldDeep bg-vedic-card border border-vedic-gold/30 px-2 py-0.5 rounded-md">Default</span>
                                )}
                              </p>
                              <p className="text-xs text-vedic-muted mt-0.5 truncate">
                                {addr.addressLine1}, {addr.city}, {addr.state} - {addr.pincode}
                              </p>
                            </div>
                            <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                              <button
                                type="button"
                                onClick={() => editAddress(addr.id)}
                                className="flex items-center gap-1 text-xs font-bold text-vedic-goldDeep hover:underline px-2 py-1.5"
                              >
                                <Pencil className="w-3.5 h-3.5" /> <span className="hidden sm:inline">Edit</span>
                              </button>
                              <span className="w-px h-5 bg-vedic-gold/30" />
                              <button
                                type="button"
                                onClick={() => deleteAddress(addr.id)}
                                aria-label="Delete address"
                                className="p-2 text-vedic-muted hover:text-red-600 transition-colors"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setExpandedId(open ? null : addr.id)}
                                aria-label={open ? 'Hide address details' : 'Show address details'}
                                aria-expanded={open}
                                className="p-2 text-vedic-dark"
                              >
                                <ChevronDown className={`w-4 h-4 transition-transform ${open ? 'rotate-180' : ''}`} />
                              </button>
                            </div>
                          </div>
                          {open && (
                            <div className="px-4 pb-4 pl-[3.25rem] sm:pl-[6.25rem] text-xs text-vedic-muted space-y-1">
                              <p>
                                {addr.addressLine1}
                                {addr.addressLine2 ? `, ${addr.addressLine2}` : ''}, {addr.city}, {addr.state} - {addr.pincode}
                              </p>
                              <p>Mobile: {addr.phone}</p>
                              {!addr.isDefault && (
                                <button type="button" onClick={() => setDefaultAddress(addr.id)} className="font-bold text-vedic-goldDeep hover:underline">
                                  Make this my default address
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {addressFormOpen && (
                  <div className={user.addresses.length > 0 ? 'mt-5 pt-5 border-t border-vedic-gold/20' : ''}>
                    {user.addresses.length > 0 && (
                      <div className="flex items-center justify-between mb-4">
                        <p className="text-sm font-bold text-vedic-dark">{editor === 'new' ? 'New address' : 'Edit address'}</p>
                        <button
                          type="button"
                          onClick={() => {
                            const keep = user.addresses.find((a) => a.id === editor) ?? getDefaultAddress(user) ?? user.addresses[0];
                            setSelectedAddressId(keep.id);
                            setEditor(null);
                            setErrors({});
                          }}
                          className="text-xs font-bold text-vedic-muted hover:text-vedic-dark"
                        >
                          Cancel
                        </button>
                      </div>
                    )}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <Field label="House no. / Street address *" error={errors.addressLine1} className="sm:col-span-2">
                        <input
                          type="text"
                          name="addressLine1"
                          autoComplete="address-line1"
                          value={formData.addressLine1}
                          onChange={handleInputChange}
                          className={`${inputBase} ${errors.addressLine1 ? 'border-red-400' : 'border-vedic-gold/30'}`}
                        />
                      </Field>
                      <Field label="Landmark / Area (optional)" className="sm:col-span-2">
                        <input
                          type="text"
                          name="addressLine2"
                          autoComplete="address-line2"
                          value={formData.addressLine2}
                          onChange={handleInputChange}
                          className={`${inputBase} border-vedic-gold/30`}
                        />
                      </Field>
                      <Field label="Pincode *" error={errors.pincode}>
                        <input
                          type="text"
                          name="pincode"
                          inputMode="numeric"
                          autoComplete="postal-code"
                          maxLength={6}
                          value={formData.pincode}
                          onChange={handleInputChange}
                          className={`${inputBase} ${errors.pincode ? 'border-red-400' : 'border-vedic-gold/30'}`}
                        />
                      </Field>
                      <Field label="City *" error={errors.city}>
                        <input
                          type="text"
                          name="city"
                          autoComplete="address-level2"
                          value={formData.city}
                          onChange={handleInputChange}
                          className={`${inputBase} ${errors.city ? 'border-red-400' : 'border-vedic-gold/30'}`}
                        />
                      </Field>
                      <Field label="State *" error={errors.state} className="sm:col-span-2">
                        <select
                          name="state"
                          autoComplete="address-level1"
                          value={formData.state}
                          onChange={handleInputChange}
                          className={`${inputBase} ${errors.state ? 'border-red-400' : 'border-vedic-gold/30'}`}
                        >
                          <option value="">Select state</option>
                          {stateOptions.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </Field>
                    </div>
                    {editor === 'new' ? (
                      <label className="flex items-center gap-2 text-xs text-vedic-muted cursor-pointer mt-4">
                        <input
                          type="checkbox"
                          checked={saveNewAddress}
                          onChange={(e) => setSaveNewAddress(e.target.checked)}
                          className="w-4 h-4 accent-vedic-gold"
                        />
                        Save this address to my account for next time
                      </label>
                    ) : (
                      <p className="text-[11px] text-vedic-muted mt-4">Your changes will be saved to this address when you continue.</p>
                    )}
                  </div>
                )}
              </SectionCard>

              <div className="space-y-3">
                <button type="submit" disabled={paying} className={goldButton}>
                  Continue to Payment <ArrowRight className="w-4 h-4" />
                </button>
                <p className="text-[11px] text-center text-vedic-muted flex items-center justify-center gap-1.5">
                  <Lock className="w-3 h-3" /> Your information is safe with us
                </p>
              </div>
            </form>
          ) : (
            <form id="checkout-form" onSubmit={handlePlaceOrder} className="space-y-6">
              <SectionCard
                title="Delivering to"
                right={
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    disabled={paying}
                    className="shrink-0 flex items-center gap-1 text-xs font-bold text-vedic-goldDeep hover:underline disabled:opacity-50"
                  >
                    <Pencil className="w-3 h-3" /> Change
                  </button>
                }
              >
                <div className="flex items-start gap-3 min-w-0">
                  <span className="w-10 h-10 rounded-full bg-vedic-card border border-vedic-gold/25 text-vedic-goldDeep flex items-center justify-center shrink-0">
                    <MapPin className="w-5 h-5" />
                  </span>
                  <div className="text-xs min-w-0">
                    <p className="font-bold text-vedic-dark text-sm">{formData.fullName}</p>
                    <p className="text-vedic-muted mt-0.5 leading-relaxed">
                      {formData.addressLine1}
                      {formData.addressLine2 ? `, ${formData.addressLine2}` : ''}, {formData.city}, {formData.state} - {formData.pincode}
                    </p>
                    <p className="text-vedic-muted mt-0.5 break-all">
                      {formData.phone} · {formData.email}
                    </p>
                  </div>
                </div>
              </SectionCard>

              <SectionCard n={3} title="Payment method" subtitle="Choose how you'd like to pay.">
                <div className="space-y-3">
                  <div role="radiogroup" aria-label="Payment method" className="space-y-3">
                    <PayOption
                      selected={method === 'online'}
                      onSelect={() => setPayMethod('online')}
                      icon={<CreditCard className="w-5 h-5" />}
                      title="Pay Online"
                      subtitle="UPI, Credit / Debit Card, Net Banking & Wallets"
                      badge="Recommended"
                    >
                      <div className="flex flex-wrap gap-1.5">
                        {['UPI', 'Visa', 'Mastercard', 'RuPay', 'Net Banking', 'Wallets'].map((c) => (
                          <span key={c} className="text-[10px] font-bold text-vedic-dark bg-white border border-vedic-gold/30 px-2 py-0.5 rounded-md">
                            {c}
                          </span>
                        ))}
                      </div>
                      <p className="text-[11px] text-vedic-muted leading-relaxed mt-2.5 flex items-start gap-1.5">
                        <Lock className="w-3 h-3 mt-0.5 shrink-0 text-emerald-600" />
                        {shopifyMode
                          ? "You'll be taken to our secure payment page to complete the payment. Your order is confirmed the moment it succeeds."
                          : 'Encrypted, secure payment. Your order is confirmed as soon as the payment succeeds.'}
                      </p>
                      {codFee > 0 && cod?.enabled && (
                        <p className="text-[11px] font-semibold text-emerald-700 mt-1.5">No extra charges — save {inr(codFee)} vs Cash on Delivery.</p>
                      )}
                    </PayOption>

                    <PayOption
                      selected={method === 'cod'}
                      disabled={!codUsable}
                      onSelect={() => setPayMethod('cod')}
                      icon={cod === null ? <Loader2 className="w-5 h-5 animate-spin" /> : <Banknote className="w-5 h-5" />}
                      title="Cash on Delivery"
                      subtitle={
                        cod === null
                          ? 'Checking availability…'
                          : codBlockedReason ?? (codFee > 0 ? `Pay when your order arrives · ${inr(codFee)} COD charge` : 'Pay in cash when your order arrives')
                      }
                    >
                      <ul className="text-[11px] text-vedic-muted leading-relaxed space-y-1">
                        <li className="flex items-start gap-1.5">
                          <Check className="w-3 h-3 mt-0.5 shrink-0 text-emerald-600" /> Pay {inr(payable)} to the delivery partner at your doorstep.
                        </li>
                        <li className="flex items-start gap-1.5">
                          <Check className="w-3 h-3 mt-0.5 shrink-0 text-emerald-600" /> We may contact you on your mobile to confirm the order before dispatch.
                        </li>
                        <li className="flex items-start gap-1.5">
                          <Check className="w-3 h-3 mt-0.5 shrink-0 text-emerald-600" /> Please keep the exact amount ready if possible.
                        </li>
                      </ul>
                    </PayOption>
                  </div>

                  {couponIssue && (
                    <div className="flex items-start gap-2 text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2.5">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-px" />
                      <span>{couponIssue} Press the button again to continue without it.</span>
                    </div>
                  )}
                  {payError && (
                    <div role="alert" className="flex items-start gap-2 text-[12px] font-semibold text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2.5">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-px" />
                      <span>{payError}</span>
                    </div>
                  )}
                  {unavailable.length > 0 && (
                    <div className="space-y-2 text-xs bg-red-50 border border-red-200 rounded-xl p-3">
                      <p className="font-bold text-red-700">Please remove these to continue:</p>
                      {unavailable.map((u) => (
                        <div key={`${u.productId}-${u.selectedSize ?? ''}`} className="flex items-center justify-between gap-2">
                          <span className="text-vedic-dark truncate">{u.title}</span>
                          <button
                            type="button"
                            onClick={() => {
                              removeFromCart(u.productId, u.selectedSize ?? null);
                              setUnavailable((list) => list.filter((x) => x !== u));
                            }}
                            className="text-red-700 font-bold hover:underline shrink-0"
                          >
                            Remove
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </SectionCard>

              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    disabled={paying}
                    className="h-12 px-4 rounded-full text-sm font-bold border border-vedic-gold/40 bg-white text-vedic-dark hover:bg-vedic-card transition-colors disabled:opacity-50 flex items-center gap-1.5"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span className="hidden sm:inline">Back</span>
                  </button>
                  <button type="submit" disabled={paying} className={`${goldButton} flex-1`}>
                    {paying ? <Loader2 className="w-4 h-4 animate-spin" /> : method === 'cod' ? <Banknote className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                    {payLabel}
                  </button>
                </div>
                <p className="text-[11px] text-center text-vedic-muted flex items-center justify-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> Your details are encrypted and never shared.
                </p>
              </div>
            </form>
          )}

          <div className="mt-6 pt-5 border-t border-vedic-gold/15">{trustCard}</div>
        </div>
      </div>
    </div>
  );
};