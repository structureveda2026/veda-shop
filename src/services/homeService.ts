import { isShopifyEnabled, storefront } from '../lib/shopify';
import { MOCK_PRODUCTS, registerRuntimeProducts } from '../data/products';
import { PURPOSE_LIST } from '../data/purposeData';
import { RASHI_LIST } from '../data/rashiData';
import type { CategorySlug, Product } from '../types/ecommerce';
import type { RashiTile } from './rashiService';

/**
 * Everything the home page shows, in one place.
 *
 * WHERE THE DATA COMES FROM
 *  - Shopify connected (VITE_SHOPIFY_STORE_DOMAIN + VITE_SHOPIFY_STOREFRONT_TOKEN set):
 *    ONE Storefront API request pulls the products (bestselling collection) and every content
 *    block (Shopify metaobjects, listed under METAOBJECT_TYPES below). Nothing on the home page is
 *    hard-coded to a product, category, rashi, purpose or video — add / edit / hide an entry in the
 *    Shopify admin and the page follows.
 *  - Shopify NOT connected: the same shapes are built from the local demo data, so the page still
 *    renders during development.
 *
 * Copy defaults (the wording from the design spec) always apply when the admin hasn't filled
 * a field in, so a half-configured store never shows an empty heading.
 */

// ---------------------------------------------------------------------------
// Public shapes — components only ever see these, never a Shopify response
// ---------------------------------------------------------------------------

/** 'hidden' = the admin switched the band / tile off in Shopify. There is no "Coming Soon" state any more. */
export type SectionStatus = 'live' | 'hidden';

export type SectionKey =
  | 'hero' | 'trust' | 'video-reviews' | 'delivery' | 'blog' | 'categories' | 'finder' | 'bestsellers' | 'rudraksha' | 'gemstones' | 'bracelets'
  | 'yantra' | 'puja-kits' | 'rashi' | 'purpose' | 'services' | 'kashi' | 'why' | 'video' | 'learn' | 'reviews'
  | 'social' | 'newsletter' | 'final';

/** Copy + settings for one band of the page. `status: 'hidden'` removes the band from the page. */
export interface SectionContent {
  eyebrow?: string;
  title: string;
  description?: string;
  image?: string;
  status: SectionStatus;
  ctaLabel?: string;
  ctaHref?: string;
  secondaryLabel?: string;
  secondaryHref?: string;
  highlights: string[];
  /** Place on the page set in Shopify (1 = first visible band). Empty = the default order. */
  position?: number;
  /** Hero only: small | medium | large | full | auto (whole picture, uncropped) | a height in px. */
  bannerSize?: string;
  /** Hero only: seconds each banner stays; 0 = no automatic sliding. */
  autoplaySeconds?: number;
}

/** One slide of the banner at the top. */
export interface HomeBanner {
  id: string;
  image?: string;
  mobileImage?: string;
  title: string;
  description?: string;
  ctaLabel?: string;
  ctaHref?: string;
  secondaryLabel?: string;
  secondaryHref?: string;
  /** false = the picture has its own lettering; the whole banner then links to ctaHref. */
  showText: boolean;
  /** Colour of the text: white over a dark picture, or dark over a light one. */
  textColor: 'light' | 'dark';
  align: 'left' | 'center' | 'right';
}

/** One circle of the bestsellers slider with its products. key '' = every category. */
export interface BestsellerGroup {
  key: string;
  title: string;
  logo?: string;
  products: Product[];
}

export interface VideoReview {
  id: string;
  name: string;
  city?: string;
  quote?: string;
  rating?: number;
  poster?: string;
  sources: { url: string; mimeType: string }[];
  embedUrl?: string;
  productHandle?: string;
  productTitle?: string;
}

export interface TrustItem { id: string; title: string; subtitle?: string; icon: string }
export interface HomeCategory {
  id: string;
  /** Matches Product.category — a product only shows on the home page once its category is 'live'. */
  key: string;
  title: string;
  description?: string;
  image?: string;
  /** Small round logo in the bestsellers slider; a line drawing is used without one. */
  logo?: string;
  href: string;
  status: SectionStatus;
}
export interface FinderOption { id: string; title: string; description?: string; ctaLabel: string; href: string; icon: string }
export interface PurposeTile { id: string; slug: string; name: string; tagline: string; icon: string }
export interface ValueItem { id: string; title: string; description: string; icon: string }
export interface LearnCard { id: string; eyebrow: string; title: string; description: string; href: string; icon: string }
export interface HomeVideo {
  id: string;
  title: string;
  poster?: string;
  /** Playable files, best first. Empty for an embed / poster-only card. */
  sources: { url: string; mimeType: string }[];
  embedUrl?: string;
  productHandle?: string;
  productTitle?: string;
}
export interface HomeReview {
  id: string;
  name: string;
  rating: number;
  comment: string;
  product: string;
  verified: boolean;
  image?: string;
}
export interface SocialTile { id: string; image: string; href?: string; alt: string }

export interface HomeContent {
  sections: Record<SectionKey, SectionContent>;
  trust: TrustItem[];
  categories: HomeCategory[];
  finder: FinderOption[];
  banners: HomeBanner[];
  /** Bestsellers: a mix of every category first, then one group per category that has products. */
  bestsellers: BestsellerGroup[];
  videoReviews: VideoReview[];
  rashi: RashiTile[];
  purposes: PurposeTile[];
  why: ValueItem[];
  videos: HomeVideo[];
  learn: LearnCard[];
  reviews: HomeReview[];
  social: SocialTile[];
}

// ---------------------------------------------------------------------------
// Shopify configuration
// ---------------------------------------------------------------------------

/** Shopify collection that feeds the bestsellers slider. Falls back to the store-wide BEST_SELLING list. */
const BESTSELLERS_COLLECTION_HANDLE = 'bestsellers';
const BESTSELLER_LIMIT = 12;

/**
 * One Shopify collection per category page (same handles the category pages use). Products fetched from
 * a collection are tagged with that category, so the slider always has a share of every category and the
 * band images can fall back to a real product photo. A handle that doesn't exist in the store is skipped.
 */
const CATEGORY_COLLECTIONS: { alias: 'cGemstones' | 'cYantra' | 'cPujaKits'; handle: string; category: CategorySlug }[] = [
  { alias: 'cGemstones', handle: 'gemstones', category: 'gemstones' },
  { alias: 'cYantra', handle: 'yantra', category: 'yantra' },
  { alias: 'cPujaKits', handle: 'puja-kits', category: 'puja-kits' },
];

/**
 * Metaobject definitions the admin creates once (Settings → Custom data → Metaobjects, with
 * "Storefront API access" switched on). Each entry is one row on the page; field keys are in
 * the map* functions below.
 */
const METAOBJECT_TYPES = {
  sections: 'home_section', // one entry per band — field `section` (or the handle) = the SectionKey
  banners: 'home_banner',
  videoReviews: 'home_video_review',
  categories: 'home_category',
  trust: 'home_trust',
  finder: 'home_finder',
  why: 'home_value',
  learn: 'home_learn',
  videos: 'home_video',
  reviews: 'home_review',
  social: 'home_social',
  purposes: 'purpose',
  rashi: 'rashi',
} as const;

