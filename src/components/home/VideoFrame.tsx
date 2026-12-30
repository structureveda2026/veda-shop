import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Play } from 'lucide-react';
import { track } from '../../lib/analytics';

interface VideoFrameProps {
  id: string;
  title: string;
  poster?: string;
  sources: { url: string; mimeType: string }[];
  embedUrl?: string;
  /** Where a card without a playable file leads. Without it the frame is just a placeholder. */
  fallbackHref?: string;
  playing: boolean;
  onPlay: () => void;
  /** An uploaded video that has finished goes back to its cover. */
  onEnded?: () => void;
}

/** Upright (9:16) video. Only the poster loads until the visitor presses play. */
export const VideoFrame: React.FC<VideoFrameProps> = ({ id, title, poster, sources, embedUrl, fallbackHref, playing, onPlay, onEnded }) => {
  const [posterFailed, setPosterFailed] = useState(false);
  const [upright, setUpright] = useState(true);
  const frame = 'relative block aspect-[9/16] rounded-2xl overflow-hidden bg-vedic-charcoal';
  const picture = poster && !posterFailed && (
    <img
      src={poster}
      alt=""
      width={360}
      height={640}
      loading="lazy"
      decoding="async"
      onError={() => setPosterFailed(true)}
      className="absolute inset-0 w-full h-full object-cover"
    />
  );

  if (playing && embedUrl) {
    return (
      <div className={frame}>
        <iframe
          src={`${embedUrl}${embedUrl.includes('?') ? '&' : '?'}autoplay=1&playsinline=1`}
          title={title}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
          className="absolute inset-0 w-full h-full"
        />
      </div>
    );
  }
  if (playing) {
    return (
      <div className={frame}>
        <video
          autoPlay
          controls
          playsInline
          disablePictureInPicture
          controlsList="nodownload noremoteplayback"
          preload="none"
          poster={poster}
          onLoadedMetadata={(e) => {
            // Upright videos fill the frame; anything wider is shown whole.
            const { videoWidth, videoHeight } = e.currentTarget;
            setUpright(videoHeight > 0 && Math.abs(videoWidth / videoHeight - 9 / 16) < 0.05);
          }}
          onEnded={onEnded}
          className={`absolute inset-0 w-full h-full bg-black ${upright ? 'object-cover' : 'object-contain'}`}
        >
          {sources.map((s) => <source key={s.url} src={s.url} type={s.mimeType} />)}
        </video>
      </div>
    );
  }
  if (sources.length > 0 || embedUrl) {
    return (
      <button
        type="button"
        onClick={() => {
          track('video_click', { video: id });
          onPlay();
        }}
        aria-label={`Play video: ${title}`}
        className={`${frame} group w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vedic-goldDeep focus-visible:ring-offset-2`}
      >
        {picture}
        <span className="absolute inset-0 flex items-center justify-center bg-black/10 group-hover:bg-black/20 transition-colors">
          <span className="w-16 h-16 rounded-full bg-vedic-gold ring-[6px] ring-white/40 flex items-center justify-center text-vedic-dark transition-transform group-hover:scale-105 motion-reduce:transition-none">
            <Play className="w-6 h-6 fill-current ml-1" aria-hidden="true" />
          </span>
        </span>
      </button>
    );
  }
  if (fallbackHref) {
    return <Link to={fallbackHref} aria-label={title} className={frame}>{picture}</Link>;
  }
  return (
    <div className={`${frame} flex items-center justify-center`}>
      <span className="px-5 text-center text-sm text-white/70">Video goes here</span>
    </div>
  );
};