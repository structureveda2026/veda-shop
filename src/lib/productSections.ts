/**
 * The text sections on the product page (How to wear, Best day to wear, Mythology, Care, Packaging, Returns, Cashback
 * terms) come from product metafields in Shopify (namespace `custom`, type: Multi-line text or Rich text):
 *   custom.how_to_wear · custom.best_day_to_wear · custom.mythology · custom.care_instructions ·
 *   custom.packaging · custom.returns_exchanges · custom.cashback_terms
 * ("Benefits" keeps using custom.benefits, a list of single-line text.) A section with no value is simply not shown.
 */
export const DETAIL_METAFIELD_KEYS = [
  'how_to_wear',
  'best_day_to_wear',
  'mythology',
  'care_instructions',
  'packaging',
  'returns_exchanges',
  'cashback_terms',
];

type RichNode = { type?: string; value?: string; children?: RichNode[]; listType?: string };

function richToText(node: RichNode): string {
  const kids = node.children ?? [];
  switch (node.type) {
    case 'text':
      return node.value ?? '';
    case 'list':
      return kids.map((li, i) => `${node.listType === 'ordered' ? `${i + 1}.` : '•'} ${richToText(li)}`).join('\n');
    case 'root':
      return kids.map(richToText).filter(Boolean).join('\n');
    default:
      return kids.map(richToText).join('');
  }
}

/** Plain text stays as it is; Shopify "Rich text" (stored as JSON) is turned into lines, with • for bullet lists. */
export function metafieldText(raw: string | undefined): string {
  const value = (raw ?? '').trim();
  if (!value) return '';
  if (value.startsWith('{') && value.includes('"children"')) {
    try {
      return richToText(JSON.parse(value) as RichNode).trim();
    } catch {
      /* not JSON after all — show as typed */
    }
  }
  return value;
}

export function detailsFromMetafields(mf: Record<string, string | undefined>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const key of DETAIL_METAFIELD_KEYS) {
    const text = metafieldText(mf[key]);
    if (text) out[key] = text;
  }
  return out;
}