const CACHE_MS = 5 * 60 * 1000;

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

/** A product that came from Shopify, not from the built-in demo list. */
const isRemote = (p: Product): boolean => p.id.startsWith('gid://shopify/');

/**
 * Turns the link an admin copies from the browser (YouTube video or Short, Instagram reel, Vimeo) into its player address.
 * Any other https address is used as it is; anything else is ignored.
 */
export function toEmbedUrl(link?: string): string | undefined {
  if (!link) return undefined;
  let url: URL;
  try {
    url = new URL(link.trim());
  } catch {
    return undefined;
  }
  if (url.protocol !== 'https:') return undefined;
  const host = url.hostname.replace(/^(www|m)\./, '');
  const path = url.pathname.split('/').filter(Boolean);
  if (host === 'youtu.be' && path[0]) return `https://www.youtube.com/embed/${path[0]}`;
  if (host === 'youtube.com') {
    const id = url.searchParams.get('v') ?? (['shorts', 'live'].includes(path[0]) ? path[1] : undefined);
    if (id) return `https://www.youtube.com/embed/${id}`;
  }
  if (host === 'instagram.com') {
    const at = path.findIndex((p) => ['reel', 'reels', 'p'].includes(p));
    if (at >= 0 && path[at + 1]) return `https://www.instagram.com/reel/${path[at + 1]}/embed`;
  }
  if (host === 'vimeo.com' && /^\d+$/.test(path[0] ?? '')) return `https://player.vimeo.com/video/${path[0]}`;
  return url.href;
}

const youtubePoster = (embedUrl?: string): string | undefined => {
  const id = embedUrl?.match(/youtube\.com\/embed\/([\w-]+)/)?.[1];
  return id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : undefined;
};

const slugify = (text: string): string =>
  text.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

const toNumber = (value: string | number | null | undefined, fallback = 0): number => {
  const n = typeof value === 'number' ? value : parseFloat(String(value ?? ''));
  return Number.isFinite(n) ? n : fallback;
};

/** Metaobject list fields arrive as a JSON array string; plain text may be comma / line separated. */
function parseList(value?: string): string[] | undefined {
  if (!value) return undefined;
  try {
    const parsed = JSON.parse(value);
    if (Array.isArray(parsed)) return parsed.map(String).map((s) => s.trim()).filter(Boolean);
  } catch {
    /* not JSON — treat as plain text */
  }
  const parts = value.split(/[\n,]/).map((s) => s.trim()).filter(Boolean);
  return parts.length ? parts : undefined;
}

/** Only an explicit "hidden" / "draft" hides something. Old "coming soon" values from Shopify now simply mean live. */
const normalizeStatus = (value?: string): SectionStatus | undefined => {
  if (!value) return undefined;
  return /hidden|hide|draft|off/i.test(value) ? 'hidden' : 'live';
};

// ---------------------------------------------------------------------------
// Metaobject reading
// ---------------------------------------------------------------------------

interface RawRef {
  image?: { url: string } | null;
  url?: string;
  sources?: { url: string; mimeType: string; height?: number }[];
  previewImage?: { url: string } | null;
  handle?: string;
  title?: string;
}
interface RawField { key: string; value: string | null; reference?: RawRef | null }
interface RawMetaobject { id: string; handle: string; fields: RawField[] }
interface RawMetaobjects { nodes: RawMetaobject[] }

interface Entry {
  id: string;
  handle: string;
  /** First non-empty text value among the given field keys. */
  str: (...keys: string[]) => string | undefined;
  /** Image from a file reference field (or a plain URL / path in a text field). */
  img: (...keys: string[]) => string | undefined;
  /** Product / Collection reference → its handle + title. */
  ref: (key: string) => { handle?: string; title?: string } | undefined;
  /** Shopify-hosted video file reference. */
  video: (key: string) => { sources: { url: string; mimeType: string }[]; poster?: string } | undefined;
}

function readEntry(node: RawMetaobject): Entry {
  const field = (key: string) => node.fields.find((f) => f.key === key);
  return {
    id: node.id,
    handle: node.handle,
    str: (...keys) => {
      for (const key of keys) {
        const value = field(key)?.value?.trim();
        if (value) return value;
      }
      return undefined;
    },
    img: (...keys) => {
      for (const key of keys) {
        const f = field(key);
        const fromRef = f?.reference?.image?.url || (f?.reference?.url && !f.reference.sources ? f.reference.url : undefined);
        if (fromRef) return fromRef;
        const text = f?.value?.trim();
        if (text && (text.startsWith('http') || text.startsWith('/'))) return text;
      }
      return undefined;
    },
    ref: (key) => {
      const ref = field(key)?.reference;
      return ref && (ref.handle || ref.title) ? { handle: ref.handle, title: ref.title } : undefined;
    },
    video: (key) => {
      const ref = field(key)?.reference;
      if (!ref?.sources?.length) return undefined;
      // mp4 first (tallest first), any other stream (HLS) last — the browser plays the first it supports.
      const files = ref.sources.filter((s) => s.mimeType === 'video/mp4').sort((a, b) => (b.height ?? 0) - (a.height ?? 0));
      const others = ref.sources.filter((s) => s.mimeType !== 'video/mp4');
      return {
        sources: [...files, ...others].map((s) => ({ url: s.url, mimeType: s.mimeType })),
        poster: ref.previewImage?.url,
      };
    },
  };
}

/** Entries in the order the admin arranged them (`sort_order` field, else Shopify's order). */
function readEntries(list?: RawMetaobjects | null): Entry[] {
  const nodes = list?.nodes ?? [];
  return nodes
    .map((node, index) => ({ entry: readEntry(node), index, order: toNumber(node.fields.find((f) => f.key === 'sort_order')?.value, NaN) }))
    .sort((a, b) => {
      const ao = Number.isNaN(a.order) ? a.index : a.order;
      const bo = Number.isNaN(b.order) ? b.index : b.order;
      return ao - bo;
    })
    .map((x) => x.entry);
}

// ---------------------------------------------------------------------------
// Local demo catalog (used only when Shopify isn't connected)
// ---------------------------------------------------------------------------

const demoProduct = (predicate: (p: Product) => boolean): Product | undefined => MOCK_PRODUCTS.find(predicate);
const demoImage = (predicate: (p: Product) => boolean): string | undefined => demoProduct(predicate)?.images[0];

const DEMO_IMAGES = {
  rudraksha: demoImage((p) => p.slug === '5-mukhi-rudraksha') ?? demoImage((p) => p.category === 'rudraksha'),
  bracelets: demoImage((p) => p.category === 'bracelets'),
  gemstones: demoImage((p) => p.category === 'gemstones'),
  yantra: demoImage((p) => p.category === 'yantra'),
  pujaKits: demoImage((p) => p.category === 'puja-kits'),
  pujaSamagri: demoImage((p) => p.category === 'puja-samagri') ?? demoImage((p) => p.category === 'puja-kits'),
  hero: '/images/home/hero-banner.jpg',
};

