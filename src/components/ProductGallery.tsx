import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, Maximize2, Play, X } from 'lucide-react';
import { ProductMediaItem, fetchProductMedia, isShopifyEnabled } from '../lib/shopify';

interface ProductGalleryProps {
  title: string;
  /** Shopify product handle (the product's slug). With Shopify enabled, the gallery shows whatever
   *  the owner has uploaded for it — images and videos, in their order. */
  handle?: string;
  /** Used when Shopify isn't enabled, or has nothing for this product. */
  images: string[];
  videos?: string[];
  /** Badges / wishlist button etc., positioned by the caller over the main picture. */
  overlay?: React.ReactNode;
  /** Extra classes for the gallery's outer element (e.g. to let it fill the height of its column). */
  className?: string;
}

/** Shopify CDN images can be resized through ?width= — no need to download a 4000px original for a thumbnail. */
const sized = (url: string, width: number) => {
  try {
    const u = new URL(url);
    if (!u.hostname.endsWith('cdn.shopify.com') && !u.pathname.includes('/cdn/shop/')) return url;
    u.searchParams.set('width', String(width));
    return u.toString();
  } catch {
    return url;
  }
};

const MediaView: React.FC<{ item: ProductMediaItem; title: string; width: number; className?: string; autoPlay?: boolean }> = ({
  item,
  title,
  width,
  className = '',
  autoPlay = false,
}) => {
  if (item.kind === 'video') {
    return (
      <video
        key={item.id}
        controls
        playsInline
        autoPlay={autoPlay}
        preload="metadata"
        poster={item.poster ? sized(item.poster, width) : undefined}
        className={`bg-black ${className}`}
      >
        {(item.sources?.length ? item.sources : [{ url: item.url, mimeType: '' }]).map((s) => (
          <source key={s.url} src={s.url} type={s.mimeType || undefined} />
        ))}
      </video>
    );
  }
  if (item.kind === 'embed') {
    return (
      <iframe
        key={item.id}
        src={item.url}
        title={item.alt || `${title} video`}
        allow="autoplay; fullscreen; picture-in-picture"
        allowFullScreen
        className={`bg-black border-0 ${className}`}
      />
    );
  }
  return <img src={sized(item.url, width)} alt={item.alt || title} className={className} draggable={false} />;
};

