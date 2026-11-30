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

function reshape(root: HTMLElement) {
  set(root, {
    position: 'fixed', inset: '0', top: '0', left: '0', right: '0', bottom: '0',
    width: '100vw', height: '100vh', margin: '0', padding: '12px', 'box-sizing': 'border-box',
    display: 'flex', 'align-items': 'center', 'justify-content': 'center',
    background: 'rgba(30, 10, 12, 0.6)', 'backdrop-filter': 'blur(2px)',
    transform: 'none', 'z-index': '2147483000',
  });
  const panel = findPanel(root);
  if (!panel) return;
  // Wrappers between the overlay and the panel stop taking part in layout, so the panel is centred by the overlay.
  for (let p = panel.parentElement; p && p !== root; p = p.parentElement) set(p, { display: 'contents' });
  // One scrollbar only: the card itself never scrolls (Shiprocket's own content does), and nothing scrolls sideways.
  // Wide enough for Shiprocket's ~625px column so its content fits without a horizontal scrollbar.
  set(panel, {
    position: 'relative', inset: 'auto', top: 'auto', left: 'auto', right: 'auto', bottom: 'auto',
    transform: 'none', margin: '0',
    width: 'min(660px, 96vw)', 'max-width': '96vw', height: 'min(95vh, 940px)', 'max-height': '95vh',
    'border-radius': '14px', border: '0', background: '#fff',
    'box-shadow': '0 18px 60px rgba(0, 0, 0, 0.4)', overflow: 'hidden',
  });
  // Shiprocket's content sits inside the card: fill it exactly (no negative offsets that hide the back arrow).
  if (panel.tagName !== 'IFRAME') {
    for (let c = panel.firstElementChild as HTMLElement | null, i = 0; c && i < 4; c = c.childElementCount === 1 ? (c.firstElementChild as HTMLElement | null) : null, i++) {
      set(c, {
        position: 'relative', top: '0', left: '0', right: '0', bottom: '0', transform: 'none', margin: '0',
        width: '100%', 'max-width': '100%', height: '100%', 'max-height': '100%', 'overflow-x': 'hidden', 'box-sizing': 'border-box',
      });
    }
  }
}

/** Call right after Shiprocket's checkout was started. `onOpened` runs the moment it is on screen (already reshaped);
 *  `onClosed` runs once it has been closed (or never showed up). */
export function watchCheckoutModal(onOpened: () => void, onClosed: () => void): () => void {
  const startedAt = Date.now();
  let seen = false;
  let lastRoot: HTMLElement | null = null;
  const timer = window.setInterval(() => {
    const root = findRoot();
    if (root) {
      if (root !== lastRoot) {
        lastRoot = root;
        reshape(root);
      } else if (!root.dataset.vedaShaped) {
        reshape(root);
      }
      root.dataset.vedaShaped = '1';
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