const interleave = <T,>(a: T[], b: T[]): T[] => {
  const out: T[] = [];
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    if (i < a.length) out.push(a[i]);
    if (i < b.length) out.push(b[i]);
  }
  return out;
};

const score = (p: Product) =>
  (p.stock > 0 ? 1_000_000 : 0) + (p.isBestseller ? 100_000 : 0) + (p.isNewArrival ? 10_000 : 0) + p.reviewCount * p.rating;

/**
 * Circles of the bestsellers slider. `ranked` = real bestsellers in order; each category is topped up from the catalog,
 * so a category without sales yet still has something to show.
 */
function groupBestsellers(categories: HomeCategory[], ranked: Product[], catalog: Product[]): BestsellerGroup[] {
  const groups = categories
    .filter((c) => c.status === 'live')
    .map((c) => ({
      key: c.key,
      title: c.title,
      logo: c.logo,
      products: dedupe([
        ...ranked.filter((p) => p.category === c.key),
        ...catalog.filter((p) => p.category === c.key).sort((x, y) => score(y) - score(x)),
      ]).slice(0, BESTSELLER_LIMIT),
    }))
    .filter((g) => g.products.length > 0);
  if (!groups.length) return [];
  return [{ key: '', title: 'All', products: balanceByCategory(groups.flatMap((g) => g.products), BESTSELLER_LIMIT) }, ...groups];
}

const DEMO_REVIEWS: HomeReview[] = [
  { id: 'demo-r1', name: 'Aarav Sharma', rating: 5, verified: true, product: '7 Mukhi Rudraksha', comment: 'Received a genuine Nepalese bead with an official lab certificate. Highly trustworthy service.' },
  { id: 'demo-r2', name: 'Priya Patel', rating: 5, verified: true, product: 'Red Carnelian Bracelet', comment: 'The bracelet is stunning in person. Fast delivery across India and pristine packaging.' },
  { id: 'demo-r3', name: 'Rohan Deshmukh', rating: 5, verified: true, product: 'Gauri Shankar Rudraksha', comment: 'Bought it for our home mandir. The product page explained everything clearly and the bead arrived exactly as described.' },
  { id: 'demo-r4', name: 'Meera Nair', rating: 4, verified: true, product: '5 Mukhi Rudraksha Mala', comment: 'Good quality beads for daily japa. Delivery took a couple of days longer than expected, but the product is lovely.' },
  { id: 'demo-r5', name: 'Kavita Joshi', rating: 5, verified: true, product: 'Natural Ceylon Ruby (Manik)', comment: 'Certificate came with the stone and the team guided me on which gemstone suits my rashi. Very happy.' },
  { id: 'demo-r6', name: 'Suresh Iyer', rating: 5, verified: true, product: 'Shree Yantra', comment: 'Beautifully engraved and well packed. It now sits in our puja room.' },
];

/** Development only: shows where real customer videos will go. Never appears on a store connected to Shopify. */
function demoVideoReviews(): VideoReview[] {
  return [1, 2, 3, 4, 5].map((n) => ({
    id: `sample-${n}`,
    name: `Sample customer ${n}`,
    quote: "Your customer's own words go here.",
    sources: [],
  }));
}

function demoVideos(): HomeVideo[] {
  const pick = (title: string, product: Product | undefined): HomeVideo | null =>
    product ? { id: `demo-${slugify(title)}`, title, poster: product.images[0], sources: [], productHandle: product.slug, productTitle: product.title } : null;
  const rudraksha = MOCK_PRODUCTS.filter((p) => p.category === 'rudraksha');
  const bracelets = MOCK_PRODUCTS.filter((p) => p.category === 'bracelets');
  return [
    pick('Rudraksha close-up', rudraksha[4]),
    pick('Bracelet styling', bracelets[0]),
    pick('How to wear Rudraksha', rudraksha[6]),
    pick('Product unboxing', bracelets[2]),
    pick('Gemstone certificate walkthrough', MOCK_PRODUCTS.find((p) => p.category === 'gemstones')),
    pick('Yantra placement guide', MOCK_PRODUCTS.find((p) => p.category === 'yantra')),
  ].filter((v): v is HomeVideo => v !== null);
}

function demoSocial(): SocialTile[] {
  const of = (category: string) => MOCK_PRODUCTS.filter((p) => p.category === category);
  const mixed = [of('rudraksha'), of('gemstones'), of('bracelets'), of('yantra'), of('puja-kits')]
    .map((list) => list.slice(0, 2))
    .reduce<Product[]>((acc, list) => interleave(acc, list), []);
  return mixed.slice(0, 6).map((p, i) => ({
    id: `demo-social-${i}`,
    image: p.images[0],
    alt: p.title,
  }));
}

// ---------------------------------------------------------------------------
// Defaults — the wording from the design spec
// ---------------------------------------------------------------------------

const section = (base: Partial<SectionContent> & { title: string }): SectionContent => ({
  status: 'live',
  highlights: [],
  ...base,
});

/**
 * The Rudraksha / Gemstones / Bracelets / Yantra / Puja Kits bands and "Learn" start hidden: the bestsellers slider and the
 * blog cover them. Set `status` to "live" on their home_section entry in Shopify to bring one back.
 */
