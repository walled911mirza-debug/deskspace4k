import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Play, RotateCcw } from 'lucide-react';
import { Language } from '../types';
import { clearFailedUrl, markUrlAsFailed, preconnectMediaOrigin } from '../utils/mediaUtils';

export interface LiveVideoPlayerProps {
  src: string;
  wallpaperId?: string;
  poster?: string;
  lang?: Language;
  muted?: boolean;
  loop?: boolean;
  className?: string;
  containerClassName?: string;
  style?: React.CSSProperties;
  compactIndicator?: boolean;
  showIndicator?: boolean;
  indicatorPosition?: 'top-left' | 'bottom-center' | 'bottom-left';
  bufferingText?: string;
  tapToPlayText?: string;
  retryText?: string;
  pausePlayback?: boolean;
  hideVideoUntilReady?: boolean;
  fallbackImageSrc?: string;
  onReady?: () => void;
  onPlaying?: () => void;
  onPause?: () => void;
  onTimeUpdate?: React.ReactEventHandler<HTMLVideoElement>;
  onLoadedMetadata?: React.ReactEventHandler<HTMLVideoElement>;
  onSeeked?: React.ReactEventHandler<HTMLVideoElement>;
  onError?: () => void;
  onClick?: React.MouseEventHandler<HTMLVideoElement>;
}

/**
 * Unified, hardware-accelerated video player for DeskSpace4K.
 * - Always configures preload="auto", autoPlay, playsInline, and muted attributes.
 * - Updates its React key cleanly whenever the active wallpaper or source URL changes.
 * - Replaces static/frozen loading states with smooth non-blocking buffering, tap-to-play, and retry indicators.
 */
