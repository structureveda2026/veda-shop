import React, { Fragment, useEffect } from 'react';
import { useHomeContent } from '../hooks/useHomeContent';
import type { SectionKey } from '../services/homeService';
import { track } from '../lib/analytics';
import { HomeHeroSection } from '../components/home/HomeHeroSection';
import { HomeTrustBar } from '../components/home/HomeTrustBar';
import { HomeCategoryGrid } from '../components/home/HomeCategoryGrid';
import { HomeFinder } from '../components/home/HomeFinder';
import { HomeBestsellers } from '../components/home/HomeBestsellers';
import { HomeVideoReviews } from '../components/home/HomeVideoReviews';
import { HomeDelivery } from '../components/home/HomeDelivery';
import { HomeBlog } from '../components/home/HomeBlog';
import { HomeCategoryShowcase } from '../components/home/HomeCategoryShowcase';
import { HomeEditorial } from '../components/home/HomeEditorial';
import { HomeRashiGrid } from '../components/home/HomeRashiGrid';
import { HomePurposeGrid } from '../components/home/HomePurposeGrid';
import { HomeWhy } from '../components/home/HomeWhy';
import { HomeVideoGrid } from '../components/home/HomeVideoGrid';
import { HomeLearn } from '../components/home/HomeLearn';
import { HomeReviews } from '../components/home/HomeReviews';
import { HomeSocial } from '../components/home/HomeSocial';
import { HomeFinalCTA } from '../components/home/HomeFinalCTA';

const SEO_TITLE = 'Veda Store – Authentic Rudraksha, Gemstones, Yantra & Spiritual Products';
const SEO_DESCRIPTION =
  'Explore Rudraksha, gemstones, spiritual jewellery, Yantra, Puja products and Vedic services at Veda Store.';

/** Title, meta description and structured data (Organization + WebSite/SearchAction) for the home page only. */
function useHomeSeo() {
  useEffect(() => {
    const previousTitle = document.title;
    document.title = SEO_TITLE;

    let meta = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    const createdMeta = !meta;
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'description';
      document.head.appendChild(meta);
    }
    const previousDescription = meta.content;
    meta.content = SEO_DESCRIPTION;

    const origin = window.location.origin;
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.text = JSON.stringify([
      {
        '@context': 'https://schema.org',
        '@type': 'Organization',
        name: 'Veda Store',
        legalName: 'Veda Structure Private Limited',
        url: origin,
        logo: `${origin}/logo.png`,
      },
      {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: 'Veda Store',
        url: origin,
        potentialAction: {
          '@type': 'SearchAction',
          target: { '@type': 'EntryPoint', urlTemplate: `${origin}/search?q={search_term_string}` },
          'query-input': 'required name=search_term_string',
        },
      },
    ]);
    document.head.appendChild(script);

    return () => {
      document.title = previousTitle;
      if (createdMeta) meta?.remove();
      else if (meta) meta.content = previousDescription;
      script.remove();
    };
  }, []);
}

/**
 * Home. The order below is the default one. In Shopify (metaobject `home_section`) every band can be hidden (`status`),
 * moved (`position`) or reworded. Content comes from useHomeContent(): Shopify when connected, local demo data otherwise.
 */
export const HomePage: React.FC = () => {
  const { content, loading } = useHomeContent();
  const { sections: s } = content;

  useHomeSeo();
  useEffect(() => {
    track('homepage_view');
  }, []);

  // "I Have a Purpose" scrolls to the purpose band; without that band it opens the shop.
  const finder = content.finder.map((o) => (o.href === '#shop-by-purpose' && s.purpose.status === 'hidden' ? { ...o, href: '/shop' } : o));

  const bands: [SectionKey, React.ReactNode][] = [
    ['hero', <HomeHeroSection content={s.hero} banners={content.banners} />],
    ['trust', <HomeTrustBar items={content.trust} />],
    ['bestsellers', <HomeBestsellers content={s.bestsellers} groups={content.bestsellers} loading={loading} />],
    ['video-reviews', <HomeVideoReviews content={s['video-reviews']} reviews={content.videoReviews} />],
    ['finder', <HomeFinder content={s.finder} options={finder} />],
    ['categories', <HomeCategoryGrid content={s.categories} categories={content.categories} />],
    ['delivery', <HomeDelivery content={s.delivery} />],
    ['rudraksha', <HomeCategoryShowcase id="discover-rudraksha" content={s.rudraksha} category="rudraksha" tone="ivory" />],
    ['gemstones', <HomeCategoryShowcase id="discover-gemstones" content={s.gemstones} category="gemstones" tone="sand" />],
    ['bracelets', <HomeCategoryShowcase id="shop-bracelets" content={s.bracelets} category="bracelets" tone="white" />],
    ['yantra', <HomeCategoryShowcase id="discover-yantra" content={s.yantra} category="yantra" tone="ivory" />],
    ['puja-kits', <HomeCategoryShowcase id="shop-puja-kits" content={s['puja-kits']} category="puja-kits" tone="sand" />],
    ['rashi', <HomeRashiGrid content={s.rashi} rashi={content.rashi} />],
    ['purpose', <HomePurposeGrid content={s.purpose} purposes={content.purposes} />],
    ['services', <HomeEditorial id="puja-services" content={s.services} tone="white" />],
    ['kashi', <HomeEditorial id="from-kashi" content={s.kashi} tone="ivory" imageRight />],
    ['why', <HomeWhy content={s.why} items={content.why} />],
    ['video', <HomeVideoGrid content={s.video} videos={content.videos} />],
    ['blog', <HomeBlog content={s.blog} />],
    ['learn', <HomeLearn content={s.learn} cards={content.learn} />],
    ['reviews', <HomeReviews content={s.reviews} reviews={content.reviews} />],
    ['social', <HomeSocial content={s.social} tiles={content.social} />],
    ['final', <HomeFinalCTA content={s.final} />],
  ];

  const visible = bands.filter(([key]) => s[key].status !== 'hidden');
  const ordered = visible.filter(([key]) => !s[key].position);
  visible
    .filter(([key]) => s[key].position)
    .sort(([a], [b]) => s[a].position! - s[b].position!)
    .forEach((band) => ordered.splice(Math.max(0, s[band[0]].position! - 1), 0, band));

  return (
    <div className="bg-vedic-ivory text-vedic-dark">
      {ordered.map(([key, band]) => <Fragment key={key}>{band}</Fragment>)}
    </div>
  );
};

export default HomePage;