const DEFAULT_SECTIONS: Record<SectionKey, SectionContent> = {
  hero: section({
    title: 'Ancient Wisdom. Thoughtfully Crafted for Today.',
    description: 'Discover Rudraksha, gemstones, spiritual bracelets, Yantra and Puja kits selected for your Vedic journey.',
    image: DEMO_IMAGES.hero,
    ctaLabel: 'Shop Collection',
    ctaHref: '/shop',
    secondaryLabel: "Find What's Right for You",
    secondaryHref: '#find-your-product',
  }),
  categories: section({ title: 'Explore Veda Store' }),
  finder: section({
    title: 'Find Your Products',
    description: 'Start from what you already know. Each path leads to the right shelf.',
  }),
  bestsellers: section({
    title: 'Bestsellers',
    description: 'The pieces our customers return to again and again.',
    ctaLabel: 'View All Products',
    ctaHref: '/shop',
  }),
  trust: section({ title: 'Why shop with us' }),
  'video-reviews': section({
    title: 'Customer Video Reviews',
    description: 'Hear it from the people who wear and worship with our products.',
  }),
  delivery: section({
    title: 'Check Delivery & Estimated Date',
    description: 'Enter your pincode to see when your order can reach you and whether Cash on Delivery is available.',
  }),
  blog: section({
    title: 'From Our Blog',
    description: 'Short, clear guides to Rudraksha, gemstones, yantras and puja.',
    ctaLabel: 'Read All Articles',
    ctaHref: '/blog',
  }),
  rudraksha: section({
    status: 'hidden',
    title: 'Discover Rudraksha',
    description:
      'Explore traditional Rudraksha beads from 1 to 14 Mukhi, along with malas, bracelets and special Rudraksha.',
    image: DEMO_IMAGES.rudraksha,
    ctaLabel: 'Explore Rudraksha',
    ctaHref: '/rudraksha',
    secondaryLabel: 'Find My Rudraksha',
    secondaryHref: '#find-your-product',
    highlights: ['1–14 Mukhi', 'Malas', 'Bracelets', 'Special Rudraksha'],
  }),
  gemstones: section({
    status: 'hidden',
    title: 'Discover Your Gemstone',
    description:
      'Explore Vedic gemstones and natural stones with detailed product information and expert guidance.',
    image: DEMO_IMAGES.gemstones,
    highlights: ['Navratna', 'Zodiac Stones', 'Certified', 'Custom Jewellery'],
    ctaLabel: 'Explore Gemstones',
    ctaHref: '/gemstones',
    secondaryLabel: 'Gemstone Recommendation',
    secondaryHref: '#find-your-product',
  }),
  bracelets: section({
    status: 'hidden',
    title: 'Wear Your Spirituality',
    description:
      'Discover Rudraksha, gemstone and crystal bracelets designed for everyday spiritual living.',
    image: DEMO_IMAGES.bracelets,
    ctaLabel: 'Shop Bracelets',
    ctaHref: '/collections/bracelets',
    highlights: ['Rudraksha', 'Gemstone', 'Crystal'],
  }),
  yantra: section({
    status: 'hidden',
    title: 'Sacred Yantras for Your Space',
    description:
      'Traditional copper, gold-plated and silver Yantras — Shree, Kuber, Mahamrityunjay and more — with placement guidance.',
    image: DEMO_IMAGES.yantra,
    ctaLabel: 'Shop Yantra',
    ctaHref: '/yantra',
    highlights: ['Shree', 'Kuber', 'Mahamrityunjay', 'Navgraha', 'Vastu'],
  }),
  'puja-kits': section({
    status: 'hidden',
    title: 'Complete Puja Kits, Ready to Use',
    description:
      'Everything for the ritual in one box — Rudrabhishek, Lakshmi, Ganesh, Satyanarayan, Griha Pravesh and daily puja kits.',
    image: DEMO_IMAGES.pujaKits,
    ctaLabel: 'Shop Puja Kits',
    ctaHref: '/puja-kits',
    secondaryLabel: 'Puja Guide',
    secondaryHref: '/guides/puja',
    highlights: ['Rudrabhishek', 'Lakshmi', 'Ganesh', 'Daily Puja'],
  }),
  rashi: section({
    title: 'Find Products by Rashi',
    ctaLabel: 'View All Rashi',
    ctaHref: '/rashi',
  }),
  purpose: section({
    title: 'Choose by Intention',
    ctaLabel: 'Explore All',
    ctaHref: '/shop',
  }),
  services: section({
    status: 'hidden',
    title: 'More Than a Store',
    description: 'Traditional Vedic services performed from Kashi — talk to us and we will arrange them for you.',
    image: DEMO_IMAGES.pujaKits,
    ctaLabel: 'Explore Puja Kits',
    ctaHref: '/puja-kits',
    secondaryLabel: 'Book a Puja Enquiry',
    secondaryHref: '/contact?subject=Puja%20%26%20Yagya%20Enquiry',
    highlights: ['Online Puja', 'Yagya', 'Homa / Havan', 'Japa', 'Path'],
  }),
  kashi: section({
    status: 'hidden',
    title: 'From Kashi, With Devotion',
    description:
      'Connect with traditional Vedic practices through our services and spiritual offerings from Kashi.',
    image: DEMO_IMAGES.pujaSamagri,
    ctaLabel: 'Shop Puja Samagri',
    ctaHref: '/collections/puja-samagri',
    secondaryLabel: 'Read the Puja Guide',
    secondaryHref: '/guides/puja',
    highlights: ['Kashi Gangajal', 'Incense', 'Ghee Wicks'],
  }),
  why: section({ title: 'Why Veda Store?' }),
  video: section({
    title: 'See It. Understand It. Choose Better.',
    ctaLabel: 'Watch More',
    ctaHref: '/videos',
  }),
  learn: section({
    status: 'hidden',
    title: 'Learn Before You Choose',
    ctaLabel: 'Explore Knowledge',
    ctaHref: '/blog',
  }),
  reviews: section({ title: 'Trusted by Our Customers' }),
  social: section({ title: 'Follow Veda Store', ctaLabel: 'Follow Us' }),
  newsletter: section({
    title: 'Stay Connected With Veda',
    description: 'Receive new arrivals, spiritual knowledge and special offers.',
  }),
  final: section({
    title: 'Begin Your Vedic Journey',
    description:
      'Explore products, discover traditional knowledge and connect with Vedic services from Veda Store.',
    ctaLabel: 'Shop Veda Store',
    ctaHref: '/shop',
    secondaryLabel: 'Talk to an Astrologer',
    secondaryHref: '/contact?subject=Vedic%20Astrology%20Consultation',
  }),
};

/** Used until the first home_banner entry exists in Shopify. The first one is the `hero` section entry. */
function defaultBanners(hero: SectionContent, kashi: SectionContent): HomeBanner[] {
  return [
    {
      id: 'hero',
      image: hero.image,
      title: hero.title,
      description: hero.description,
      ctaLabel: hero.ctaLabel,
      ctaHref: hero.ctaHref,
      secondaryLabel: hero.secondaryLabel,
      secondaryHref: hero.secondaryHref,
      showText: true,
      textColor: 'light',
      align: 'left',
    },
    {
      id: 'kashi',
      image: '/images/shop/Shop-Banner.jpg',
      title: kashi.title,
      description: kashi.description,
      ctaLabel: 'Read Our Story',
      ctaHref: '/about',
      secondaryLabel: kashi.ctaLabel,
      secondaryHref: kashi.ctaHref,
      showText: true,
      textColor: 'dark',
      align: 'left',
    },
  ];
}

const DEFAULT_TRUST: TrustItem[] = [
  { id: 'authenticity', title: 'Authenticity', subtitle: 'Clear product information', icon: 'shield-check' },
  { id: 'quality', title: 'Quality Selection', subtitle: 'Chosen with care', icon: 'gem' },
  { id: 'certified', title: 'Certified & Lab Tested', subtitle: 'Verified authenticity', icon: 'award' },
  { id: 'packaging', title: 'Secure Packaging', subtitle: 'Safe delivery', icon: 'package' },
  { id: 'shipping', title: 'Free & Fast Shipping', subtitle: 'Pan-India, free above ₹999', icon: 'truck' },
  { id: 'payments', title: 'Secure Payments', subtitle: '100% safe checkout', icon: 'lock' },
  { id: 'guidance', title: 'Expert Guidance', subtitle: 'Vedic astrology support', icon: 'compass' },
  { id: 'support', title: '24/7 Customer Support', subtitle: "We're here to help", icon: 'headphones' },
  { id: 'loved', title: 'Loved by Customers', subtitle: 'Trusted by thousands', icon: 'star' },
];

/**
 * Optional thumbnail images for category tiles whose Shopify entry has no image. Drop the file into
 * `public/images/home/categories/` and paste its path here. A tile with no image falls back to a
 * real product photo from that category (see withProductImages), then to a plain icon.
 */
const CATEGORY_IMAGES: Partial<Record<string, string>> = {
  gemstones: '/images/home/categories/Gemstone.png',
  yantra: '/images/home/categories/Yantra.png',
};