const Lightbox: React.FC<{
  items: ProductMediaItem[];
  index: number;
  title: string;
  onIndex: (i: number) => void;
  onClose: () => void;
}> = ({ items, index, title, onIndex, onClose }) => {
  const item = items[index];
  const many = items.length > 1;
  const go = (delta: number) => onIndex((index + delta + items.length) % items.length);
  const touchX = useRef<number | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (many && e.key === 'ArrowRight') go(1);
      else if (many && e.key === 'ArrowLeft') go(-1);
    };
    window.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  });

  const navBtn = 'absolute top-1/2 -translate-y-1/2 z-10 w-11 h-11 flex items-center justify-center rounded-full bg-white/15 hover:bg-white/30 text-white backdrop-blur-sm transition-colors';

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${title} — full view`}
      className="fixed inset-0 z-[200] bg-black/95 flex items-center justify-center"
      onClick={onClose}
      onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touchX.current === null || !many) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        touchX.current = null;
        if (Math.abs(dx) > 60) go(dx < 0 ? 1 : -1);
      }}
    >
      <button
        onClick={onClose}
        aria-label="Close full view"
        className="absolute top-4 right-4 z-10 w-11 h-11 flex items-center justify-center rounded-full bg-white/15 hover:bg-white/30 text-white backdrop-blur-sm transition-colors"
      >
        <X className="w-5 h-5" />
      </button>

      {many && (
        <span className="absolute top-5 left-1/2 -translate-x-1/2 text-xs font-bold text-white/80 tabular-nums">
          {index + 1} / {items.length}
        </span>
      )}

      {many && (
        <button onClick={(e) => { e.stopPropagation(); go(-1); }} aria-label="Previous" className={`${navBtn} left-3 sm:left-6`}>
          <ChevronLeft className="w-6 h-6" />
        </button>
      )}

      <div className="w-full h-full px-4 sm:px-20 py-16 flex items-center justify-center" onClick={(e) => e.stopPropagation()}>
        <MediaView
          key={item.id}
          item={item}
          title={title}
          width={2000}
          autoPlay={item.kind === 'video'}
          className={
            item.kind === 'embed'
              ? 'w-full max-w-5xl aspect-video rounded-xl'
              : 'max-w-full max-h-full object-contain rounded-xl'
          }
        />
      </div>

      {many && (
        <button onClick={(e) => { e.stopPropagation(); go(1); }} aria-label="Next" className={`${navBtn} right-3 sm:right-6`}>
          <ChevronRight className="w-6 h-6" />
        </button>
      )}
    </div>,
    document.body
  );
};

/**
 * Video popup (opens when a video thumbnail / the video's play button is clicked). The popup is sized to
 * the video's own aspect ratio, so the video fills it edge to edge with no blank bars, and the Veda
 * Structure logo is stamped at the bottom-middle of it like a watermark. Images keep using the normal gallery / Lightbox.
 */
const VideoPopup: React.FC<{ item: ProductMediaItem; title: string; onClose: () => void }> = ({ item, title, onClose }) => {
  // 16:9 until the browser reports the real size of the video (embeds stay 16:9).
  const [ratio, setRatio] = useState(16 / 9);
  const [logoMissing, setLogoMissing] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose]);

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${title} — video`}
      className="fixed inset-0 z-[200] bg-black/70 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="relative"
        // as wide as fits the screen (and 1100px), never taller than 85% of the screen height
        style={{ width: `min(92vw, calc(85vh * ${ratio}), 1100px)`, aspectRatio: String(ratio) }}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          aria-label="Close video"
          className="absolute -top-3 -right-3 z-20 w-9 h-9 flex items-center justify-center rounded-full bg-white text-vedic-dark border-2 border-vedic-dark shadow-lg hover:bg-vedic-gold transition-colors"
        >
          <X className="w-5 h-5" strokeWidth={3} />
        </button>

        <div className="w-full h-full rounded-xl overflow-hidden bg-black relative shadow-2xl">
          {item.kind === 'video' ? (
            <video
              key={item.id}
              controls
              playsInline
              autoPlay
              loop
              controlsList="nodownload"
              poster={item.poster ? sized(item.poster, 1600) : undefined}
              onLoadedMetadata={(e) => {
                const { videoWidth, videoHeight } = e.currentTarget;
                if (videoWidth && videoHeight) setRatio(videoWidth / videoHeight);
              }}
              className="absolute inset-0 w-full h-full object-cover bg-black"
            >
              {(item.sources?.length ? item.sources : [{ url: item.url, mimeType: '' }]).map((src) => (
                <source key={src.url} src={src.url} type={src.mimeType || undefined} />
              ))}
            </video>
          ) : (
            <iframe
              key={item.id}
              src={item.url}
              title={item.alt || `${title} video`}
              allow="autoplay; fullscreen; picture-in-picture"
              allowFullScreen
              className="absolute inset-0 w-full h-full border-0 bg-black"
            />
          )}

          {!logoMissing && (
            <img
              src="/logo.png"
              alt="Veda Structure"
              draggable={false}
              onError={() => setLogoMissing(true)}
              className="absolute bottom-14 left-1/2 -translate-x-1/2 h-10 sm:h-16 w-auto max-w-[60%] object-contain pointer-events-none select-none opacity-90 drop-shadow-[0_1px_4px_rgba(0,0,0,0.5)]"
            />
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};

/**
 * Fills the space above / below a picture that is shorter than its card (the card grows with the info card
 * beside it): the picture's own top / bottom edge, stretched and softened, so it carries on seamlessly
 * instead of leaving white bands and the card reads as just the image.
 */
const EdgeFill: React.FC<{ url: string; side: 'top' | 'bottom' }> = ({ url, side }) => (
  <div aria-hidden="true" className="relative w-full flex-1 min-h-0 overflow-hidden pointer-events-none">
    <div
      className="absolute -inset-4 blur-md"
      style={{
        backgroundImage: `url("${sized(url, 160)}")`,
        backgroundRepeat: 'no-repeat',
        // only the first / last few rows of the picture, stretched tall; flipped so that the row touching
        // the picture is the one sitting right at the seam
        backgroundSize: '100% 3000%',
        backgroundPosition: side === 'top' ? 'center top' : 'center bottom',
        transform: 'scaleY(-1)',
      }}
    />
  </div>
);

export const ProductGallery: React.FC<ProductGalleryProps> = ({ title, handle, images, videos, overlay, className = '' }) => {
  const useShopify = isShopifyEnabled() && Boolean(handle);
  // undefined = still loading · null = Shopify has no such product / request failed · array = its media
  const [remote, setRemote] = useState<ProductMediaItem[] | null | undefined>(undefined);

  useEffect(() => {
    if (!useShopify) return;
    let live = true;
    setRemote(undefined);
    fetchProductMedia(handle as string)
      .then((media) => live && setRemote(media))
      .catch(() => live && setRemote(null));
    return () => {
      live = false;
    };
  }, [handle, useShopify]);

  const local = useMemo<ProductMediaItem[]>(
    () => [
      ...images.map((url, i) => ({ id: `img-${i}`, kind: 'image' as const, url })),
      ...(videos ?? []).map((url, i) => ({ id: `vid-${i}`, kind: 'video' as const, url })),
    ],
    [images, videos]
  );

  const loading = useShopify && remote === undefined;
  const items = remote && remote.length > 0 ? remote : local;

  const [active, setActive] = useState(0);
  const [fullView, setFullView] = useState(false);
  const [videoOpen, setVideoOpen] = useState(false);
  const columnRef = useRef<HTMLDivElement>(null);

  useEffect(() => setActive(0), [items]);

  // Keep the selected thumbnail in view inside its own scrolling column (never scrolls the page).
  useEffect(() => {
    const col = columnRef.current;
    const thumb = col?.children[active] as HTMLElement | undefined;
    if (!col || !thumb) return;
    if (thumb.offsetTop < col.scrollTop) col.scrollTop = thumb.offsetTop - 4;
    else if (thumb.offsetTop + thumb.offsetHeight > col.scrollTop + col.clientHeight)
      col.scrollTop = thumb.offsetTop + thumb.offsetHeight - col.clientHeight + 4;
  }, [active, items]);

  const current = items[Math.min(active, items.length - 1)];
  const imageItems = useMemo(() => items.filter((i) => i.kind === 'image'), [items]);

  if (loading) {
    return (
      <div className={`flex flex-col md:flex-row gap-3 items-stretch animate-pulse ${className}`} aria-busy="true">
        <div className="order-2 md:order-1 w-full md:w-[5.5rem] shrink-0 flex flex-row md:flex-col gap-2 sm:gap-3 p-1">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="w-14 h-14 sm:w-20 sm:h-20 rounded-2xl bg-vedic-beige" />
          ))}
        </div>
        <div className="order-1 md:order-2 flex-1 min-w-0 aspect-square rounded-3xl bg-vedic-beige" />
      </div>
    );
  }

  if (!current) return null;

  return (
    <div className={`flex flex-col md:flex-row gap-3 items-stretch ${className}`}>
      {/* Thumbnails — a horizontal row below the picture on mobile, a vertical column on the left from md up */}
      {items.length > 1 && (
        <div className="relative order-2 md:order-1 w-full md:w-[5.5rem] shrink-0">
          <div
            ref={columnRef}
            className="md:absolute md:inset-0 overflow-x-auto md:overflow-x-visible overflow-y-visible md:overflow-y-auto no-scrollbar flex flex-row md:flex-col gap-2 sm:gap-3 p-1"
          >
            {items.map((item, idx) => (
              <button
                key={item.id}
                onClick={() => {
                  setActive(idx);
                  // a video opens in its own popup; images just become the main picture
                  if (item.kind !== 'image') setVideoOpen(true);
                }}
                aria-label={item.kind === 'image' ? `View image ${idx + 1}` : `Play video ${idx + 1}`}
                aria-current={idx === active}
                className={`relative w-14 h-14 sm:w-20 sm:h-20 rounded-2xl overflow-hidden border-2 shrink-0 transition-all bg-white p-1 ${
                  idx === active
                    ? 'border-vedic-gold scale-95 shadow-md ring-2 ring-vedic-gold/40'
                    : 'border-vedic-beige opacity-70 hover:opacity-100'
                }`}
              >
                {item.kind === 'image' || item.poster ? (
                  <img
                    src={sized(item.kind === 'image' ? item.url : (item.poster as string), 200)}
                    alt=""
                    className="w-full h-full object-contain rounded-xl"
                    draggable={false}
                  />
                ) : (
                  <span className="block w-full h-full rounded-xl bg-vedic-dark" />
                )}
                {item.kind !== 'image' && (
                  <span className="absolute inset-0 flex items-center justify-center">
                    <span className="w-7 h-7 rounded-full bg-black/60 text-white flex items-center justify-center">
                      <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                    </span>
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Main picture / video */}
      <div className="order-1 md:order-2 flex-1 min-w-0 aspect-square rounded-3xl overflow-hidden bg-vedic-beige border border-vedic-gold/30 shadow-card relative group flex flex-col items-center justify-center">
        {/* The card is never left with white space: a blurred copy of the picture fills any gap around it
            (sides, when the photo isn't square) and its edges are mirrored above / below (see EdgeFill). */}
        {current.kind === 'image' && (
          <img
            src={sized(current.url, 160)}
            alt=""
            aria-hidden="true"
            draggable={false}
            className="absolute inset-0 w-full h-full object-cover scale-125 blur-2xl pointer-events-none"
          />
        )}
        {current.kind === 'image' && <EdgeFill url={current.url} side="top" />}
        {current.kind === 'image' ? (
          <button
            onClick={() => setFullView(true)}
            aria-label="Open full view"
            className="relative w-full aspect-square shrink-0 flex items-center justify-center cursor-zoom-in"
          >
            <MediaView
              item={current}
              title={title}
              width={1200}
              className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-500"
            />
          </button>
        ) : (
          <button
            onClick={() => setVideoOpen(true)}
            aria-label="Play video"
            className="absolute inset-0 w-full h-full bg-vedic-dark flex items-center justify-center cursor-pointer"
          >
            {current.poster && (
              <img
                src={sized(current.poster, 1200)}
                alt={current.alt || title}
                draggable={false}
                className="absolute inset-0 w-full h-full object-cover"
              />
            )}
            <span className="relative w-16 h-16 rounded-full bg-black/60 text-white flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
              <Play className="w-7 h-7 fill-current ml-1" />
            </span>
          </button>
        )}
        {current.kind === 'image' && <EdgeFill url={current.url} side="bottom" />}

        {overlay}

        <button
          onClick={() => (current.kind === 'image' ? setFullView(true) : setVideoOpen(true))}
          aria-label="Full view"
          title="Full view"
          className="absolute top-[4.5rem] right-4 bg-white/90 backdrop-blur-md p-2.5 rounded-full shadow-md text-vedic-maroon hover:bg-vedic-gold transition-colors"
        >
          <Maximize2 className="w-5 h-5" />
        </button>
      </div>

      {/* Full view = the pictures only (arrows / swipe move between photos); videos have their own popup. */}
      {fullView && current.kind === 'image' && (
        <Lightbox
          items={imageItems}
          index={Math.max(0, imageItems.findIndex((i) => i.id === current.id))}
          title={title}
          onIndex={(i) => {
            const target = items.findIndex((x) => x.id === imageItems[i].id);
            if (target >= 0) setActive(target);
          }}
          onClose={() => setFullView(false)}
        />
      )}

      {videoOpen && current.kind !== 'image' && (
        <VideoPopup item={current} title={title} onClose={() => setVideoOpen(false)} />
      )}
    </div>
  );
};