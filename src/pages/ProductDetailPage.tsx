import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useParams, useNavigate, Link, Navigate } from 'react-router-dom';
import { MOCK_PRODUCTS } from '../data/products';
import { Product, ProductVariant } from '../types/ecommerce';
import { fetchProductDetail, isShopifyEnabled, ShopifyProductDetail } from '../lib/shopify';
import { resolveDiscount } from '../lib/pricing';
import {
  OptionVariant,
  Selection,
  buildDemoOptions,
  defaultSelection,
  findVariant,
  selectionLabel,
  visibleOptions,
} from '../lib/purchaseOptions';
import { Breadcrumb } from '../components/Breadcrumb';
import { ProductCard } from '../components/ProductCard';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useRecentlyViewed } from '../context/RecentlyViewedContext';
import { AddToCartControl } from '../components/AddToCartControl';
import { PincodeChecker } from '../components/PincodeChecker';
import { PurchaseOptionsPanel } from '../components/PurchaseOptionsPanel';
import { BenefitBadges } from '../components/BenefitBadges';
import { ProductGallery } from '../components/ProductGallery';
import { CertificateViewerModal } from '../components/CertificateViewerModal';
import { ProductReviewsSection } from '../components/ProductReviewsSection';
import { ProductAccordion, AccordionSection } from '../components/ProductAccordion';
import { ReviewerAvatars } from '../components/ReviewerAvatars';
import { FindMyGemstoneModal } from '../components/FindMyGemstoneModal';
import { FindMyProductModal } from '../components/FindMyProductModal';
import { PUJA_KIT_META } from '../data/pujaKitData';
import { getGemstoneListingPath } from '../services/gemstoneCatalogService';
import { YANTRA_META } from '../data/yantraData';
import { getMaterialName, getYantraTypeName } from '../services/yantraCatalogService';
import {
  Star, ShieldCheck, Truck, Heart, ArrowRight, CheckCircle2,
  Sparkles, Share2, Info, HelpCircle, Phone, FileText, Lock, Compass, BookOpen, Package, Users
} from 'lucide-react';

// WhatsApp's own logo — lucide-react has no brand icon for it, so it's drawn inline (currentColor, like the others).
const WhatsAppIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M12.01 2C6.48 2 2 6.48 2 12c0 1.85.5 3.58 1.36 5.07L2 22l5.06-1.33A9.94 9.94 0 0 0 12.01 22C17.53 22 22 17.52 22 12S17.53 2 12.01 2Zm5.78 14.12c-.24.68-1.4 1.33-1.93 1.4-.5.07-1.06.1-1.71-.11a12.9 12.9 0 0 1-1.87-.7c-3.3-1.43-5.32-4.79-5.48-5.01-.16-.22-1.31-1.74-1.31-3.33 0-1.58.83-2.36 1.12-2.68.29-.32.63-.4.84-.4h.6c.19 0 .45-.04.7.54.24.58.83 2 .9 2.15.08.15.13.32.02.52-.1.2-.16.32-.31.5-.16.18-.33.4-.47.53-.16.15-.32.32-.14.63.19.31.83 1.37 1.78 2.22 1.22 1.09 2.25 1.43 2.56 1.59.31.16.5.13.68-.08.19-.2.79-.92.99-1.24.2-.31.4-.26.68-.16.28.1 1.78.84 2.08 1 .31.15.51.23.58.36.08.13.08.75-.16 1.44Z"/>
  </svg>
);

// Passed as a query string, this becomes the message that's already typed in when the chat opens.
const WHATSAPP_NUMBER = '919621340116';
const whatsappChatUrl = (subject: string) =>
  `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(`Hi, I'd like to know more about ${subject}.`)}`;

const StandardProductDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();

  const baseProduct = MOCK_PRODUCTS.find((p) => p.slug === slug) || MOCK_PRODUCTS[0];

  // With Shopify enabled, Shopify is the source of truth for what this page shows and sells:
  // title, description, price / compare-at price, SKU and whether it's in stock. The local product
  // only fills in what Shopify doesn't hold (rating, benefits, category…) and is the fallback if
  // the request fails. The Shopify handle is the product's slug — same as the cart and gallery use.
  const shopifyOn = isShopifyEnabled();
  // undefined = still loading · null = Shopify has no such product / request failed · object = its data
  const [remote, setRemote] = useState<ShopifyProductDetail | null | undefined>(undefined);
  useEffect(() => {
    if (!shopifyOn) return;
    let live = true;
    setRemote(undefined);
    fetchProductDetail(baseProduct.slug)
      .then((detail) => live && setRemote(detail))
      .catch(() => live && setRemote(null));
    return () => {
      live = false;
    };
  }, [baseProduct.slug, shopifyOn]);
  const isSyncing = shopifyOn && remote === undefined;

  const isGemstone = baseProduct.category === 'gemstones';
  // Rudraksha products (incl. kavach / rakhis) get Rudraksha wording, the Rudraksha finder in the guidance box
  // and the purchase options (Only Bead / Silver Pendant, X-Ray Tested, Lab Certificate) under the buy buttons.
  const isRudraksha = baseProduct.category.startsWith('rudraksha');
  // Puja kits / puja samagri are not stones: no carat, cut, treatment or lab report. They get kit facts
  // (deity, serves, weight), a "What's inside" list, puja-vidhi wording and a "which kit / talk to a pandit" box.
  const isPujaKit = baseProduct.category === 'puja-kits' || baseProduct.category === 'puja-samagri';
  // Kit contents & facts (Shopify: custom.kit_contents / kit_deity / kit_serves metafields — see data/pujaKitData.ts).
  const kitMeta = useMemo(() => PUJA_KIT_META.find((m) => m.slug === baseProduct.slug), [baseProduct.slug]);
  const kitContents = kitMeta?.contents ?? [];

  // Yantras are not stones or puja kits: no carat, cut, treatment or lab report. They get yantra facts (deity, material,
  // size, direction, day, mantra), placement & worship wording and an energization note.
  // Shopify: custom.yantra_* metafields — see services/yantraCatalogService.ts.
  const isYantra = baseProduct.category === 'yantra';
  const yantraMeta = useMemo(() => YANTRA_META.find((m) => m.slug === baseProduct.slug), [baseProduct.slug]);

  // Purchase options — with Shopify they are the product's own options and variants, so the price shown is the
  // very price Shopify charges. Until Shopify is connected a demo set is used. If Shopify is on but has nothing
  // for this product, it is simply sold as it is (no options).
  const purchase = useMemo(() => {
    if (!isRudraksha) return null;
    if (remote) return { options: visibleOptions(remote.options), variants: remote.variants };
    if (!shopifyOn) return buildDemoOptions(baseProduct);
    return null;
  }, [isRudraksha, remote, shopifyOn, baseProduct]);

  const [picked, setPicked] = useState<Selection | null>(null);
  useEffect(() => {
    setPicked(null);
  }, [purchase]);
  const selection = useMemo<Selection>(
    () => picked ?? (purchase ? defaultSelection(purchase.options, purchase.variants) : {}),
    [picked, purchase]
  );
  const optionLabel = purchase ? selectionLabel(purchase.options, selection) : '';

  // The variant this page is showing and selling right now.
  const activeVariant = useMemo<OptionVariant | undefined>(() => {
    if (purchase) return findVariant(purchase.variants, selection);
    return remote ? remote.variants.find((v) => v.availableForSale) ?? remote.variants[0] : undefined;
  }, [purchase, selection, remote]);
  // The ticked combination has no variant in Shopify (that combination was never created) → it can't be sold.
  const comboMissing = Boolean(purchase) && !activeVariant;

  const product = useMemo<Product>(() => {
    // Demo data (or Shopify unavailable): the % comes from the actual vs discounted price.
    const local = resolveDiscount(baseProduct.price, baseProduct.compareAtPrice);
    const base: Product = { ...baseProduct, compareAtPrice: local.compareAtPrice, discount: local.percent };
    if (remote) {
      // Prices are shown in ₹ — only trust Shopify's number when it's actually INR.
      const inr = activeVariant?.currencyCode === 'INR';
      return {
        ...base,
        title: remote.title || base.title,
        description: remote.description || base.description,
        sku: activeVariant?.sku || base.sku,
        price: inr ? activeVariant!.price : base.price,
        compareAtPrice: inr ? activeVariant!.compareAtPrice : base.compareAtPrice,
        discount: inr ? activeVariant!.discountPercent : base.discount,
        // Shopify only tells us in-stock / sold-out here; the cart sync trims a line to the real stock.
        stock: activeVariant?.availableForSale ? Math.max(base.stock, 20) : 0,
      };
    }
    // Demo options: price of the ticked combination.
    if (activeVariant) {
      return {
        ...base,
        price: activeVariant.price,
        compareAtPrice: activeVariant.compareAtPrice,
        discount: activeVariant.discountPercent,
      };
    }
    return base;
  }, [baseProduct, remote, activeVariant]);

  const [openSection, setOpenSection] = useState<string | null>('overview');
  const [quantity, setQuantity] = useState(1);

  // Gemstone Option Selection (Section 31 & PDP Spec)
  const [gemOption, setGemOption] = useState<'Loose Stone' | 'Silver Ring' | 'Gold Ring' | 'Pendant' | 'Custom Jewellery'>('Loose Stone');

  // Modals
  const [isCertViewerOpen, setIsCertViewerOpen] = useState(false);
  const [isFinderOpen, setIsFinderOpen] = useState(false);

  const { addToCart, getCartLine, buyNow } = useCart();
  const { toggleWishlist, isInWishlist } = useWishlist();
  const { addRecentlyViewed } = useRecentlyViewed();

  useEffect(() => {
    if (baseProduct) {
      addRecentlyViewed(baseProduct);
      setQuantity(1);
      window.scrollTo(0, 0);
    }
  }, [slug]);

  const isLiked = isInWishlist(product.id);

  // Laptop: once the price has scrolled up out of sight, a pill bar with price + Add / Buy appears at the bottom;
  // it goes away again as soon as the price is back in view.
  const priceRef = useRef<HTMLDivElement>(null);
  const [showStickyBar, setShowStickyBar] = useState(false);
  useEffect(() => {
    const check = () => {
      const el = priceRef.current;
      if (!el) return setShowStickyBar(false);
      // price has scrolled up under the sticky header → show the bar; it is back in view → hide it
      setShowStickyBar(el.getBoundingClientRect().bottom < 180);
    };
    check();
    window.addEventListener('scroll', check, { passive: true });
    window.addEventListener('resize', check);
    return () => {
      window.removeEventListener('scroll', check);
      window.removeEventListener('resize', check);
    };
  });

  // The line this page's Add control works on: for Rudraksha each option combination is its own line,
  // for gemstones each setting/fitting is.
  const cartLineOption = purchase ? optionLabel || undefined : isGemstone ? gemOption : undefined;
  // The chosen Shopify variant travels with the cart line, so the cart adds exactly that variant at its price.
  const cartVariant: ProductVariant | undefined =
    purchase && activeVariant
      ? {
          id: activeVariant.id,
          name: optionLabel || activeVariant.title,
          price: product.price,
          compareAtPrice: product.compareAtPrice,
          inStock: activeVariant.availableForSale,
        }
      : undefined;

  const maxQuantity = Math.min(20, product.stock > 0 ? product.stock : 20);

  // Can't be bought while Shopify's price is still loading, or when Shopify says it's sold out / has no such combination.
  const isSoldOut = product.stock === 0;
  const cannotBuy = isSoldOut || isSyncing;
  const unavailableLabel = comboMissing ? 'UNAVAILABLE' : 'SOLD OUT';

  const handleBuyNow = (e: React.MouseEvent) => {
    if (cannotBuy) return;
    // Opens Shiprocket's checkout right here (cart drawer beside it); an item already in the cart isn't added twice.
    buyNow(product, quantity, cartVariant, cartLineOption, e.nativeEvent);
  };

  const relatedProducts = MOCK_PRODUCTS.filter(
    (p) => p.category === product.category && p.id !== product.id
  ).slice(0, 4);

  // Guidance box. Gemstone / Rudraksha: "Is this … right for you?" (Finder + WhatsApp). Puja kit: which kit / vidhi help.
  const guidanceBox = isYantra ? (
    <div className="bg-amber-50 p-4 rounded-2xl border border-amber-200 space-y-2">
      <h4 className="font-serif font-bold text-xs text-amber-900 flex items-center gap-1.5">
        <Compass className="w-4 h-4 text-vedic-gold" /> Not sure which yantra, or where to place it?
      </h4>
      <p className="text-[11px] text-amber-900 leading-snug">
        Tell us your purpose and we'll help you choose — a pandit can also energize your yantra before it ships.
      </p>
      <div className="flex items-center justify-between gap-3 pt-1 text-xs">
        <Link to="/yantra#yantra-finder" className="font-bold text-vedic-maroon hover:underline">
          FIND MY YANTRA →
        </Link>
        <a
          href={whatsappChatUrl('this yantra')}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1.5 font-bold text-[#25D366] hover:underline"
        >
          <WhatsAppIcon className="w-4 h-4" />
          ASK A PANDIT ON WHATSAPP
        </a>
      </div>
    </div>
  ) : isPujaKit ? (
    <div className="bg-amber-50 p-4 rounded-2xl border border-amber-200 space-y-2">
      <h4 className="font-serif font-bold text-xs text-amber-900 flex items-center gap-1.5">
        <Compass className="w-4 h-4 text-vedic-gold" /> Not sure which kit suits your puja?
      </h4>
      <p className="text-[11px] text-amber-900 leading-snug">
        Tell us the deity or occasion and we'll help you pick the right kit — pandit support is available for the vidhi.
      </p>
      <div className="flex items-center justify-between gap-3 pt-1 text-xs">
        <Link to="/puja-kits#puja-kit-finder" className="font-bold text-vedic-maroon hover:underline">
          FIND MY KIT →
        </Link>
        <a
          href={whatsappChatUrl('this puja kit')}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1.5 font-bold text-[#25D366] hover:underline"
        >
          <WhatsAppIcon className="w-4 h-4" />
          ASK A PANDIT ON WHATSAPP
        </a>
      </div>
    </div>
  ) : (
    <div className="bg-amber-50 p-4 rounded-2xl border border-amber-200 space-y-2">
      <h4 className="font-serif font-bold text-xs text-amber-900 flex items-center gap-1.5">
        <Compass className="w-4 h-4 text-vedic-gold" /> Is this {isRudraksha ? 'Rudraksha' : 'gemstone'} right for you?
      </h4>
      <p className="text-[11px] text-amber-900 leading-snug">
        {isRudraksha ? 'Rudraksha' : 'Gemstone'} suitability depends on individual astrological factors. Get personalized guidance before purchase.
      </p>
      <div className="flex items-center justify-between gap-3 pt-1 text-xs">
        <button
          onClick={() => setIsFinderOpen(true)}
          className="font-bold text-vedic-maroon hover:underline"
        >
          CHECK MY {isRudraksha ? 'RUDRAKSHA' : 'GEMSTONE'} →
        </button>
        <a
          href={whatsappChatUrl(isRudraksha ? 'a Rudraksha' : 'a gemstone')}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1.5 font-bold text-[#25D366] hover:underline"
        >
          <WhatsAppIcon className="w-4 h-4" />
          CHAT ON WHATSAPP
        </a>
      </div>
    </div>
  );


  // ---- Detail accordion sections (text comes from Shopify metafields — see lib/productSections.ts) ----
  const detailText = (t?: string) =>
    t ? <p className="text-xs md:text-sm text-vedic-charcoal leading-relaxed whitespace-pre-line">{t}</p> : null;
  const aboutNode1 = (true) ? (
      <div className="space-y-4 text-xs md:text-sm text-vedic-charcoal leading-relaxed">
                <p>{product.description}</p>
        {isYantra ? (
          <>
            <h4 className="font-serif font-bold text-base text-vedic-goldDeep pt-2">Traditional Association</h4>
            <p className="bg-vedic-ivory p-4 rounded-2xl border border-vedic-gold/20 italic">
              "A yantra is a sacred geometric form, traditionally worshipped with its own mantra in the home or workplace. Devotees associate each yantra with the intentions of the deity it is dedicated to. It is a devotional object — not a medical, legal or financial remedy."
            </p>
          </>
        ) : isPujaKit ? (
          <>
            <h4 className="font-serif font-bold text-base text-vedic-goldDeep pt-2">Why a complete kit</h4>
            <p className="bg-vedic-ivory p-4 rounded-2xl border border-vedic-gold/20 italic">
              "Puja is traditionally performed with sincerity and the right samagri at hand. This kit brings the dry samagri together with a simple vidhi guide, so nothing is missed on the day."
            </p>
          </>
        ) : (
          <>
            <h4 className="font-serif font-bold text-base text-vedic-goldDeep pt-2">Traditional Vedic Association</h4>
            <p className="bg-vedic-ivory p-4 rounded-2xl border border-vedic-gold/20 italic">
              "In Vedic astrological tradition, this gemstone is traditionally associated with balancing planetary frequencies and inviting divine grace."
            </p>
          </>
        )}
      </div>
  ) : null;
  const specificationsNode2 = (true) ? (
      <div className={isPujaKit && !isYantra ? 'space-y-5' : 'grid grid-cols-2 md:grid-cols-4 lg:grid-cols-2 gap-4 text-xs'}>
        {isYantra ? (
          <>
            <div className="p-3 bg-vedic-ivory rounded-xl border border-vedic-gold/20"><span className="text-vedic-muted block">Yantra</span><strong>{getYantraTypeName(product.subcategory)}</strong></div>
            <div className="p-3 bg-vedic-ivory rounded-xl border border-vedic-gold/20"><span className="text-vedic-muted block">Dedicated To</span><strong>{yantraMeta?.deity || '—'}</strong></div>
            <div className="p-3 bg-vedic-ivory rounded-xl border border-vedic-gold/20"><span className="text-vedic-muted block">Material</span><strong>{getMaterialName(yantraMeta?.material ?? '', product.material ?? '') || '—'}</strong></div>
            <div className="p-3 bg-vedic-ivory rounded-xl border border-vedic-gold/20"><span className="text-vedic-muted block">Size</span><strong>{yantraMeta?.size || product.dimensions || '—'}</strong></div>
            <div className="p-3 bg-vedic-ivory rounded-xl border border-vedic-gold/20"><span className="text-vedic-muted block">Weight</span><strong>{product.weight || '—'}</strong></div>
            <div className="p-3 bg-vedic-ivory rounded-xl border border-vedic-gold/20"><span className="text-vedic-muted block">Best Day to Begin</span><strong>{yantraMeta?.day || '—'}</strong></div>
            <div className="p-3 bg-vedic-ivory rounded-xl border border-vedic-gold/20"><span className="text-vedic-muted block">Direction</span><strong>{yantraMeta?.direction || '—'}</strong></div>
            <div className="p-3 bg-vedic-ivory rounded-xl border border-vedic-gold/20"><span className="text-vedic-muted block">In the Box</span><strong>{yantraMeta?.includes.join(', ') || 'Yantra, placement guide'}</strong></div>
          </>
        ) : isPujaKit ? (
          <>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
              <div className="p-3 bg-vedic-ivory rounded-xl border border-vedic-gold/20"><span className="text-vedic-muted block">Kit For</span><strong>{kitMeta?.deity || 'Puja'}</strong></div>
              <div className="p-3 bg-vedic-ivory rounded-xl border border-vedic-gold/20"><span className="text-vedic-muted block">Suitable For</span><strong>{kitMeta?.serves || 'Home puja'}</strong></div>
              <div className="p-3 bg-vedic-ivory rounded-xl border border-vedic-gold/20"><span className="text-vedic-muted block">Net Weight</span><strong>{product.weight || '—'}</strong></div>
              <div className="p-3 bg-vedic-ivory rounded-xl border border-vedic-gold/20"><span className="text-vedic-muted block">Items in Kit</span><strong>{kitContents.length > 0 ? kitContents.length : '—'}</strong></div>
              <div className="p-3 bg-vedic-ivory rounded-xl border border-vedic-gold/20"><span className="text-vedic-muted block">Material</span><strong>{product.material || 'Pure puja samagri, packed & sealed'}</strong></div>
              <div className="p-3 bg-vedic-ivory rounded-xl border border-vedic-gold/20"><span className="text-vedic-muted block">Includes</span><strong>Step-by-step vidhi guide</strong></div>
              <div className="p-3 bg-vedic-ivory rounded-xl border border-vedic-gold/20"><span className="text-vedic-muted block">Packaging</span><strong>Sealed &amp; moisture-safe</strong></div>
              <div className="p-3 bg-vedic-ivory rounded-xl border border-vedic-gold/20"><span className="text-vedic-muted block">Delivery</span><strong>Ships across India</strong></div>
            </div>
            {kitContents.length > 0 && (
              <div className="space-y-2">
                <h4 className="font-serif font-bold text-base text-vedic-goldDeep">Complete samagri list</h4>
                <ul className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-x-6 gap-y-2 text-xs md:text-sm text-vedic-charcoal">
                  {kitContents.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-vedic-gold shrink-0 mt-0.5" />
                      {item}
                    </li>
                  ))}
                </ul>
                <p className="text-[11px] text-vedic-muted pt-1">
                  Fresh items such as flowers, fruits, milk and curd are best bought fresh on the day of the puja.
                </p>
              </div>
            )}
          </>
        ) : isRudraksha ? (
          // Rudraksha has no carat/mineral-family concept — these fields come from Shopify
          // product metafields once connected (per-Mukhi origin, bead size, certification…);
          // demo defaults from the local catalog fill in until then.
          <>
            <div className="p-3 bg-vedic-ivory rounded-xl border border-vedic-gold/20"><span className="text-vedic-muted block">Mukhi (Faces)</span><strong>{product.mukhi || 'Standard'}</strong></div>
            <div className="p-3 bg-vedic-ivory rounded-xl border border-vedic-gold/20"><span className="text-vedic-muted block">Origin</span><strong>{product.origin || 'Nepal (Himalayan Region)'}</strong></div>
            <div className="p-3 bg-vedic-ivory rounded-xl border border-vedic-gold/20"><span className="text-vedic-muted block">Bead Size</span><strong>{product.sizes?.[0] || product.dimensions || '—'}</strong></div>
            <div className="p-3 bg-vedic-ivory rounded-xl border border-vedic-gold/20"><span className="text-vedic-muted block">Weight</span><strong>{product.weight || '—'}</strong></div>
            <div className="p-3 bg-vedic-ivory rounded-xl border border-vedic-gold/20"><span className="text-vedic-muted block">Material</span><strong>{product.material || '100% Original Authentic Rudraksha'}</strong></div>
            <div className="p-3 bg-vedic-ivory rounded-xl border border-vedic-gold/20"><span className="text-vedic-muted block">Certification</span><strong>{product.labCertified ? (product.certificationLab || 'X-Ray Tested & Lab Certified') : 'Not Certified'}</strong></div>
            <div className="p-3 bg-vedic-ivory rounded-xl border border-vedic-gold/20"><span className="text-vedic-muted block">Energization</span><strong>{product.energizationNote || 'Traditionally Energized before dispatch'}</strong></div>
            <div className="p-3 bg-vedic-ivory rounded-xl border border-vedic-gold/20"><span className="text-vedic-muted block">Recommended Rashi</span><strong>{product.rashi?.join(', ') || 'All Rashis'}</strong></div>
          </>
        ) : (
          <>
            <div className="p-3 bg-vedic-ivory rounded-xl border border-vedic-gold/20"><span className="text-vedic-muted block">Mineral Family</span><strong>{product.material || 'Corundum'}</strong></div>
            <div className="p-3 bg-vedic-ivory rounded-xl border border-vedic-gold/20"><span className="text-vedic-muted block">Carat Weight</span><strong>{product.carat || 2.25} Ct</strong></div>
            <div className="p-3 bg-vedic-ivory rounded-xl border border-vedic-gold/20"><span className="text-vedic-muted block">Origin</span><strong>{product.origin || 'Ceylon'}</strong></div>
            <div className="p-3 bg-vedic-ivory rounded-xl border border-vedic-gold/20"><span className="text-vedic-muted block">Treatment</span><strong>{product.treatment || 'Untreated'}</strong></div>
            <div className="p-3 bg-vedic-ivory rounded-xl border border-vedic-gold/20"><span className="text-vedic-muted block">Shape & Cut</span><strong>{product.shape || 'Oval'}</strong></div>
            <div className="p-3 bg-vedic-ivory rounded-xl border border-vedic-gold/20"><span className="text-vedic-muted block">Certification Lab</span><strong>{product.certificationLab || 'GTL Lab'}</strong></div>
          </>
        )}
      </div>
  ) : null;
  const howToWearNode3 = (isYantra) ? (
      <div className="space-y-3 text-xs md:text-sm text-vedic-charcoal leading-relaxed">
        <p><strong>Direction:</strong> {yantraMeta?.direction || 'The North-East or East of your puja space, or as advised by your pandit.'}</p>
        <p><strong>Best day to begin:</strong> {yantraMeta?.day || 'An auspicious day, as advised by your pandit.'}</p>
        <p><strong>Installation:</strong> Bathe and keep the space clean. Place the yantra on a clean, raised seat facing the right direction, light a diya and take a sankalp.</p>
        {yantraMeta?.mantra && (
          <p><strong>Mantra:</strong> <span className="italic">{yantraMeta.mantra}</span> — chant it after offering a diya and flowers.</p>
        )}
        <p><strong>Energization:</strong> {product.energizationNote || 'A pandit can energize your yantra (Pran Pratishtha) on request — contact us before ordering.'}</p>
        <p className="text-[11px] text-vedic-muted">Practices vary by family and lineage — please confirm with your pandit if you follow a specific tradition.</p>
      </div>
  ) : null;
  const howToWearNode4 = (isPujaKit) ? (
      <div className="space-y-3 text-xs md:text-sm text-vedic-charcoal leading-relaxed">
        <p><strong>Prepare:</strong> Bathe, wear clean clothes and clean the puja space. Keep the samagri from this kit and fresh items (flowers, fruit, milk) ready.</p>
        <p><strong>Sankalp &amp; invocation:</strong> Light the diya, take the sankalp and invoke the deity, following the vidhi guide included in the kit.</p>
        <p><strong>Offerings:</strong> Offer the samagri in the order given in the guide — kumkum, akshat, chandan, flowers, dhoop and aarti.</p>
        <p><strong>Conclude:</strong> Finish with aarti and prasad. A pandit can guide you over WhatsApp if you have any doubt about the vidhi.</p>
      </div>
  ) : null;
  const howToWearNode5 = (!isPujaKit && !isYantra) ? (
      <div className="space-y-3 text-xs md:text-sm text-vedic-charcoal leading-relaxed">
        <p><strong>Metal:</strong> Gold, Silver, or Panchdhatu as per birth chart requirement.</p>
        <p><strong>Finger:</strong> Prescribed finger based on planet (e.g. Ring finger for Sun, Little finger for Mercury, Middle finger for Saturn).</p>
        <p><strong>Ritual:</strong> Cleanse in Gangajal and energize with Vedic Beeja Mantras on the prescribed weekday morning.</p>
      </div>
  ) : null;
  const careNode6 = (isPujaKit) ? (
      <div className="space-y-2 text-xs md:text-sm text-vedic-charcoal leading-relaxed">
        <p>• {product.careInstructions || 'Store unused samagri in a cool, dry place.'}</p>
        <p>• Keep the pouches sealed after opening to keep the fragrance and freshness.</p>
        <p>• Keep away from direct sunlight, moisture and children.</p>
      </div>
  ) : null;
  const careNode7 = (isYantra) ? (
      <div className="space-y-2 text-xs md:text-sm text-vedic-charcoal leading-relaxed">
        <p>• {product.careInstructions || 'Wipe gently with a soft dry cloth.'}</p>
        <p>• Copper and brass naturally darken with time — this is normal and does not affect the yantra.</p>
        <p>• Keep the yantra on a clean, raised surface in your puja space — not on the floor or near footwear.</p>
        <p>• Avoid harsh chemicals, abrasive scrubbing and moisture.</p>
      </div>
  ) : null;
  const careNode8 = (!isPujaKit && !isYantra) ? (
      <div className="space-y-2 text-xs md:text-sm text-vedic-charcoal leading-relaxed">
        <p>• Clean gently using warm soapy water and a soft cloth.</p>
        <p>• Avoid harsh chemicals, household cleaners, and extreme heat.</p>
        <p>• Store separately in a velvet pouch to prevent scratches.</p>
      </div>
  ) : null;
  const benefitsNode =
    product.benefits && product.benefits.length > 0 ? (
      <ul className="space-y-2 text-xs md:text-sm text-vedic-charcoal leading-relaxed">
        {product.benefits.map((b, i) => (
          <li key={i} className="flex gap-2"><span className="text-vedic-gold">•</span><span>{b}</span></li>
        ))}
      </ul>
    ) : null;
  const returnsNode = product.details?.returns_exchanges ? (
    detailText(product.details.returns_exchanges)
  ) : (
    <p className="text-xs md:text-sm text-vedic-charcoal leading-relaxed">
      {product.returnInformation || 'Please read our Returns & Refund policy for eligibility.'}{' '}
      <Link to="/policies/returns" className="text-vedic-maroon font-semibold underline">View policy</Link>
    </p>
  );
  const accordionSections: AccordionSection[] = [
    { key: 'overview', title: 'Product Overview', content: (aboutNode1) },
    { key: 'benefits', title: 'Benefits', content: benefitsNode },
    { key: 'howToWear', title: isYantra ? 'Placement & Worship' : isPujaKit ? 'How to Perform the Puja' : 'How to wear?', content: detailText(product.details?.how_to_wear) || (howToWearNode3 || howToWearNode4 || howToWearNode5) },
    { key: 'bestDay', title: 'Best day to wear', content: detailText(product.details?.best_day_to_wear) },
    { key: 'mythology', title: 'The Mythology Behind It', content: detailText(product.details?.mythology) },
    { key: 'specs', title: 'Product Specifications', content: (specificationsNode2) },
    { key: 'care', title: 'Care Instructions', content: detailText(product.details?.care_instructions) || (careNode6 || careNode7 || careNode8) },
    { key: 'packaging', title: 'Packaging', content: detailText(product.details?.packaging) },
    { key: 'returns', title: 'Returns + Exchanges', content: returnsNode },
    { key: 'cashback', title: 'Cashback Terms & Conditions', content: detailText(product.details?.cashback_terms) },
    { key: 'reviews', title: `Reviews (${product.reviewCount})`, content: <ProductReviewsSection product={product} /> },
  ];


  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-12 bg-vedic-ivory text-vedic-dark pb-24 md:pb-12">
      {/* Modals */}
      <CertificateViewerModal
        isOpen={isCertViewerOpen}
        onClose={() => setIsCertViewerOpen(false)}
        stoneTitle={product.title}
        labName={product.certificationLab || 'Government Approved Gemological Testing Lab'}
        reportNumber={product.certificateNumber || 'GTL-2026-9982'}
        weight={`${product.carat || 2.25} Carat`}
        treatment={product.treatment || 'No indications of heating observed / Untreated'}
      />
      {isRudraksha ? (
        <FindMyProductModal isOpen={isFinderOpen} onClose={() => setIsFinderOpen(false)} />
      ) : (
        !isPujaKit && !isYantra && <FindMyGemstoneModal isOpen={isFinderOpen} onClose={() => setIsFinderOpen(false)} />
      )}

      {/* Breadcrumb */}
      <Breadcrumb
        items={[
          { label: product.category, path: `/collections/${product.category}` },
          { label: product.title },
        ]}
      />

      {/* Main Product Hero Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        {/* Left Column: Image Gallery (6 Cols) — the card keeps the picture's own square size (it no longer
            stretches down to the height of the info card beside it). */}
        <div className="lg:col-span-6 space-y-4 lg:sticky lg:top-[12.5rem] lg:self-start">
          {/* Thumbnails (left, vertical) + main image/video. Images & videos come from the product's
              Shopify media when Shopify is enabled; each one can be opened in full view. */}
          <ProductGallery
            key={product.id}
            title={product.title}
            handle={product.slug}
            images={product.images}
            videos={product.videos}
            overlay={
              <>
                {product.discount > 0 && (
                  <span className="absolute top-4 left-4 bg-vedic-maroon text-vedic-dark text-xs font-bold px-3 py-1 rounded-full shadow-md">
                    {product.discount}% OFF
                  </span>
                )}
                <button
                  onClick={() => toggleWishlist(product)}
                  aria-label={isLiked ? 'Remove from wishlist' : 'Add to wishlist'}
                  className="absolute top-4 right-4 bg-white/90 backdrop-blur-md p-2.5 rounded-full shadow-md text-vedic-maroon hover:bg-vedic-gold transition-colors"
                >
                  <Heart className={`w-5 h-5 ${isLiked ? 'fill-current text-red-600' : ''}`} />
                </button>
              </>
            }
          />

          {/* Lab Certificate Preview Trigger for Gemstones */}
          {isGemstone && (
            <div className="bg-white p-4 rounded-2xl border border-vedic-gold/30 flex items-center justify-between shadow-sm">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-vedic-gold shrink-0" />
                <div>
                  <h4 className="font-serif font-bold text-xs text-vedic-goldDeep">Government Approved Lab Report</h4>
                  <p className="text-[10px] text-vedic-muted">Species, Carat Weight & Treatment Verified</p>
                </div>
              </div>
              <button
                onClick={() => setIsCertViewerOpen(true)}
                className="bg-vedic-gold hover:bg-vedic-goldDark text-vedic-dark font-bold text-[10px] px-3.5 py-1.5 rounded-full shadow-sm shrink-0"
              >
                VIEW CERTIFICATE
              </button>
            </div>
          )}
        </div>

        {/* Right Column (6 Cols): on laptop it scrolls with the page while the picture on the left stays in view.
            Information & CTAs first, then the details tabs. Below lg it simply stacks as before. */}
        <div className="lg:col-span-6 min-w-0 space-y-12 lg:space-y-6">
        <div className="space-y-6 bg-white rounded-3xl p-6 md:p-8 border border-vedic-gold/20 shadow-card">
          {/* Title + rating; on laptop the price box sits to the LEFT of the title */}
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:gap-5">
            <div ref={priceRef} className="order-2 lg:shrink-0 space-y-1.5 lg:text-right lg:flex lg:flex-col lg:items-end">
              {isSyncing ? (
                <div className="h-9 w-40 rounded-lg bg-vedic-beige animate-pulse" aria-busy="true" />
              ) : (
                <>
                  {product.discount > 0 && (
                    <span className="inline-block text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                      {product.discount}% OFF
                    </span>
                  )}
                  <div className="flex items-baseline gap-3">
                    <span className="text-3xl font-extrabold text-vedic-dark">
                      ₹{product.price.toLocaleString('en-IN')}
                    </span>
                    {product.compareAtPrice > product.price && (
                      <span className="text-base text-vedic-muted line-through">
                        ₹{product.compareAtPrice.toLocaleString('en-IN')}
                      </span>
                    )}
                  </div>
                </>
              )}
              <p className="text-[10px] text-emerald-700 font-semibold">Taxes included. EMI options available.</p>
            </div>

            <div className="order-1 min-w-0 lg:flex-1">
              <h1 className="font-serif font-extrabold text-2xl md:text-3xl text-vedic-dark leading-snug">
                {product.title}
              </h1>

              <div className="flex items-center gap-3 mt-2 flex-wrap">
                <div className="flex text-amber-400">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className={`w-4 h-4 ${i < Math.round(product.rating) ? 'fill-current' : 'text-gray-300'}`} />
                  ))}
                </div>
                {product.reviewCount > 0 && <span className="text-xs font-bold text-vedic-dark">{product.rating}</span>}
                {product.reviewCount > 0 && <ReviewerAvatars className="border-l border-vedic-beige pl-3" />}
                <span className="text-xs text-vedic-muted">
                  {product.reviewCount > 0 ? `${product.reviewCount} Reviews` : 'No reviews yet'}
                </span>
              </div>
              {product.labCertified && (
                <div className="mt-2">
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-800 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" /> Lab Certified
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Puja kit facts — who it's for, how much it serves, weight. (No stone attributes on a puja kit.) */}
          {isPujaKit && (
            <div className="flex flex-wrap gap-2 pt-1">
              {[kitMeta?.deity, kitMeta?.serves, product.weight && `Net ${product.weight}`, 'Vidhi Guide Included'].filter(Boolean).map((chip) => (
                <span key={chip as string} className="px-3 py-1 bg-vedic-ivory border border-vedic-gold/30 rounded-full text-xs font-bold text-vedic-goldDeep">
                  {chip}
                </span>
              ))}
              <span className="px-3 py-1 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-full text-xs font-bold">
                Sealed &amp; Fresh
              </span>
            </div>
          )}

          {/* Yantra facts — dedicated deity, material, size. (No stone attributes on a yantra.) */}
          {isYantra && (
            <div className="flex flex-wrap gap-2 pt-1">
              {[yantraMeta?.deity, getMaterialName(yantraMeta?.material ?? '', product.material ?? ''), yantraMeta?.size || product.dimensions].filter(Boolean).map((chip) => (
                <span key={chip as string} className="px-3 py-1 bg-vedic-ivory border border-vedic-gold/30 rounded-full text-xs font-bold text-vedic-goldDeep">
                  {chip}
                </span>
              ))}
              <span className="px-3 py-1 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-full text-xs font-bold">
                Energization on Request
              </span>
            </div>
          )}

          {/* Stone attribute chips — gemstones only; Rudraksha has its options under the buy buttons instead. */}
          {!isRudraksha && !isPujaKit && !isYantra && (
            <div className="flex flex-wrap gap-2 pt-1">
              <span className="px-3 py-1 bg-vedic-ivory border border-vedic-gold/30 rounded-full text-xs font-bold text-vedic-goldDeep">
                Natural Mined
              </span>
              <span className="px-3 py-1 bg-vedic-ivory border border-vedic-gold/30 rounded-full text-xs font-bold text-vedic-goldDeep">
                {product.origin || 'Ceylon (Sri Lanka)'}
              </span>
              <span className="px-3 py-1 bg-vedic-ivory border border-vedic-gold/30 rounded-full text-xs font-bold text-vedic-goldDeep">
                {product.carat || 2.25} Carat
              </span>
              <span className="px-3 py-1 bg-vedic-ivory border border-vedic-gold/30 rounded-full text-xs font-bold text-vedic-goldDeep">
                {product.shape || 'Oval Cut'}
              </span>
              <span className="px-3 py-1 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-full text-xs font-bold">
                Untreated
              </span>
            </div>
          )}

          {/* Select Your Option (Part 4) — Setting / Fitting selector temporarily disabled.
              gemOption keeps its default ("Loose Stone"), so cart lines are unchanged.
              To bring it back, remove this comment wrapper. */}
          {/*
          <div className="space-y-2 border-t border-vedic-beige pt-4">
            <label className="block text-xs font-bold text-vedic-dark uppercase tracking-wider">
              Select Setting / Fitting Option:
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {(['Loose Stone', 'Silver Ring', 'Gold Ring', 'Pendant', 'Custom Jewellery'] as const).map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setGemOption(opt)}
                  className={`py-2 px-2.5 rounded-xl border text-xs font-bold transition-all ${
                    gemOption === opt
                      ? 'bg-vedic-gold text-vedic-dark border-vedic-gold shadow-md'
                      : 'bg-vedic-ivory text-vedic-dark border-vedic-gold/30 hover:border-vedic-gold'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>
          */}

          {/* Gemstones keep the guidance box here; on Rudraksha pages it sits at the very bottom of the card. */}
          {!isRudraksha && !isPujaKit && !isYantra && guidanceBox}

          {/* Rudraksha purchase options: Type (Only Bead / Silver Pendant), X-Ray Tested, Lab Certificate, Quantity. */}
          {purchase && (
            <div className="space-y-2.5">
              <PurchaseOptionsPanel
                options={purchase.options}
                variants={purchase.variants}
                selection={selection}
                onSelect={(name, value) => setPicked({ ...selection, [name]: value })}
                quantity={quantity}
                onQuantity={setQuantity}
                maxQuantity={maxQuantity}
              />
              {comboMissing && (
                <p className="text-xs font-semibold text-red-700">
                  This combination isn't available right now — please change your selection.
                </p>
              )}
            </div>
          )}

          {/* Rudraksha: benefits of this particular Rudraksha, shown as icons.
              Stones: the Treatment Disclosure box. */}
          {isYantra ? (
            <div className="space-y-4">
              {yantraMeta?.mantra && (
                <div className="bg-vedic-ivory p-3 rounded-xl border border-vedic-gold/25 space-y-1">
                  <h4 className="text-xs font-bold text-vedic-dark uppercase tracking-wider">Mantra</h4>
                  <p className="text-xs md:text-sm text-vedic-charcoal italic leading-relaxed">&ldquo;{yantraMeta.mantra}&rdquo;</p>
                </div>
              )}
              <div className="grid grid-cols-3 gap-2">
                {[
                  { Icon: Compass, label: 'Placement & worship guide' },
                  { Icon: Package, label: 'Padded, secure packaging' },
                  { Icon: Users, label: 'Pandit energization on request' },
                ].map(({ Icon, label }) => (
                  <div key={label} className="flex flex-col items-center text-center gap-1.5 p-2.5 rounded-xl bg-vedic-ivory border border-vedic-gold/20">
                    <Icon className="w-5 h-5 text-vedic-maroon" strokeWidth={1.75} />
                    <span className="text-[10px] font-semibold leading-tight text-vedic-dark">{label}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : isPujaKit ? (
            <div className="space-y-4">
              {kitContents.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-vedic-dark uppercase tracking-wider">What's inside this kit</h4>
                  <div className="flex flex-wrap gap-1.5">
                    {kitContents.slice(0, 8).map((item) => (
                      <span key={item} className="px-2.5 py-1 bg-vedic-ivory border border-vedic-gold/25 rounded-full text-[11px] font-semibold text-vedic-dark">
                        {item}
                      </span>
                    ))}
                    {kitContents.length > 8 && (
                      <button
                        type="button"
                        onClick={() => setOpenSection('specs')}
                        className="px-2.5 py-1 rounded-full text-[11px] font-bold text-vedic-maroon border border-vedic-maroon/30 hover:bg-vedic-maroon hover:text-white transition-colors"
                      >
                        +{kitContents.length - 8} more
                      </button>
                    )}
                  </div>
                </div>
              )}
              <div className="grid grid-cols-3 gap-2">
                {[
                  { Icon: BookOpen, label: 'Step-by-step vidhi guide' },
                  { Icon: Package, label: 'Sealed & secure packaging' },
                  { Icon: Users, label: 'Pandit support available' },
                ].map(({ Icon, label }) => (
                  <div key={label} className="flex flex-col items-center text-center gap-1.5 p-2.5 rounded-xl bg-vedic-ivory border border-vedic-gold/20">
                    <Icon className="w-5 h-5 text-vedic-maroon" strokeWidth={1.75} />
                    <span className="text-[10px] font-semibold leading-tight text-vedic-dark">{label}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : isRudraksha ? (
            <BenefitBadges benefits={product.benefits} />
          ) : (
            <div className="bg-vedic-ivory p-3 rounded-xl border border-vedic-gold/20 text-xs text-vedic-dark space-y-0.5">
              <strong>Treatment Disclosure:</strong> {product.treatment || 'No indications of heating observed. 100% Natural Earth Mined.'}
            </div>
          )}

          <PincodeChecker />

          {/* Add to Cart & Buy Now Buttons */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center gap-3">
              <AddToCartControl
                product={product}
                size="cta"
                appearance="solid"
                label="ADD TO CART"
                disabled={cannotBuy}
                disabledLabel={isSoldOut ? unavailableLabel : undefined}
                selectedSize={cartLineOption}
                selectedVariant={cartVariant}
                fixedQuantity={purchase ? quantity : undefined}
                className="flex-1"
                buttonClassName="py-3.5 rounded-full font-serif shadow-lg gap-2"
              />
              <button
                onClick={handleBuyNow}
                disabled={cannotBuy}
                className="flex-1 bg-gold-gradient text-vedic-dark py-3.5 rounded-full font-serif font-bold text-xs shadow-lg hover:brightness-105 transition-all flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                BUY NOW <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {(isRudraksha || isPujaKit || isYantra) && guidanceBox}
        </div>

      {/* Detail sections — accordion, under the info card in the scrolling column */}
      <ProductAccordion sections={accordionSections} openKey={openSection} onOpenChange={setOpenSection} />
        </div>
      </div>

      {/* Laptop-only sticky buy bar (see priceRef above) */}
      <div
        aria-hidden={!showStickyBar}
        className={`hidden lg:flex fixed bottom-5 left-1/2 -translate-x-1/2 z-40 items-center gap-4 pl-3 pr-3 py-2.5 rounded-full bg-white border border-vedic-gold/40 shadow-[0_8px_30px_rgba(61,12,16,0.22)] transition-all duration-300 ${
          showStickyBar ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6 pointer-events-none'
        }`}
      >
        {product.images?.[0] && (
          <img src={product.images[0]} alt="" className="w-11 h-11 rounded-full object-cover border border-vedic-gold/30" draggable={false} />
        )}
        <div className="min-w-0 max-w-[260px]">
          <p className="font-serif font-bold text-sm text-vedic-dark truncate">{product.title}</p>
          <p className="text-xs">
            <span className="font-extrabold text-vedic-dark">₹{product.price.toLocaleString('en-IN')}</span>
            {product.compareAtPrice > product.price && (
              <span className="ml-1.5 text-vedic-muted line-through">₹{product.compareAtPrice.toLocaleString('en-IN')}</span>
            )}
          </p>
        </div>
        <AddToCartControl
          product={product}
          size="cta"
          appearance="solid"
          label="ADD TO CART"
          disabled={cannotBuy}
          disabledLabel={isSoldOut ? unavailableLabel : undefined}
          selectedSize={cartLineOption}
          selectedVariant={cartVariant}
          fixedQuantity={purchase ? quantity : undefined}
          className="w-44"
          buttonClassName="py-2.5 rounded-full font-serif shadow-md gap-2"
        />
        <button
          onClick={handleBuyNow}
          disabled={cannotBuy}
          tabIndex={showStickyBar ? 0 : -1}
          className="w-40 bg-gold-gradient text-vedic-dark py-2.5 rounded-full font-serif font-bold text-xs shadow-md hover:brightness-105 transition-all flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          BUY NOW <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section className="space-y-6">
          <h3 className="font-serif font-extrabold text-2xl text-vedic-maroon border-b border-vedic-gold/20 pb-3">
            You May Also Like
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
            {relatedProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};

/**
 * /products/:slug — every product EXCEPT gemstones is shown by the standard page above.
 * Shopify gemstones always use the one gemstone buying page (/gemstones/:gem/listing/:handle), so a
 * link to a gemstone from anywhere (search bar, cards, cart, wishlist, shared links) lands there.
 */
export const ProductDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const gemstonePath = getGemstoneListingPath(MOCK_PRODUCTS.find((p) => p.slug === slug));
  if (gemstonePath) return <Navigate to={gemstonePath} replace />;
  return <StandardProductDetailPage />;
};