const DEFAULT_CATEGORIES: HomeCategory[] = [
  { id: 'rudraksha', key: 'rudraksha', title: 'Rudraksha', description: 'Authentic Rudraksha & sacred beads', image: DEMO_IMAGES.rudraksha, href: '/rudraksha', status: 'live' },
  { id: 'gemstones', key: 'gemstones', title: 'Gemstones', description: 'Vedic & natural gemstone collection', image: CATEGORY_IMAGES.gemstones ?? DEMO_IMAGES.gemstones, href: '/gemstones', status: 'live' },
  { id: 'bracelets', key: 'bracelets', title: 'Bracelets', description: 'Rudraksha, gemstone & crystal bracelets', image: DEMO_IMAGES.bracelets, href: '/collections/bracelets', status: 'live' },
  { id: 'yantra', key: 'yantra', title: 'Yantra', description: 'Traditional sacred Yantras', image: CATEGORY_IMAGES.yantra ?? DEMO_IMAGES.yantra, href: '/yantra', status: 'live' },
  { id: 'puja-kits', key: 'puja-kits', title: 'Puja Kits', description: 'Complete kits for your rituals', image: DEMO_IMAGES.pujaKits, href: '/puja-kits', status: 'live' },
  { id: 'spiritual-essentials', key: 'spiritual-essentials', title: 'Spiritual Essentials', description: 'Idols, diyas, shankh & mandir needs', href: '/collections/spiritual-essentials', status: 'live' },
];

const DEFAULT_FINDER: FinderOption[] = [
  { id: 'know', title: 'I Know What I Need', description: 'Find the perfect products for your spiritual journey.', ctaLabel: 'Shop Products', href: '/shop', icon: 'shopping-bag' },
  { id: 'rashi', title: 'I Know My Rashi', description: 'Explore products based on your zodiac sign.', ctaLabel: 'Explore by Rashi', href: '/rashi', icon: 'sparkles' },
  { id: 'purpose', title: 'I Have a Purpose', description: 'Find collections for your spiritual goals.', ctaLabel: 'Find by Purpose', href: '#shop-by-purpose', icon: 'target' },
  { id: 'guidance', title: 'I Need Guidance', description: 'Talk to an astrologer for personalized advice.', ctaLabel: 'Talk to an Astrologer', href: '/contact?subject=Vedic%20Astrology%20Consultation', icon: 'headphones' },
];

const DEFAULT_WHY: ValueItem[] = [
  { id: 'authenticity', title: 'Authenticity', description: 'Clear product information.', icon: 'shield-check' },
  { id: 'selection', title: 'Thoughtful Selection', description: 'Products selected with quality and purpose in mind.', icon: 'gem' },
  { id: 'guidance', title: 'Expert Guidance', description: 'Vedic astrology guidance when you need it.', icon: 'compass' },
  { id: 'delivery', title: 'Secure Delivery', description: 'Carefully packed for safe delivery.', icon: 'package' },
  { id: 'transparency', title: 'Transparent Information', description: 'Product specifications, origin and certification where applicable.', icon: 'file-text' },
  { id: 'support', title: 'Support', description: 'Help before and after purchase.', icon: 'life-buoy' },
];

const DEFAULT_LEARN: LearnCard[] = [
  { id: 'rudraksha-guide', eyebrow: 'Guide', title: 'Rudraksha Guide', description: '1–14 Mukhi meanings, identification and traditional significance in one place.', href: '/guides/rudraksha', icon: 'book-open' },
  { id: 'authentic', eyebrow: 'Authenticity', title: 'How to Identify an Original Rudraksha', description: 'What to check before you buy, and how we verify each bead.', href: '/authenticity', icon: 'shield-check' },
  { id: 'jewellery', eyebrow: 'Guide', title: 'Spiritual Jewellery Guide', description: 'Choosing and caring for Rudraksha, gemstone and crystal bracelets.', href: '/blog', icon: 'gem' },
];

/** The 8 intentions from the spec, mapped to the purpose pages that already exist. */
const PURPOSE_LABELS: [slug: string, label: string][] = [
  ['protection', 'Protection'],
  ['peace', 'Peace'],
  ['meditation', 'Meditation'],
  ['career', 'Career'],
  ['wealth', 'Prosperity'],
  ['confidence-discipline', 'Confidence'],
  ['spiritual-growth', 'Spiritual Growth'],
  ['devotional-practice', 'Devotional Practice'],
];

function defaultPurposes(): PurposeTile[] {
  return PURPOSE_LABELS.flatMap(([slug, label]) => {
    const purpose = PURPOSE_LIST.find((p) => p.slug === slug);
    return purpose ? [{ id: purpose.id, slug, name: label, tagline: purpose.tagline, icon: purpose.icon }] : [];
  });
}

function defaultRashi(): RashiTile[] {
  return RASHI_LIST.map((r) => ({
    id: r.id,
    slug: r.slug,
    nameEn: r.nameEn,
    nameHi: r.nameHi,
    symbol: r.symbol,
    element: r.element,
    rulingPlanet: r.rulingPlanet,
    recommendedRudraksha: r.recommendedRudraksha,
  }));
}

function buildDefaults(withDemoCatalog: boolean): HomeContent {
  const categories = DEFAULT_CATEGORIES;
  // Shopify connected but its home content unreachable: the catalog itself may still have loaded.
  const catalog = withDemoCatalog ? MOCK_PRODUCTS : MOCK_PRODUCTS.filter(isRemote);
  return {
    banners: defaultBanners(DEFAULT_SECTIONS.hero, DEFAULT_SECTIONS.kashi),
    bestsellers: groupBestsellers(categories, [], catalog),
    videoReviews: withDemoCatalog ? demoVideoReviews() : [],
    sections: DEFAULT_SECTIONS,
    trust: DEFAULT_TRUST,
    categories,
    finder: DEFAULT_FINDER,
    rashi: defaultRashi(),
    purposes: defaultPurposes(),
    why: DEFAULT_WHY,
    videos: withDemoCatalog ? demoVideos() : [],
    learn: DEFAULT_LEARN,
    reviews: withDemoCatalog ? DEMO_REVIEWS : [],
    social: withDemoCatalog ? demoSocial() : [],
  };
}

// ---------------------------------------------------------------------------
// Shopify → home shapes
// ---------------------------------------------------------------------------

interface RawProduct {
  id: string;
  handle: string;
  title: string;
  description: string;
  productType: string;
  tags: string[];
  availableForSale: boolean;
  featuredImage?: { url: string } | null;
  images: { nodes: { url: string }[] };
  priceRange: { minVariantPrice: { amount: string } };
  compareAtPriceRange: { minVariantPrice: { amount: string } };
  rating?: { value: string } | null;
  ratingCount?: { value: string } | null;
}

