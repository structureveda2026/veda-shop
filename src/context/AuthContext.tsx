import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { AuthUser, Address } from '../types/auth';
import { CartItem, Order } from '../types/ecommerce';
import * as authService from '../services/authService';
import {
  AuthApiError,
  clearTokens,
  fetchProfile,
  getAccessToken,
  hasStoredSession,
  isCustomerAccountEnabled,
  requestOtp,
  signOut,
  verifyOtp,
} from '../lib/customerAccount';

interface PlaceOrderInput {
  items: CartItem[];
  subtotal: number;
  discountAmount: number;
  shippingFee: number;
  total: number;
  shippingAddress: Order['shippingAddress'];
  paymentMethod: string;
}

interface AuthContextType {
  user: AuthUser | null;
  isAuthenticated: boolean;
  orders: Order[];
  authError: string | null;
  isSubmitting: boolean;
  logout: () => void;
  updateProfile: (updates: { fullName?: string; phone?: string }) => Promise<boolean>;
  addAddress: (address: Omit<Address, 'id'>) => Promise<boolean>;
  updateAddress: (addressId: string, updates: Partial<Omit<Address, 'id'>>) => Promise<boolean>;
  removeAddress: (addressId: string) => Promise<boolean>;
  setDefaultAddress: (addressId: string) => Promise<boolean>;
  placeOrder: (input: PlaceOrderInput) => Order;
  clearAuthError: () => void;
  /** true when mobile-OTP login is available (see lib/customerAccount.ts). */
  shopifyAuth: boolean;
  /** true while a remembered Shopify session is being re-checked after a page load. */
  authLoading: boolean;
  /** Kept for existing callers (Orders pages): opens the mobile-OTP login popup. */
  signInWithShopify: (options?: { returnTo?: string; loginHint?: string }) => Promise<void>;
  /** Login step 1 — Shiprocket sends an OTP to the mobile number. Resolves to the challenge for step 2. */
  sendLoginOtp: (phone: string) => Promise<string | null>;
  /** Login step 2 — checks the OTP and signs in. Only numbers that already ordered via Shiprocket can log in. */
  confirmLoginOtp: (phone: string, otp: string, challenge: string) => Promise<boolean>;
  /** The login session token — null when signed out or expired. */
  getAccessToken: () => Promise<string | null>;
  // Global login/register popup, triggered from anywhere (cart, wishlist, buy now, header…)
  isAuthModalOpen: boolean;
  authModalTab: 'login' | 'register';
  authModalReason: string | null;
  openAuthModal: (reason?: string, tab?: 'login' | 'register') => void;
  closeAuthModal: () => void;
  setAuthModalTab: (tab: 'login' | 'register') => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const defaultDefaultAddress = (addresses: Address[]) => addresses.find((a) => a.isDefault) ?? addresses[0];

// Account ids look like `phone:9876543210` — the mobile number is the account.
const ACCOUNT_PREFIX = 'phone:';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const shopifyAuth = isCustomerAccountEnabled();
  const [authLoading, setAuthLoading] = useState<boolean>(() => shopifyAuth && hasStoredSession());
  const [user, setUser] = useState<AuthUser | null>(() => {
    const session = authService.getSession();
    // Only a mobile-OTP account with a live session counts — never a leftover local account.
    return session && session.id.startsWith(ACCOUNT_PREFIX) && hasStoredSession() ? session : null;
  });
  const [orders, setOrders] = useState<Order[]>(() => {
    const session = authService.getSession();
    return session ? authService.getUserOrders(session.id) : [];
  });
  const [authError, setAuthError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState<'login' | 'register'>('login');
  const [authModalReason, setAuthModalReason] = useState<string | null>(null);

  useEffect(() => {
    setOrders(user ? authService.getUserOrders(user.id) : []);
  }, [user]);

  // Re-check the remembered login on every page load (drops it if expired, reloads the profile).
  useEffect(() => {
    if (!shopifyAuth) return;
    if (!hasStoredSession()) {
      setAuthLoading(false);
      return;
    }
    let cancelled = false;
    const forget = () => {
      clearTokens();
      authService.logoutSession();
      if (!cancelled) setUser(null);
    };
    (async () => {
      try {
        const token = await getAccessToken();
        if (!token) return forget();
        const profile = await fetchProfile(token);
        if (!cancelled) setUser(authService.upsertShopifyUser(profile));
      } catch (e) {
        // A rejected session ends it; a network hiccup keeps the cached account so the page still works.
        if (e instanceof AuthApiError && e.status === 401) forget();
      } finally {
        if (!cancelled) setAuthLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const signInWithShopify: AuthContextType['signInWithShopify'] = async () => {
    openAuthModal('Please log in with your mobile number to continue.');
  };

  const sendLoginOtp: AuthContextType['sendLoginOtp'] = async (phone) => {
    setIsSubmitting(true);
    setAuthError(null);
    try {
      return await requestOtp(phone);
    } catch (e) {
      setAuthError(e instanceof Error ? e.message : 'Could not send the OTP. Please try again.');
      return null;
    } finally {
      setIsSubmitting(false);
    }
  };

  const confirmLoginOtp: AuthContextType['confirmLoginOtp'] = async (phone, otp, challenge) => {
    setIsSubmitting(true);
    setAuthError(null);
    try {
      const profile = await verifyOtp(phone, otp, challenge);
      setUser(authService.upsertShopifyUser(profile));
      setAuthLoading(false);
      closeAuthModal();
      return true;
    } catch (e) {
      setAuthError(e instanceof Error ? e.message : 'Could not verify the OTP. Please try again.');
      return false;
    } finally {
      setIsSubmitting(false);
    }
  };

  const openAuthModal = useCallback((reason?: string, tab: 'login' | 'register' = 'login') => {
    setAuthError(null);
    setAuthModalReason(reason ?? null);
    setAuthModalTab(tab);
    setIsAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setIsAuthModalOpen(false);
    setAuthModalReason(null);
    setAuthError(null);
  }, []);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  const logout = () => {
    authService.logoutSession();
    setUser(null);
    setOrders([]);
    if (shopifyAuth) void signOut(); // also ends the session on Shopify
  };

  const updateProfile: AuthContextType['updateProfile'] = async (updates) => {
    if (!user) return false;
    try {
      const updated = await authService.updateUserProfile(user.id, updates);
      setUser(updated);
      return true;
    } catch (e) {
      setAuthError(e instanceof Error ? e.message : 'Could not update your profile.');
      return false;
    }
  };

  const addAddress: AuthContextType['addAddress'] = async (address) => {
    if (!user) return false;
    try {
      const updated = await authService.addUserAddress(user.id, address);
      setUser(updated);
      return true;
    } catch (e) {
      setAuthError(e instanceof Error ? e.message : 'Could not save this address.');
      return false;
    }
  };

  const updateAddress: AuthContextType['updateAddress'] = async (addressId, updates) => {
    if (!user) return false;
    try {
      const updated = await authService.updateUserAddress(user.id, addressId, updates);
      setUser(updated);
      return true;
    } catch (e) {
      setAuthError(e instanceof Error ? e.message : 'Could not update this address.');
      return false;
    }
  };

  const removeAddress: AuthContextType['removeAddress'] = async (addressId) => {
    if (!user) return false;
    try {
      const updated = await authService.removeUserAddress(user.id, addressId);
      setUser(updated);
      return true;
    } catch (e) {
      setAuthError(e instanceof Error ? e.message : 'Could not remove this address.');
      return false;
    }
  };

  const setDefaultAddress: AuthContextType['setDefaultAddress'] = async (addressId) => {
    if (!user) return false;
    try {
      const updated = await authService.setDefaultUserAddress(user.id, addressId);
      setUser(updated);
      return true;
    } catch (e) {
      setAuthError(e instanceof Error ? e.message : 'Could not update your default address.');
      return false;
    }
  };

  const placeOrder: AuthContextType['placeOrder'] = (input) => {
    if (!user) throw new Error('You must be signed in to place an order.');
    const now = new Date();
    const order: Order = {
      id: `VA-ORD-${Math.floor(100000 + Math.random() * 900000)}`,
      date: now.toISOString(),
      items: input.items,
      subtotal: input.subtotal,
      discountAmount: input.discountAmount,
      shippingFee: input.shippingFee,
      total: input.total,
      shippingAddress: input.shippingAddress,
      paymentMethod: input.paymentMethod,
      status: 'Placed',
      trackingNumber: `VS-TRK-${Math.floor(10000000 + Math.random() * 90000000)}`,
      estimatedDelivery: new Date(now.getTime() + 5 * 24 * 60 * 60 * 1000).toDateString(),
    };
    const saved = authService.createUserOrder(user.id, order);
    setOrders((prev) => [saved, ...prev]);
    return saved;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        orders,
        authError,
        isSubmitting,
        logout,
        updateProfile,
        addAddress,
        updateAddress,
        removeAddress,
        setDefaultAddress,
        placeOrder,
        clearAuthError,
        shopifyAuth,
        authLoading,
        signInWithShopify,
        sendLoginOtp,
        confirmLoginOtp,
        getAccessToken,
        isAuthModalOpen,
        authModalTab,
        authModalReason,
        openAuthModal,
        closeAuthModal,
        setAuthModalTab,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};

/** Convenience helper — the address a form should be pre-filled with. */
export const getDefaultAddress = (user: AuthUser | null): Address | undefined =>
  user ? defaultDefaultAddress(user.addresses) : undefined;