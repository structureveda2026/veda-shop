/**
 * Default text of /about. Shopify (metaobject `about_section`) overrides it field by field — see README → "About page".
 */
export type AboutKey =
  | 'hero' | 'intro' | 'story' | 'philosophy' | 'collections' | 'values' | 'kashi' | 'commitment' | 'cta';

export interface AboutItem {
  title: string;
  text: string;
  buttonLabel?: string;
  link?: string;
  image?: string;
}

export interface AboutButton {
  label: string;
  link: string;
}

export interface AboutSection {
  visible: boolean;
  eyebrow: string;
  title: string;
  paragraphs: string[];
  /** story: the bold closing line · philosophy: the quote */
  highlight: string;
  highlightLabel: string;
  button: AboutButton;
  button2: AboutButton;
  image: string;
  items: AboutItem[];
}

export type AboutContent = Record<AboutKey, AboutSection>;

const section = (s: Partial<AboutSection>): AboutSection => ({
  visible: true,
  eyebrow: '',
  title: '',
  paragraphs: [],
  highlight: '',
  highlightLabel: '',
  button: { label: '', link: '' },
  button2: { label: '', link: '' },
  image: '',
  items: [],
  ...s,
});

export const DEFAULT_ABOUT: AboutContent = {
  hero: section({
    eyebrow: 'Our story · Inspired by Kashi',
    title: 'Ancient Wisdom. Modern Living.',
    paragraphs: [
      "Discover a thoughtfully curated collection of spiritual and devotional products inspired by India's timeless Vedic traditions.",
      'Rooted in the cultural heritage of Kashi, Veda Store brings traditional inspiration into the modern world.',
    ],
    button: { label: 'Explore Our Collections', link: '/shop' },
    button2: { label: 'Discover Our Story', link: '#story' },
    image: '/images/about/About-HeroBanner.jpg',
  }),
  intro: section({
    eyebrow: 'Who we are',
    title: 'A Tradition That Lives Beyond Time',
    paragraphs: [
      "Veda Store is a spiritual and cultural marketplace inspired by India's rich Vedic heritage and traditional way of life.",
      "We believe that India's timeless spiritual traditions deserve to be understood, appreciated and carried forward into modern living.",
      'Our collections bring together Rudraksha, Yantras, devotional essentials, gemstones and other spiritually inspired products.',
      "Whether you are exploring traditional practices, preparing for a religious occasion or simply looking to stay connected with India's spiritual culture, Veda Store offers a thoughtfully organized place to discover meaningful collections.",
      "Our purpose is simple: to make India's spiritual heritage more accessible through a modern shopping experience.",
    ],
  }),
  story: section({
    eyebrow: 'The story behind Veda Store',
    title: 'Inspired by the Eternal Heritage of Kashi',
    paragraphs: [
      "India's spiritual traditions have been passed down through generations through knowledge, devotion, philosophy and cultural practices.",
      'Kashi (Varanasi), with its ancient temples, sacred traditions and living heritage, represents a timeless connection to this spiritual world.',
      'Inspired by this cultural richness, Veda Store was envisioned as a platform to bring traditional spiritual products closer to people across the world.',
      'We want to create more than an online shopping destination. We want to build a space where people can explore, understand and appreciate the traditions behind the products they choose.',
    ],
    highlight: 'Tradition belongs to every generation. Our aim is to help it remain meaningful in modern life.',
    image: '/images/about/About-Kashi.jpg',
  }),
  philosophy: section({
    eyebrow: 'What we believe',
    title: 'Tradition with Purpose. Spirituality with Understanding.',
    paragraphs: [
      'We believe that spiritual products carry cultural meaning beyond their physical form.',
      'Every tradition has a story, every symbol has a history, and every devotional practice has its own significance.',
      'Our philosophy is to present these traditions with respect, clarity and thoughtful information.',
      'We do not believe in making spirituality complicated. We believe in making traditional knowledge easier to explore and understand.',
    ],
    highlightLabel: 'Our Philosophy',
    highlight: 'Bringing the timeless wisdom of our traditions into everyday modern life.',
  }),
  collections: section({
    eyebrow: 'Explore Veda Store',
    title: 'Discover Our Collections',
    paragraphs: ["Explore a range of spiritual and devotional products inspired by India's traditional knowledge and cultural heritage."],
    button: { label: 'Explore All Collections', link: '/shop' },
    items: [
      { title: 'Rudraksha & Spiritual Beads', text: 'Discover traditional Rudraksha collections and spiritual beads associated with Hindu spiritual practices.', buttonLabel: 'Explore Rudraksha', link: '/rudraksha' },
      { title: 'Yantras & Sacred Symbols', text: 'Explore traditional Yantras and sacred geometric representations rooted in Indian spiritual traditions.', buttonLabel: 'Explore Yantras', link: '/yantra' },
      { title: 'Puja & Devotional Essentials', text: 'Find devotional products and traditional essentials for everyday worship, festivals and special occasions.', buttonLabel: 'Explore Puja Essentials', link: '/collections/puja-samagri' },
      { title: 'Gemstones', text: 'Explore our gemstone collections with informative product details and traditional context.', buttonLabel: 'Explore Gemstones', link: '/gemstones' },
    ],
  }),
  values: section({
    eyebrow: 'What guides us',
    title: 'What Guides Everything We Do',
    items: [
      { title: 'Respect for Tradition', text: "We respect India's Vedic heritage, traditional knowledge and the cultural significance of spiritual practices." },
      { title: 'Thoughtful Selection', text: 'We aim to curate collections that reflect our appreciation for traditional products, their heritage and their significance.' },
      { title: 'Transparency & Trust', text: 'We believe customers deserve clear product descriptions, accurate specifications and transparent shopping policies.' },
      { title: 'Accessible Heritage', text: 'We want to make traditional spiritual collections easier to discover for people in India and around the world.' },
    ],
  }),
  kashi: section({
    eyebrow: 'Our cultural inspiration',
    title: 'Inspired by Kashi. Connected Through Tradition.',
    paragraphs: [
      "Kashi (Varanasi) is one of India's most treasured spiritual and cultural destinations.",
      'Its ancient temples, sacred riverfront, traditional learning and enduring practices reflect a living heritage that continues to inspire generations.',
      "For Veda Store, Kashi represents more than a location. It represents a connection to India's timeless spiritual and cultural identity.",
      'This inspiration guides our approach to presenting traditional products and devotional collections to a modern world.',
    ],
  }),
  commitment: section({
    eyebrow: 'Our promise',
    title: 'A Better Way to Discover Traditional Products',
    paragraphs: ['At Veda Store, we aim to make every shopping experience informative, convenient and transparent.', 'Our commitment includes:'],
    items: [
      { title: 'Clear Product Information', text: 'We aim to provide informative product descriptions, specifications and relevant details to help customers make informed choices.' },
      { title: 'Thoughtfully Organized Collections', text: 'We organize our products into accessible categories to make discovering traditional collections easier.' },
      { title: 'Transparent Shopping', text: 'We believe in clear pricing, accessible policies and straightforward order information.' },
      { title: 'Convenient Online Experience', text: 'We continuously work to improve the online shopping experience for customers across India and internationally.' },
      { title: 'Customer Assistance', text: 'We value customer questions and aim to provide helpful support throughout the shopping journey.' },
    ],
  }),
  cta: section({
    title: 'Stay Connected with Tradition.',
    paragraphs: [
      "Explore collections inspired by India's timeless spiritual and cultural heritage.",
      'Discover products that bring traditional inspiration into modern living.',
    ],
    button: { label: 'Explore Our Collections', link: '/shop' },
    button2: { label: 'Contact Our Team', link: '/contact' },
  }),
};