/** Product.category the rest of the app understands, from Shopify's product type / tags. */
function categoryOf(productType: string, tags: string[]): CategorySlug {
  const type = slugify(productType);
  const hay = [type, ...tags.map(slugify)];
  if (hay.some((t) => t.startsWith('rudraksha'))) return 'rudraksha';
  if (hay.some((t) => t.startsWith('bracelet'))) return 'bracelets';
  if (hay.some((t) => t.startsWith('yantra'))) return 'yantra';
  if (hay.some((t) => t.startsWith('puja-kit') || t === 'puja-kits')) return 'puja-kits';
  if (hay.some((t) => t.startsWith('gemstone') || t === 'gemstones')) return 'gemstones';
  return (type || 'spiritual-essentials') as CategorySlug;
}

/** Shopify's standard `reviews.rating` metafield is JSON ({"value":"4.5",…}); a plain number works too. */
function readRating(raw?: { value: string } | null): number {
  if (!raw?.value) return 0;
  try {
    const parsed = JSON.parse(raw.value);
    if (parsed && typeof parsed === 'object' && 'value' in parsed) return toNumber(parsed.value);
  } catch {
    /* plain number */
  }
  return toNumber(raw.value);
}

function mapProduct(raw: RawProduct, forcedCategory?: CategorySlug): Product {
  const tags = (raw.tags ?? []).map((t) => t.toLowerCase());
  const price = toNumber(raw.priceRange.minVariantPrice.amount);
  const compare = toNumber(raw.compareAtPriceRange.minVariantPrice.amount);
  const compareAtPrice = compare > price ? compare : price;
  const images = raw.images.nodes.map((n) => n.url);
  if (!images.length && raw.featuredImage?.url) images.push(raw.featuredImage.url);
  const description = raw.description ?? '';

  return {
    id: raw.id,
    title: raw.title,
    slug: raw.handle, // the Shopify handle — cards link to /products/:handle
    category: forcedCategory ?? categoryOf(raw.productType, tags),
    description,
    shortDescription: description.slice(0, 140),
    images,
    price,
    compareAtPrice,
    discount: compare > price ? Math.round((1 - price / compare) * 100) : 0,
    rating: readRating(raw.rating),
    reviewCount: Math.round(toNumber(raw.ratingCount?.value)),
    sku: '',
    stock: raw.availableForSale ? 99 : 0,
    tags,
    benefits: [],
    isBestseller: tags.includes('bestseller'),
    isNewArrival: tags.includes('new'),
    labCertified: tags.includes('certified') || tags.includes('lab-certified'),
    qualityTier: tags.includes('premium') ? 'Premium' : undefined,
    energizationNote: tags.includes('energized') ? 'Energized' : undefined,
  };
}

function mapSections(entries: Entry[]): Record<SectionKey, SectionContent> {
  const merged = { ...DEFAULT_SECTIONS };
  for (const e of entries) {
    const key = slugify(e.str('section') ?? e.handle) as SectionKey;
    const base = DEFAULT_SECTIONS[key];
    if (!base) continue; // an entry for a band this page doesn't have
    merged[key] = {
      eyebrow: e.str('eyebrow') ?? base.eyebrow,
      title: e.str('title') ?? base.title,
      description: e.str('description') ?? base.description,
      image: e.img('image') ?? base.image,
      status: normalizeStatus(e.str('status')) ?? base.status,
      ctaLabel: e.str('cta_label') ?? base.ctaLabel,
      ctaHref: e.str('cta_link') ?? base.ctaHref,
      secondaryLabel: e.str('secondary_label') ?? base.secondaryLabel,
      secondaryHref: e.str('secondary_link') ?? base.secondaryHref,
      highlights: parseList(e.str('highlights')) ?? base.highlights,
      position: toNumber(e.str('position'), 0) || undefined,
      bannerSize: e.str('banner_size') ?? base.bannerSize,
      autoplaySeconds: e.str('autoplay_seconds') ? toNumber(e.str('autoplay_seconds'), 6) : base.autoplaySeconds,
    };
  }
  return merged;
}

function mapBanners(entries: Entry[]): HomeBanner[] {
  return entries.flatMap((e): HomeBanner[] => {
    if (normalizeStatus(e.str('status')) === 'hidden') return [];
    const image = e.img('image');
    const mobileImage = e.img('mobile_image');
    const title = e.str('title') ?? '';
    if (!image && !mobileImage && !title) return [];
    const align = e.str('text_align')?.toLowerCase();
    return [{
      id: e.id,
      image: image ?? mobileImage,
      mobileImage,
      title,
      description: e.str('description'),
      ctaLabel: e.str('cta_label'),
      ctaHref: e.str('cta_link'),
      secondaryLabel: e.str('secondary_label'),
      secondaryHref: e.str('secondary_link'),
      showText: Boolean(title) && !/^(false|no|0)$/i.test(e.str('show_text') ?? ''),
      textColor: /dark|black/i.test(e.str('text_color') ?? '') ? 'dark' : 'light',
      align: align === 'center' || align === 'right' ? align : 'left',
    }];
  });
}

function mapVideoReviews(entries: Entry[]): VideoReview[] {
  return entries.flatMap((e): VideoReview[] => {
    if (normalizeStatus(e.str('status')) === 'hidden') return [];
    const file = e.video('video');
    const embedUrl = file ? undefined : toEmbedUrl(e.str('video_link', 'embed_url'));
    const name = e.str('name', 'customer_name');
    if (!name || (!file && !embedUrl)) return [];
    const rating = Math.round(toNumber(e.str('rating'), 0));
    const product = e.ref('product');
    return [{
      id: e.id,
      name,
      city: e.str('city'),
      quote: e.str('quote', 'review'),
      rating: rating >= 1 && rating <= 5 ? rating : undefined,
      poster: e.img('poster') ?? file?.poster ?? youtubePoster(embedUrl),
      sources: file?.sources ?? [],
      embedUrl,
      productHandle: product?.handle,
      productTitle: product?.title,
    }];
  });
}

function mapCategories(entries: Entry[]): HomeCategory[] {
  const fromShopify = entries.map((e) => {
    const title = e.str('title', 'name') ?? e.handle;
    const collection = e.ref('collection');
    const key = slugify(e.str('key') ?? collection?.handle ?? title);
    const fallback = DEFAULT_CATEGORIES.find((c) => c.key === key);
    return {
      id: e.handle,
      key,
      title,
      description: e.str('description'),
      image: e.img('image') ?? CATEGORY_IMAGES[key],
      logo: e.img('logo'),
      href: e.str('link') ?? (collection?.handle ? `/collections/${collection.handle}` : fallback?.href ?? '/shop'),
      status: normalizeStatus(e.str('status')) ?? 'live',
    };
  });
  // Every default category keeps its tile until its own entry exists in Shopify (mark that entry "hidden" to remove the tile).
  const missing = DEFAULT_CATEGORIES.filter((d) => !fromShopify.some((c) => c.key === d.key || c.id === d.id));
  return [...fromShopify, ...missing.map((c) => ({ ...c, image: CATEGORY_IMAGES[c.key] }))];
}

function mapList<T>(entries: Entry[], fallback: T[], map: (e: Entry) => T | null): T[] {
  if (!entries.length) return fallback;
  const mapped = entries.map(map).filter((x): x is T => x !== null);
  return mapped.length ? mapped : fallback;
}

