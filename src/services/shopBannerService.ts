import { isShopifyEnabled, storefront } from '../lib/shopify';

/**
 * Banner of /shop. Default picture: public/images/shop/Shop-Banner.jpg.
 * Shopify (metaobject `shop_banner`) can replace picture and text, for the whole shop or for one category — see README.
 */
export interface ShopBanner {
  image: string;
  title: string;
  description: string;
  /** false when the picture already has its own lettering */
  showText: boolean;
}

export const DEFAULT_SHOP_BANNER: ShopBanner = {
  image: '/images/shop/Shop-Banner.jpg',
  title: '',
  description: '',
  showText: true,
};

/** Banners by category slug; '' is the one for the whole shop. */
export type ShopBanners = Record<string, ShopBanner>;

interface Response {
  metaobjects: {
    nodes: { fields: { key: string; value: string | null; reference?: { image?: { url: string } | null } | null }[] }[];
  };
}

let pending: Promise<ShopBanners> | null = null;

/** Never rejects: without an entry (or without Shopify) the default banner is used. */
export function getShopBanners(): Promise<ShopBanners> {
  const defaults: ShopBanners = { '': DEFAULT_SHOP_BANNER };
  if (!isShopifyEnabled()) return Promise.resolve(defaults);
  if (!pending) {
    pending = storefront<Response>(
      `query ShopBanner {
         metaobjects(type: "shop_banner", first: 20) {
           nodes { fields { key value reference { ... on MediaImage { image { url(transform: { maxWidth: 2560 }) } } } } }
         }
       }`
    )
      .then((data) => {
        const banners = { ...defaults };
        data.metaobjects.nodes.forEach(({ fields }) => {
          const field = (key: string) => fields.find((f) => f.key === key);
          const text = (key: string) => field(key)?.value?.trim() ?? '';
          banners[text('category').toLowerCase()] = {
            image: field('image')?.reference?.image?.url || DEFAULT_SHOP_BANNER.image,
            title: text('title'),
            description: text('description'),
            showText: !/^(false|no|0)$/i.test(text('show_text')),
          };
        });
        return banners;
      })
      .catch((err) => {
        console.warn('[shop] Could not read the banner from Shopify, using the default one:', err);
        pending = null;
        return defaults;
      });
  }
  return pending;
}