export const LiveVideoPlayer = React.forwardRef<HTMLVideoElement, LiveVideoPlayerProps>(
  (
    {
      src,
      wallpaperId,
      poster,
      lang = 'en',
      muted = true,
      loop = true,
      className = 'w-full h-full object-cover',
      containerClassName = 'relative w-full h-full',
      style,
      compactIndicator = false,
      showIndicator = true,
      indicatorPosition = 'bottom-left',
      bufferingText,
      tapToPlayText,
      retryText,
      pausePlayback = false,
      hideVideoUntilReady = false,
      fallbackImageSrc,
      onReady,
      onPlaying,
      onPause,
      onTimeUpdate,
      onLoadedMetadata,
      onSeeked,
      onError,
      onClick,
    },
    forwardedRef
  ) => {
    const internalVideoRef = useRef<HTMLVideoElement | null>(null);
    const [isReady, setIsReady] = useState(false);
    const [isStalledWaiting, setIsStalledWaiting] = useState(false);
    const [isAutoplayBlocked, setIsAutoplayBlocked] = useState(false);
    const [isSlowStream, setIsSlowStream] = useState(false);
    const [hasError, setHasError] = useState(false);
    const [retryKey, setRetryKey] = useState(0);

    const setVideoRef = useCallback(
      (node: HTMLVideoElement | null) => {
        internalVideoRef.current = node;
        if (typeof forwardedRef === 'function') {
          forwardedRef(node);
        } else if (forwardedRef) {
          forwardedRef.current = node;
        }
      },
      [forwardedRef]
    );

    const markReady = useCallback(() => {
      setIsReady((prev) => {
        if (!prev) {
          onReady?.();
        }
        return true;
      });
      setIsStalledWaiting(false);
      setIsSlowStream(false);
    }, [onReady]);

    // Pre-connect media origin and reset loading states cleanly when active wallpaper/source changes
    useEffect(() => {
      setIsReady(false);
      setIsStalledWaiting(false);
      setIsAutoplayBlocked(false);
      setIsSlowStream(false);
      setHasError(false);

      if (src) {
        preconnectMediaOrigin(src);
      }
    }, [src, wallpaperId]);

    // Keep DOM muted state synchronized cleanly without stripping src
    useEffect(() => {
      const video = internalVideoRef.current;
      if (!video) return;
      try {
        video.defaultMuted = true;
        video.muted = muted;
        video.playsInline = true;
      } catch {
        // Ignore
      }
    }, [muted, src, retryKey]);

    // Readiness check & safe autoplay trigger
    useEffect(() => {
      if (!src || hasError) return;

      let cancelled = false;

      const checkReadyState = () => {
        const video = internalVideoRef.current;
        if (!video || cancelled) return false;
        if (video.readyState >= 2) {
          markReady();
          return true;
        }
        return false;
      };

      const triggerPlayback = () => {
        const video = internalVideoRef.current;
        if (!video || cancelled || pausePlayback) return;
        try {
          video.defaultMuted = true;
          video.muted = muted;
          video.playsInline = true;

          if (video.readyState >= 2) {
            markReady();
          }

          const playPromise = video.play();
          if (playPromise && typeof playPromise.then === 'function') {
            playPromise
              .then(() => {
                if (cancelled) return;
                markReady();
                setIsAutoplayBlocked(false);
              })
              .catch((err) => {
                if (cancelled) return;
                if (err?.name === 'NotAllowedError') {
                  setIsAutoplayBlocked(true);
                  setIsSlowStream(false);
                } else if (err?.name !== 'AbortError') {
                  console.warn('LiveVideoPlayer autoplay deferred:', err);
                }
              });
          }
        } catch {
          // Handled via UI / onError
        }
      };

      const slowTimer = setTimeout(() => {
        if (cancelled) return;
        const video = internalVideoRef.current;
        if (video && video.readyState >= 2) {
          markReady();
        } else {
          setIsSlowStream(true);
        }
      }, 6500);

      const readinessPoll = setInterval(() => {
        if (checkReadyState()) {
          clearInterval(readinessPoll);
        }
      }, 200);

      const rafId = requestAnimationFrame(() => {
        checkReadyState();
        triggerPlayback();
      });

      return () => {
        cancelled = true;
        clearTimeout(slowTimer);
        clearInterval(readinessPoll);
        cancelAnimationFrame(rafId);
      };
    }, [src, wallpaperId, retryKey, hasError, pausePlayback, markReady, muted]);

    // Handle external pause/resume (e.g. off-screen IntersectionObserver in grid cards)
    useEffect(() => {
      const video = internalVideoRef.current;
      if (!video || !src || hasError) return;
      try {
        if (pausePlayback) {
          if (!video.paused) {
            video.pause();
          }
        } else if (video.paused) {
          const p = video.play();
          if (p && typeof p.catch === 'function') {
            p.catch(() => {});
          }
        }
      } catch {
        // Ignore
      }
    }, [pausePlayback, src, hasError]);

    const handleManualPlay = useCallback(
      (e: React.MouseEvent) => {
        e.stopPropagation();
        const video = internalVideoRef.current;
        if (!video) return;
        try {
          video.defaultMuted = true;
          video.muted = true;
          video.playsInline = true;
          video
            .play()
            .then(() => {
              markReady();
              setIsAutoplayBlocked(false);
              onPlaying?.();
            })
            .catch(() => {});
        } catch {
          // Ignore
        }
      },
      [markReady, onPlaying]
    );

    const handleRetry = useCallback(
      (e: React.MouseEvent) => {
        e.stopPropagation();
        clearFailedUrl(src);
        setHasError(false);
        setIsReady(false);
        setIsStalledWaiting(false);
        setIsAutoplayBlocked(false);
        setIsSlowStream(false);
        setRetryKey((prev) => prev + 1);
      },
      [src]
    );

    const positionClasses =
      indicatorPosition === 'top-left'
        ? 'top-3 left-3'
        : indicatorPosition === 'bottom-center'
        ? 'bottom-2.5 inset-x-2 flex justify-center'
        : 'bottom-3 left-3';

    const resolvedBufferingLabel =
      bufferingText || (lang === 'ar' ? 'جاري التجهيز...' : 'Streaming...');
    const resolvedTapLabel =
      tapToPlayText || (lang === 'ar' ? 'اضغط للتشغيل' : 'Tap to play');
    const resolvedRetryLabel =
      retryText || (lang === 'ar' ? 'إعادة المحاولة' : 'Retry stream');

    if (hasError && fallbackImageSrc) {
      return (
        <div className={containerClassName}>
          <img
            src={fallbackImageSrc}
            alt="Wallpaper preview"
            className={className}
            style={style}
          />
          {showIndicator && (
            <div className={`absolute ${positionClasses} z-20`}>
              <button
                type="button"
                onClick={handleRetry}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/80 hover:bg-black border border-rose-500/40 text-rose-200 font-bold text-[10px] shadow-md cursor-pointer"
              >
                <RotateCcw className="w-3 h-3 text-rose-400" />
                <span>{resolvedRetryLabel}</span>
              </button>
            </div>
          )}
        </div>
      );
    }

    const activeKey = `${wallpaperId || 'media'}-${src}-${retryKey}`;

    return (
      <div className={containerClassName}>
        {/* Smooth background shimmer while initial video frames buffer */}
        {!isReady && !hasError && (
          <div className="absolute inset-0 bg-[#0D0F16]/80 animate-pulse pointer-events-none z-0" />
        )}

        <video
          key={activeKey}
          ref={setVideoRef}
          src={src}
          poster={poster || undefined}
          preload="auto"
          autoPlay
          playsInline
          muted={muted}
          loop={loop}
          onLoadedMetadata={(e) => {
            if (e.currentTarget.readyState >= 2) {
              markReady();
            }
            onLoadedMetadata?.(e);
          }}
          onLoadedData={() => {
            markReady();
          }}
          onCanPlay={() => {
            markReady();
          }}
          onCanPlayThrough={() => {
            markReady();
          }}
          onPlaying={() => {
            markReady();
            setIsAutoplayBlocked(false);
            onPlaying?.();
          }}
          onTimeUpdate={(e) => {
            if (!isReady) {
              markReady();
            }
            if (isStalledWaiting) {
              setIsStalledWaiting(false);
            }
            onTimeUpdate?.(e);
          }}
          onWaiting={() => {
            if (isReady) {
              setIsStalledWaiting(true);
            }
          }}
          onStalled={() => {
            if (!isReady) {
              setIsStalledWaiting(true);
            }
          }}
          onPause={() => {
            onPause?.();
          }}
          onSeeked={onSeeked}
          onError={() => {
            markUrlAsFailed(src);
            setHasError(true);
            setIsReady(false);
            setIsStalledWaiting(false);
            setIsSlowStream(false);
            onError?.();
          }}
          onClick={onClick}
          style={style}
          className={`${className} transition-opacity duration-300 ${
            hideVideoUntilReady && !isReady ? 'opacity-0' : 'opacity-100'
          }`}
        />

        {/* Smooth, non-blocking streaming indicator / tap-to-play / retry */}
        {showIndicator && !hasError && (!isReady || isStalledWaiting || isAutoplayBlocked) && (
          <div className={`absolute ${positionClasses} z-20 pointer-events-auto`}>
            {isAutoplayBlocked ? (
              <button
                type="button"
                onClick={handleManualPlay}
                className={`inline-flex items-center gap-1.5 rounded-full bg-cyan-500 hover:bg-cyan-400 text-black font-bold shadow-lg cursor-pointer ${
                  compactIndicator ? 'px-2.5 py-1 text-[10px]' : 'px-3.5 py-1.5 text-[11px]'
                }`}
              >
                <Play className="w-3 h-3 fill-current" />
                <span>{resolvedTapLabel}</span>
              </button>
            ) : isSlowStream ? (
              <button
                type="button"
                onClick={handleRetry}
                className={`inline-flex items-center gap-1.5 rounded-full bg-cyan-500 hover:bg-cyan-400 text-black font-bold shadow-lg cursor-pointer ${
                  compactIndicator ? 'px-2.5 py-1 text-[10px]' : 'px-3 py-1.5 text-[11px]'
                }`}
              >
                <RotateCcw className="w-3 h-3" />
                <span>{resolvedRetryLabel}</span>
              </button>
            ) : (
              <div
                className={`inline-flex items-center gap-1.5 rounded-full bg-black/70 backdrop-blur-md border border-cyan-500/30 font-semibold text-cyan-200 shadow-md animate-pulse pointer-events-none ${
                  compactIndicator ? 'px-2 py-0.5 text-[9px]' : 'px-3 py-1 text-[11px]'
                }`}
              >
                <span
                  className={`border-2 border-cyan-400/30 border-t-cyan-400 rounded-full animate-spin shrink-0 ${
                    compactIndicator ? 'w-2.5 h-2.5' : 'w-3.5 h-3.5'
                  }`}
                />
                <span>{resolvedBufferingLabel}</span>
              </div>
            )}
          </div>
        )}
      </div>
    );
  }
);

LiveVideoPlayer.displayName = 'LiveVideoPlayer';