function mapRashi(entries: Entry[]): RashiTile[] {
  return mapList(entries, defaultRashi(), (e) => {
    const nameEn = e.str('rashi_name_en', 'name_en');
    if (!nameEn) return null;
    return {
      id: e.handle,
      slug: e.handle,
      nameEn,
      nameHi: e.str('rashi_name_hi', 'name_hi') ?? nameEn,
      symbol: e.str('symbol') ?? '',
      element: e.str('element') ?? '',
      rulingPlanet: e.str('ruling_planet') ?? '',
      recommendedRudraksha: e.str('recommended_rudraksha') ?? '',
    };
  });
}

function mapPurposes(entries: Entry[]): PurposeTile[] {
  return mapList(entries, defaultPurposes(), (e) => {
    const name = e.str('name', 'title');
    if (!name) return null;
    return {
      id: e.handle,
      slug: e.handle,
      name,
      tagline: e.str('tagline', 'description') ?? '',
      icon: e.str('icon') ?? 'sparkles',
    };
  });
}

const dedupe = (list: Product[]): Product[] => {
  const seen = new Set<string>();
  return list.filter((p) => (seen.has(p.slug) ? false : (seen.add(p.slug), true)));
};

/** Round-robin across categories (in the order they first appear) so no single category fills the band. */
function balanceByCategory(list: Product[], limit: number): Product[] {
  const groups = new Map<string, Product[]>();
  list.forEach((p) => groups.set(p.category, [...(groups.get(p.category) ?? []), p]));
  const queues = Array.from(groups.values());
  const out: Product[] = [];
  for (let i = 0; out.length < limit && queues.some((q) => i < q.length); i++) {
    for (const q of queues) {
      if (i < q.length && out.length < limit) out.push(q[i]);
    }
  }
  return out;
}

/** A band with no image set in Shopify borrows a real product photo from its own category. */
function withProductImages(sections: Record<SectionKey, SectionContent>, products: Product[]): Record<SectionKey, SectionContent> {
  const source: Partial<Record<SectionKey, string>> = {
    rudraksha: 'rudraksha',
    gemstones: 'gemstones',
    bracelets: 'bracelets',
    yantra: 'yantra',
    'puja-kits': 'puja-kits',
    services: 'puja-kits',
    kashi: 'puja-samagri',
  };
  const next = { ...sections };
  (Object.keys(source) as SectionKey[]).forEach((key) => {
    if (next[key].image) return;
    const image = products.find((p) => p.category === source[key])?.images[0];
    if (image) next[key] = { ...next[key], image };
  });
  return next;
}

function buildFromShopify(data: ShopifyHomeResponse): HomeContent {
  const categories = mapCategories(readEntries(data.categories)).map((c) => ({ ...c })).filter((c) => c.status === 'live');
  const liveKeys = new Set(categories.filter((c) => c.status === 'live').map((c) => c.key));
  const onlyLive = (list: Product[]) => list.filter((p) => liveKeys.has(p.category));

  // Bestsellers first (collection, else store-wide), then each category's own collection, de-duplicated.
  const fromCollection = onlyLive((data.collection?.products.nodes ?? []).map((n) => mapProduct(n)));
  const fromStore = onlyLive((data.topProducts?.nodes ?? []).map((n) => mapProduct(n)));
  const byCategory = CATEGORY_COLLECTIONS.map(({ alias, category }) =>
    onlyLive((data[alias]?.products.nodes ?? []).map((n) => mapProduct(n, category)))
  );
  const pool = dedupe([...(fromCollection.length ? fromCollection : fromStore), ...byCategory.flat()]);
  // The shared catalog's copy of a product knows its variant, reviews and stock, so it wins over the short one from here.
  const catalog = MOCK_PRODUCTS.filter(isRemote);
  const full = (list: Product[]) => list.map((p) => catalog.find((c) => c.slug === p.slug) ?? p);
  const bestsellers = groupBestsellers(categories, full(fromCollection.length ? fromCollection : fromStore), [...catalog, ...pool]);
  const sections = withProductImages(mapSections(readEntries(data.sections)), [...pool, ...fromStore]);
  categories.forEach((c) => {
    if (!c.image) c.image = [...pool, ...catalog].find((p) => p.category === c.key && p.images[0])?.images[0];
  });
  const banners = mapBanners(readEntries(data.banners));

  return {
    sections,
    banners: banners.length ? banners : defaultBanners(sections.hero, sections.kashi),
    bestsellers,
    videoReviews: mapVideoReviews(readEntries(data.videoReviews)),
    trust: mapList(readEntries(data.trust), DEFAULT_TRUST, (e) => {
      const title = e.str('title');
      return title ? { id: e.handle, title, subtitle: e.str('subtitle', 'description'), icon: e.str('icon') ?? 'shield-check' } : null;
    }),
    categories,
    finder: mapList(readEntries(data.finder), DEFAULT_FINDER, (e) => {
      const title = e.str('title');
      const href = e.str('link');
      return title && href ? { id: e.handle, title, description: e.str('description') ?? DEFAULT_FINDER.find((d) => d.title.toLowerCase() === title.toLowerCase())?.description, href, ctaLabel: e.str('cta_label') ?? 'Explore', icon: e.str('icon') ?? 'sparkles' } : null;
    }),
    rashi: mapRashi(readEntries(data.rashi)),
    purposes: mapPurposes(readEntries(data.purposes)),
    why: mapList(readEntries(data.why), DEFAULT_WHY, (e) => {
      const title = e.str('title');
      return title ? { id: e.handle, title, description: e.str('description') ?? '', icon: e.str('icon') ?? 'sparkles' } : null;
    }),
    // Merchandising content has no local default in production: nothing entered = section hidden.
    videos: readEntries(data.videos).flatMap((e): HomeVideo[] => {
      const title = e.str('title');
      const file = e.video('video');
      const embedUrl = toEmbedUrl(e.str('embed_url'));
      const poster = e.img('poster') ?? file?.poster ?? youtubePoster(embedUrl);
      if (!title || (!file && !embedUrl && !poster)) return [];
      const product = e.ref('product');
      return [{ id: e.handle, title, poster, sources: file?.sources ?? [], embedUrl, productHandle: product?.handle, productTitle: product?.title }];
    }),
    learn: mapList(readEntries(data.learn), DEFAULT_LEARN, (e) => {
      const title = e.str('title');
      const href = e.str('link');
      return title && href ? { id: e.handle, title, href, eyebrow: e.str('eyebrow') ?? 'Guide', description: e.str('description') ?? '', icon: e.str('icon') ?? 'book-open' } : null;
    }),
    reviews: readEntries(data.reviews).flatMap((e): HomeReview[] => {
      const name = e.str('name', 'customer_name');
      const comment = e.str('comment', 'review');
      if (!name || !comment) return [];
      return [{
        id: e.handle,
        name,
        comment,
        rating: Math.min(5, Math.max(1, Math.round(toNumber(e.str('rating'), 5)))),
        product: e.str('product_name') ?? e.ref('product')?.title ?? '',
        verified: (e.str('verified') ?? 'true').toLowerCase() !== 'false',
        image: e.img('image'),
      }];
    }),
    social: readEntries(data.social).flatMap((e): SocialTile[] => {
      const image = e.img('image');
      return image ? [{ id: e.handle, image, href: e.str('link'), alt: e.str('title') ?? 'Veda Store on Instagram' }] : [];
    }),
  };
}

