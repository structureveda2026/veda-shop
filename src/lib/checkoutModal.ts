/**
 * Shiprocket's checkout opens as a tall panel that can be cut off at the top of the screen. This reshapes it into a
 * centred, rounded card over a dimmed backdrop (like Astrotalk / Gokwik) without touching Shiprocket's own code:
 * after `HeadlessCheckout.addToCart` runs we look for the element it adds to <body>, make it a full-screen flex
 * overlay and size its panel (the iframe, or the tall column) as a card. It also tells us when the checkout closes.
 */
const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'LINK', 'NOSCRIPT', 'META']);
const FIND_TIMEOUT_MS = 20000;

const isVisible = (el: HTMLElement) => {
  const cs = getComputedStyle(el);
  if (cs.display === 'none' || cs.visibility === 'hidden' || cs.opacity === '0') return false;
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0;
};

/** The element Shiprocket put on <body> for its checkout, if one is showing right now. */
function findRoot(): HTMLElement | null {
  const vh = window.innerHeight;
  for (const node of Array.from(document.body.children)) {
    const el = node as HTMLElement;
    if (el.id === 'root' || SKIP_TAGS.has(el.tagName) || el.dataset.vedaKeep !== undefined) continue;
    const cs = getComputedStyle(el);
    if (cs.position !== 'fixed' && cs.position !== 'absolute') continue;
    if (!isVisible(el)) continue;
    const r = el.getBoundingClientRect();
    if (el.querySelector('iframe') || (r.width >= 300 && r.height >= vh * 0.5)) return el;
  }
  return null;
}

const set = (el: HTMLElement, props: Record<string, string>) => {
  for (const [k, v] of Object.entries(props)) el.style.setProperty(k, v, 'important');
};

function findPanel(root: HTMLElement): HTMLElement | null {
  const iframe = root.querySelector('iframe');
  if (iframe) return iframe as HTMLElement;
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const candidates = Array.from(root.querySelectorAll<HTMLElement>('*'));
  return (
    candidates.find((el) => {
      const r = el.getBoundingClientRect();
      return r.width >= 300 && r.width <= vw * 0.9 && r.height >= vh * 0.6;
    }) ?? null
  );
}

/** The element that actually scrolls Shiprocket's content (the deepest tall scroll container), if it has loaded yet. */
function findScroller(root: HTMLElement): HTMLElement | null {
  const minH = window.innerHeight * 0.6;
  const found = Array.from(root.querySelectorAll<HTMLElement>('*')).filter((el) => {
    const oy = getComputedStyle(el).overflowY;
    return (oy === 'auto' || oy === 'scroll') && el.clientHeight >= minH && el.scrollHeight > el.clientHeight + 2;
  });
  return found.length ? found[found.length - 1] : null;
}

const CARD = {
  position: 'relative', inset: 'auto', top: 'auto', left: 'auto', right: 'auto', bottom: 'auto',
  transform: 'none', margin: '0', 'border-radius': '14px', border: '0',
  'box-shadow': '0 18px 60px rgba(0, 0, 0, 0.4)',
  height: 'min(95vh, 940px)', 'max-height': '95vh',
};

/**
 * Makes ONE card out of Shiprocket's checkout: the element that really scrolls its content becomes the card (so there is
 * a single box and a single scrollbar), and every wrapper around it stops drawing a box, scrollbar or background.
 * Safe to run repeatedly — it is re-applied for a few seconds while Shiprocket's content loads in.
 */
function reshape(root: HTMLElement) {
  set(root, {
    position: 'fixed', inset: '0', top: '0', left: '0', right: '0', bottom: '0',
    width: '100vw', height: '100vh', margin: '0', padding: '12px', 'box-sizing': 'border-box',
    display: 'flex', 'align-items': 'center', 'justify-content': 'center',
    background: 'rgba(30, 10, 12, 0.6)', 'backdrop-filter': 'blur(2px)',
    transform: 'none', 'z-index': '2147483000', overflow: 'hidden',
  });
  const iframe = root.querySelector('iframe') as HTMLElement | null;
  const card = iframe ?? findScroller(root) ?? findPanel(root);
  if (!card) return;
  for (let p = card.parentElement; p && p !== root; p = p.parentElement) set(p, { display: 'contents' });
  set(card, {
    ...CARD,
    width: 'min(560px, 96vw)', 'max-width': '96vw', 'box-sizing': 'border-box',
    'overflow-y': iframe ? 'hidden' : 'auto', 'overflow-x': 'hidden',
    ...(iframe ? { background: '#fff' } : {}),
  });
}

/** Call right after Shiprocket's checkout was started. `onOpened` runs the moment it is on screen (already reshaped);
 *  `onClosed` runs once it has been closed (or never showed up). */
export function watchCheckoutModal(onOpened: () => void, onClosed: () => void): () => void {
  const startedAt = Date.now();
  let seen = false;
  let lastRoot: HTMLElement | null = null;
  let firstSeen = 0;
  const timer = window.setInterval(() => {
    const root = findRoot();
    if (root) {
      if (root !== lastRoot) {
        lastRoot = root;
        firstSeen = Date.now();
        reshape(root);
      } else if (Date.now() - firstSeen < 4000) {
        reshape(root); // content is still loading in — keep it one card
      }
      if (!seen) onOpened();
      seen = true;
      return;
    }
    if (seen || Date.now() - startedAt > FIND_TIMEOUT_MS) {
      window.clearInterval(timer);
      onClosed();
    }
  }, 40);
  return () => window.clearInterval(timer);
}