import { isShopifyEnabled, storefront } from '../lib/shopify';
import { DEFAULT_ABOUT, type AboutContent, type AboutItem, type AboutKey, type AboutSection } from '../data/aboutContent';

/**
 * /about, editable in Shopify: one `about_section` metaobject entry per section you want to change.
 * Every empty field (or missing entry) keeps the default text from data/aboutContent.ts.
 */
interface RawEntry {
  handle: string;
  fields: { key: string; value: string | null; reference?: { image?: { url: string } | null; url?: string } | null }[];
}

/** One card per line: Title | Text | Button label | Link | Image URL */
const parseItems = (value: string, base: AboutItem[]): AboutItem[] => {
  const items = value.split('\n').flatMap((line, i) => {
    const [title = '', text = '', buttonLabel = '', link = '', image = ''] = line.split('|').map((s) => s.trim());
    if (!title) return [];
    // Anything left out is taken from the default card with the same title (or position).
    const d = base.find((b) => b.title.toLowerCase() === title.toLowerCase()) ?? base[i];
    return [{ title, text: text || d?.text || '', buttonLabel: buttonLabel || d?.buttonLabel, link: link || d?.link, image: image || d?.image }];
  });
  return items.length ? items : base;
};

function merge(base: AboutSection, entry: RawEntry): AboutSection {
  const text = (key: string) => entry.fields.find((f) => f.key === key)?.value?.trim() ?? '';
  const file = entry.fields.find((f) => f.key === 'image')?.reference;
  const body = text('body');
  return {
    visible: !/^(false|no|0|off)$/i.test(text('visible')),
    eyebrow: text('eyebrow') || base.eyebrow,
    title: text('title') || base.title,
    paragraphs: body ? body.split(/\n+/).map((p) => p.trim()).filter(Boolean) : base.paragraphs,
    highlight: text('highlight') || base.highlight,
    highlightLabel: text('highlight_label') || base.highlightLabel,
    button: { label: text('button_label') || base.button.label, link: text('button_link') || base.button.link },
    button2: { label: text('button2_label') || base.button2.label, link: text('button2_link') || base.button2.link },
    image: file?.image?.url || file?.url || base.image,
    items: parseItems(text('items'), base.items),
  };
}

let pending: Promise<AboutContent> | null = null;

/** Never rejects: if Shopify can't be read, the default content is shown. Changes appear on the next page load. */
export function getAboutContent(): Promise<AboutContent> {
  if (!isShopifyEnabled()) return Promise.resolve(DEFAULT_ABOUT);
  if (!pending) {
    pending = storefront<{ metaobjects: { nodes: RawEntry[] } }>(
      `query AboutPage {
         metaobjects(type: "about_section", first: 30) {
           nodes {
             handle
             fields { key value reference { ... on MediaImage { image { url } } ... on GenericFile { url } } }
           }
         }
       }`
    )
      .then((data) => {
        const content: AboutContent = { ...DEFAULT_ABOUT };
        data.metaobjects.nodes.forEach((entry) => {
          const key = (entry.fields.find((f) => f.key === 'section')?.value || entry.handle).trim().toLowerCase();
          if (Object.prototype.hasOwnProperty.call(DEFAULT_ABOUT, key)) {
            content[key as AboutKey] = merge(DEFAULT_ABOUT[key as AboutKey], entry);
          }
        });
        return content;
      })
      .catch((err) => {
        console.warn('[about] Could not read the page from Shopify, showing the default text:', err);
        pending = null;
        return DEFAULT_ABOUT;
      });
  }
  return pending;
}