// ---------------------------------------------------------------------------
// The single Storefront API request
// ---------------------------------------------------------------------------

interface ShopifyHomeResponse {
  sections?: RawMetaobjects;
  banners?: RawMetaobjects;
  videoReviews?: RawMetaobjects;
  categories?: RawMetaobjects;
  trust?: RawMetaobjects;
  finder?: RawMetaobjects;
  why?: RawMetaobjects;
  learn?: RawMetaobjects;
  videos?: RawMetaobjects;
  reviews?: RawMetaobjects;
  social?: RawMetaobjects;
  purposes?: RawMetaobjects;
  rashi?: RawMetaobjects;
  collection?: { products: { nodes: RawProduct[] } } | null;
  cGemstones?: { products: { nodes: RawProduct[] } } | null;
  cYantra?: { products: { nodes: RawProduct[] } } | null;
  cPujaKits?: { products: { nodes: RawProduct[] } } | null;
  topProducts?: { nodes: RawProduct[] };
}

const HOME_QUERY = `
  fragment HomeMeta on Metaobject {
    id
    handle
    fields {
      key
      value
      reference {
        ... on MediaImage { image { url } }
        ... on GenericFile { url }
        ... on Video { sources { url mimeType height } previewImage { url } }
        ... on Collection { handle title }
        ... on Product { handle title }
      }
    }
  }

  fragment HomeProduct on Product {
    id
    handle
    title
    description
    productType
    tags
    availableForSale
    featuredImage { url }
    images(first: 3) { nodes { url } }
    priceRange { minVariantPrice { amount } }
    compareAtPriceRange { minVariantPrice { amount } }
    rating: metafield(namespace: "reviews", key: "rating") { value }
    ratingCount: metafield(namespace: "reviews", key: "rating_count") { value }
  }

  query HomeContent {
    sections: metaobjects(type: "${METAOBJECT_TYPES.sections}", first: 40) { nodes { ...HomeMeta } }
    banners: metaobjects(type: "${METAOBJECT_TYPES.banners}", first: 10) { nodes { ...HomeMeta } }
    videoReviews: metaobjects(type: "${METAOBJECT_TYPES.videoReviews}", first: 15) { nodes { ...HomeMeta } }
    categories: metaobjects(type: "${METAOBJECT_TYPES.categories}", first: 12) { nodes { ...HomeMeta } }
    trust: metaobjects(type: "${METAOBJECT_TYPES.trust}", first: 6) { nodes { ...HomeMeta } }
    finder: metaobjects(type: "${METAOBJECT_TYPES.finder}", first: 6) { nodes { ...HomeMeta } }
    why: metaobjects(type: "${METAOBJECT_TYPES.why}", first: 8) { nodes { ...HomeMeta } }
    learn: metaobjects(type: "${METAOBJECT_TYPES.learn}", first: 6) { nodes { ...HomeMeta } }
    videos: metaobjects(type: "${METAOBJECT_TYPES.videos}", first: 8) { nodes { ...HomeMeta } }
    reviews: metaobjects(type: "${METAOBJECT_TYPES.reviews}", first: 10) { nodes { ...HomeMeta } }
    social: metaobjects(type: "${METAOBJECT_TYPES.social}", first: 6) { nodes { ...HomeMeta } }
    purposes: metaobjects(type: "${METAOBJECT_TYPES.purposes}", first: 12) { nodes { ...HomeMeta } }
    rashi: metaobjects(type: "${METAOBJECT_TYPES.rashi}", first: 12) { nodes { ...HomeMeta } }
    collection(handle: "${BESTSELLERS_COLLECTION_HANDLE}") {
      products(first: 24, sortKey: BEST_SELLING) { nodes { ...HomeProduct } }
    }
    ${CATEGORY_COLLECTIONS.map(
      ({ alias, handle }) => `${alias}: collection(handle: "${handle}") { products(first: 8, sortKey: BEST_SELLING) { nodes { ...HomeProduct } } }`
    ).join('\n    ')}
    topProducts: products(first: 24, sortKey: BEST_SELLING) { nodes { ...HomeProduct } }
  }
`;

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

let cache: { at: number; data: HomeContent } | null = null;

/**
 * What the page can render immediately, before any network call: the spec copy plus — only when
 * Shopify isn't connected — the local demo catalog. Once Shopify is connected the product-driven
 * bands start empty (skeletons) and fill in when getHomeContent() resolves.
 */
export function getInitialHomeContent(): HomeContent {
  if (cache && Date.now() - cache.at < CACHE_MS) return cache.data;
  const initial = buildDefaults(!isShopifyEnabled());
  // Don't flash the built-in banner before the store's own ones arrive.
  return isShopifyEnabled() ? { ...initial, banners: [] } : initial;
}

export async function getHomeContent(): Promise<HomeContent> {
  if (cache && Date.now() - cache.at < CACHE_MS) return cache.data;

  if (!isShopifyEnabled()) {
    const data = buildDefaults(true);
    cache = { at: Date.now(), data };
    return data;
  }

  try {
    const response = await storefront<ShopifyHomeResponse>(HOME_QUERY);
    const data = buildFromShopify(response);
    // A bestseller card links to /products/:handle — make sure the product page can find every one of them,
    // even a bestseller that isn't in its category collection (never overwrites a richer copy already loaded).
    registerRuntimeProducts(data.bestsellers.flatMap((g) => g.products).filter((p) => !MOCK_PRODUCTS.some((m) => m.slug === p.slug && m.id.startsWith('gid://shopify/'))));
    cache = { at: Date.now(), data };
    return data;
  } catch (error) {
    // Graceful degradation, same as the rest of the catalog services: the page keeps its spec
    // copy, product-driven bands simply stay empty. Not cached, so the next visit retries.
    console.warn('[Home] Could not load home content from Shopify', error);
    return buildDefaults(false);
  }
}

/**
 * Newsletter signup. Shopify's Storefront API has no "subscribe an email" call, so point
 * VITE_NEWSLETTER_ENDPOINT at whatever collects emails for the store (a Klaviyo / Mailchimp form
 * endpoint, a Shopify Flow webhook, a small serverless function…). It receives { email, source }.
 */
export async function subscribeToNewsletter(email: string): Promise<void> {
  const env = ((import.meta as unknown as { env?: Record<string, string | boolean | undefined> }).env ?? {});
  const endpoint = typeof env.VITE_NEWSLETTER_ENDPOINT === 'string' ? env.VITE_NEWSLETTER_ENDPOINT : '';

  if (!endpoint) {
    if (env.DEV) {
      console.info('[Newsletter] VITE_NEWSLETTER_ENDPOINT is not set — dev mode, signup not stored:', email);
      return;
    }
    throw new Error('Newsletter endpoint is not configured');
  }

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, source: 'home' }),
  });
  if (!res.ok) throw new Error(`Newsletter signup failed (${res.status})`);
}