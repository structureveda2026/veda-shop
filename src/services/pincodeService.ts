import { isShopifyEnabled, storefront } from '../lib/shopify';

/**
 * Pincode checker rules — controlled from Shopify with ONE metaobject entry.
 *
 * Shopify admin → Settings → Custom data → Metaobjects → definition type `pincode_settings`
 * (Storefront access ON). Every field is optional; an empty field uses the default below.
 * See README → "Pincode checker" for the field list.
 *
 * Without Shopify connected (demo mode) the defaults below are used.
 * With Shopify connected but no entry, the checker stays hidden, so shoppers never see made-up promises.
 */
export interface PincodeZone {
  prefix: string; // 1–6 digits; the longest matching prefix wins
  days: DayRange;
  cod: boolean;
}

export type DayRange = [number, number];

export interface PincodeSettings {
  enabled: boolean;
  heading: string;
  defaultDays: DayRange;
  defaultCod: boolean;
  /** true = deliver everywhere except blocked pincodes · false = deliver only to the listed zones */
  deliverEverywhere: boolean;
  zones: PincodeZone[];
  blocked: string[];
  noCod: string[];
  /** Added to both day numbers on gemstone pages (they take longer to dispatch). */
  gemstoneExtraDays: number;
  note: string;
  unavailableMessage: string;
  showCity: boolean;
}

export const DEFAULT_PINCODE_SETTINGS: PincodeSettings = {
  enabled: true,
  heading: 'Check delivery',
  defaultDays: [3, 6],
  defaultCod: true,
  deliverEverywhere: true,
  zones: [],
  blocked: [],
  noCod: [],
  gemstoneExtraDays: 4,
  note: '',
  unavailableMessage: "Sorry, we don't deliver to this pincode yet.",
  showCity: true,
};

export const isValidPincode = (pin: string): boolean => /^[1-9]\d{5}$/.test(pin);

const parseBool = (value: string | undefined, fallback: boolean): boolean => {
  if (!value?.trim()) return fallback;
  return /^(true|yes|1|on)$/i.test(value.trim());
};

/** "3-6", "3 to 6" or "4" → [min, max] */
const parseDays = (value: string | undefined, fallback: DayRange): DayRange => {
  const nums = (value?.match(/\d+/g) ?? []).map(Number);
  if (!nums.length) return fallback;
  const a = nums[0];
  const b = nums[1] ?? a;
  return [Math.min(a, b), Math.max(a, b)];
};

/** Pincodes / prefixes separated by new lines or commas. */
const parsePrefixes = (value?: string): string[] =>
  (value ?? '').split(/[\s,;]+/).filter((v) => /^\d{1,6}$/.test(v));

/** One zone per line: "221 = 1-2" or "79 = 7-10 | no cod" */
const parseZones = (value: string | undefined, defaultCod: boolean): PincodeZone[] =>
  (value ?? '').split(/\n+/).flatMap((line) => {
    const match = line.match(/^\s*(\d{1,6})\s*[=:]\s*([^|]+?)\s*(?:\|\s*(.+?)\s*)?$/);
    if (!match || !/\d/.test(match[2])) return [];
    const [, prefix, days, flag] = match;
    const cod = flag ? !/no/i.test(flag) : defaultCod;
    return [{ prefix, days: parseDays(days, [0, 0]), cod }];
  });

function toSettings(fields: Record<string, string>): PincodeSettings {
  const d = DEFAULT_PINCODE_SETTINGS;
  const defaultCod = parseBool(fields.default_cod, d.defaultCod);
  const extra = parseInt(fields.gemstone_extra_days ?? '', 10);
  return {
    enabled: parseBool(fields.enabled, d.enabled),
    heading: fields.heading?.trim() || d.heading,
    defaultDays: parseDays(fields.default_days, d.defaultDays),
    defaultCod,
    deliverEverywhere: parseBool(fields.deliver_everywhere, d.deliverEverywhere),
    zones: parseZones(fields.zones, defaultCod),
    blocked: parsePrefixes(fields.blocked_pincodes),
    noCod: parsePrefixes(fields.no_cod_pincodes),
    gemstoneExtraDays: Number.isFinite(extra) && extra >= 0 ? extra : d.gemstoneExtraDays,
    note: fields.note?.trim() || d.note,
    unavailableMessage: fields.unavailable_message?.trim() || d.unavailableMessage,
    showCity: parseBool(fields.show_city, d.showCity),
  };
}

let pending: Promise<PincodeSettings | null> | null = null;

/** null = don't show the checker. Cached for the page's lifetime; a page reload picks up Shopify changes. */
export function getPincodeSettings(): Promise<PincodeSettings | null> {
  if (!isShopifyEnabled()) return Promise.resolve(DEFAULT_PINCODE_SETTINGS);
  if (!pending) {
    pending = storefront<{ metaobjects: { nodes: { fields: { key: string; value: string | null }[] }[] } }>(
      `query PincodeSettings {
         metaobjects(type: "pincode_settings", first: 1) {
           nodes { fields { key value } }
         }
       }`
    )
      .then((data) => {
        const entry = data.metaobjects.nodes[0];
        if (!entry) {
          console.warn('[pincode] No "pincode_settings" entry visible to the Storefront API — checker hidden.');
          return null;
        }
        const settings = toSettings(Object.fromEntries(entry.fields.map((f) => [f.key, f.value ?? ''])));
        return settings.enabled ? settings : null;
      })
      .catch((err) => {
        console.warn('[pincode] Could not read settings from Shopify:', err);
        pending = null; // retry on the next page
        return null;
      });
  }
  return pending;
}

export type PincodeResult =
  | { serviceable: false }
  | { serviceable: true; days: DayRange; cod: boolean };

const startsWithAny = (pin: string, prefixes: string[]) => prefixes.some((p) => pin.startsWith(p));

export function checkPincode(pin: string, settings: PincodeSettings): PincodeResult {
  if (startsWithAny(pin, settings.blocked)) return { serviceable: false };

  const zone = settings.zones
    .filter((z) => pin.startsWith(z.prefix))
    .sort((a, b) => b.prefix.length - a.prefix.length)[0];
  if (!zone && !settings.deliverEverywhere) return { serviceable: false };

  return {
    serviceable: true,
    days: zone?.days ?? settings.defaultDays,
    cod: (zone?.cod ?? settings.defaultCod) && !startsWithAny(pin, settings.noCod),
  };
}

/** "District, State" from India Post's public lookup. Only cosmetic: any failure just returns ''. */
export async function lookupCity(pin: string): Promise<string> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 4000);
  try {
    const res = await fetch(`https://api.postalpincode.in/pincode/${pin}`, { signal: controller.signal });
    const json = (await res.json()) as { PostOffice?: { District: string; State: string }[] | null }[];
    const office = json[0]?.PostOffice?.[0];
    return office ? `${office.District}, ${office.State}` : '';
  } catch {
    return '';
  } finally {
    window.clearTimeout(timer);
  }
}