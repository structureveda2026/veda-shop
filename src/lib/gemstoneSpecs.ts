import { metafieldText } from './productSections';

/**
 * The "Product Detail" table on a gemstone listing page. Every row is a Shopify PRODUCT metafield
 * (namespace `custom`, Storefront access ON) — fill it in on the product and it shows up on the page
 * by itself; leave it empty and the page shows "-". To add a row later, add one line here.
 *
 * Metafield type: "Single line text" works for all of them. (Shopify's own Dimension / Weight / Number
 * / Rich text types are understood too — see specValue().)
 */
export interface GemSpecField {
  label: string;
  /** custom.<key> */
  key: string;
}

// Listed in reading order, 3 per row on the page.
export const GEM_SPEC_FIELDS: GemSpecField[] = [
  { label: 'Gemstone', key: 'gemstone' },
  { label: 'Treatment', key: 'treatment' },
  { label: 'Cut', key: 'cut' },
  { label: 'Certification', key: 'certification_lab' },
  { label: 'Return Policy', key: 'return_policy' },
  { label: 'Origin', key: 'origin' },
  { label: 'Colour', key: 'colour' },
  { label: 'Exact Dimensions', key: 'exact_dimensions' },
  { label: 'Dimension Type', key: 'dimension_type' },
  { label: 'Specific Gravity', key: 'specific_gravity' },
  { label: 'Refractive Index', key: 'refractive_index' },
  { label: 'Weight (carat)', key: 'carat' },
  { label: 'Weight (ratti)', key: 'ratti' },
  { label: 'Weight (grams)', key: 'weight_grams' },
  { label: 'Shape', key: 'shape' },
];

/** Also read for the page: the benefits chips (a list of single-line text, or one value per line) and the call-to-buy switch. */
export const GEM_DETAIL_EXTRA_KEYS = [
  'benefits',
  // "Call to buy": set `call_to_buy` (True/false) on a product to show Call / WhatsApp instead of Add to Cart / Buy Now.
  // `call_to_buy_note` (optional text) is the message shown in the box above those buttons.
  'call_to_buy',
  'call_to_buy_note',
];

export const GEM_SPEC_KEYS = [...GEM_SPEC_FIELDS.map((f) => f.key), ...GEM_DETAIL_EXTRA_KEYS];

const UNIT_LABELS: Record<string, string> = {
  MILLIMETERS: 'mm',
  CENTIMETERS: 'cm',
  METERS: 'm',
  INCHES: 'in',
  GRAMS: 'g',
  KILOGRAMS: 'kg',
  OUNCES: 'oz',
  POUNDS: 'lb',
};

/** Raw metafield value → text for the table. Plain text stays as typed; Shopify's JSON-based types are unpacked. */
export function specValue(raw: string | undefined): string {
  const value = (raw ?? '').trim();
  if (!value) return '';
  if (value.startsWith('{') || value.startsWith('[')) {
    try {
      const parsed = JSON.parse(value);
      if (Array.isArray(parsed)) return parsed.map(String).join(', ');
      if (parsed && typeof parsed === 'object' && 'value' in parsed && !('children' in parsed)) {
        const unit = UNIT_LABELS[String(parsed.unit ?? '').toUpperCase()] ?? String(parsed.unit ?? '').toLowerCase();
        return `${parsed.value}${unit ? ` ${unit}` : ''}`;
      }
    } catch {
      /* not JSON after all */
    }
  }
  return metafieldText(value);
}

/** Benefits metafield: a JSON list, or one benefit per line / comma. */
export function parseBenefits(raw: string | undefined): string[] {
  const value = (raw ?? '').trim();
  if (!value) return [];
  if (value.startsWith('[')) {
    try {
      const parsed = JSON.parse(value);
      if (Array.isArray(parsed)) return parsed.map((v) => String(v).trim()).filter(Boolean);
    } catch {
      /* fall through */
    }
  }
  return value.split(/\n|,/).map((v) => v.trim()).filter(Boolean);
}