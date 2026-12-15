import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Download, Heart, Play, Smartphone } from 'lucide-react';
import { Wallpaper, Language } from '../types';
import { translations } from '../translations';
import {
  getOptimizedPreviewUrl,
  getCategoryFallback,
  markUrlAsFailed,
  isVideoUrl,
} from '../utils/mediaUtils';
import { safeResolveMediaUrl, getDarkNeonPlaceholder } from '../utils/safeBlobLoader';
import { cleanWallpaperTitle, extractResolutionFromTitle } from '../utils/titleSanitizer';
import { DeskSpaceLogo } from './DeskSpaceLogo';

interface WallpaperCardProps {
  wallpaper: Wallpaper;
  lang: Language;
  isFavorited: boolean;
  onToggleFavorite: (id: string) => void;
  onOpenDownloadModal: (wallpaper: Wallpaper) => void;
  onOpenDetails?: (wallpaper: Wallpaper) => void;
}

const WallpaperCardComponent: React.FC<WallpaperCardProps> = ({
  wallpaper,
  lang,
  isFavorited,
  onToggleFavorite,
  onOpenDownloadModal,
  onOpenDetails,
}) => {
  const cardRef = useRef<HTMLElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const playPromiseRef = useRef<Promise<void> | null>(null);
  const hoverDebounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isMountedRef = useRef<boolean>(true);

  const [imageLoaded, setImageLoaded] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isHoverIntentConfirmed, setIsHoverIntentConfirmed] = useState(false);
  const [isVideoPlaying, setIsVideoPlaying] = useState(false);
  const [isInViewport, setIsInViewport] = useState(false);
  const [videoError, setVideoError] = useState(false);
  const [fallbackLevel, setFallbackLevel] = useState<number>(0);
  const [hasPermanentError, setHasPermanentError] = useState(false);

  const rawTitle = wallpaper.title?.[lang] || wallpaper.title?.en || wallpaper.title?.ar || '4K Wallpaper';
  const currentTitle = cleanWallpaperTitle(rawTitle);
  const t = translations[lang];

  // Clean resolution string without polluting title
  const cleanResolution =
    extractResolutionFromTitle(rawTitle) ||
    (wallpaper.resolution ? wallpaper.resolution.replace(/\s*[xX]\s*/g, '×').trim() : (wallpaper.aspectRatio === '9:16' ? '2160×3840' : '3840×2160'));

  // Support all possible database URL column names (poster_url, thumbnail_url, image_url, preview_url, full_url, file_url, video_url, url)
  const rawPreviewTarget =
    (wallpaper.previewUrl && wallpaper.previewUrl.trim() !== '' ? wallpaper.previewUrl.trim() : '') ||
    (wallpaper.thumbnailUrl && wallpaper.thumbnailUrl.trim() !== '' ? wallpaper.thumbnailUrl.trim() : '') ||
    (wallpaper.posterUrl && wallpaper.posterUrl.trim() !== '' ? wallpaper.posterUrl.trim() : '') ||
    (wallpaper.imageUrl && wallpaper.imageUrl.trim() !== '' ? wallpaper.imageUrl.trim() : '') ||
    (wallpaper.fullUrl && wallpaper.fullUrl.trim() !== '' ? wallpaper.fullUrl.trim() : '') ||
    (wallpaper.fileUrl && wallpaper.fileUrl.trim() !== '' ? wallpaper.fileUrl.trim() : '') ||
    (wallpaper.videoUrl && wallpaper.videoUrl.trim() !== '' ? wallpaper.videoUrl.trim() : '') ||
    (wallpaper.url && wallpaper.url.trim() !== '' ? wallpaper.url.trim() : '');

  const staticPosterCandidate =
    (wallpaper.posterUrl && !isVideoUrl(wallpaper.posterUrl) ? wallpaper.posterUrl.trim() : '') ||
    (wallpaper.thumbnailUrl && !isVideoUrl(wallpaper.thumbnailUrl) ? wallpaper.thumbnailUrl.trim() : '') ||
    (wallpaper.imageUrl && !isVideoUrl(wallpaper.imageUrl) ? wallpaper.imageUrl.trim() : '') ||
    (wallpaper.previewUrl && !isVideoUrl(wallpaper.previewUrl) ? wallpaper.previewUrl.trim() : '') ||
    (wallpaper.fullUrl && !isVideoUrl(wallpaper.fullUrl) ? wallpaper.fullUrl.trim() : '') ||
    (wallpaper.fileUrl && !isVideoUrl(wallpaper.fileUrl) ? wallpaper.fileUrl.trim() : '') ||
    (wallpaper.url && !isVideoUrl(wallpaper.url) ? wallpaper.url.trim() : '');

  const previewIsDirectVideo = Boolean(rawPreviewTarget && isVideoUrl(rawPreviewTarget));

  // Check whether this item has live motion / video capability
  const isLiveMedia = Boolean(
    wallpaper.isLive ||
      previewIsDirectVideo ||
      wallpaper.videoUrl ||
      wallpaper.formatType === 'video' ||
      isVideoUrl(wallpaper.imageUrl) ||
      isVideoUrl(wallpaper.fileUrl) ||
      isVideoUrl(wallpaper.url) ||
      isVideoUrl(wallpaper.fullUrl)
  );

  const safeTags = Array.isArray(wallpaper.tags) ? wallpaper.tags : [];
  const isMobileCard = Boolean(
    wallpaper.deviceFormat === 'mobile' ||
      wallpaper.aspectRatio === '9:16' ||
      wallpaper.isMobile === true ||
      wallpaper.category === 'Mobile' ||
      safeTags.includes('Mobile Live Wallpapers')
  );

  const isVideo = isLiveMedia && !videoError;
  const gridVideoCandidate =
    (previewIsDirectVideo ? rawPreviewTarget : '') ||
    (wallpaper.videoUrl ? wallpaper.videoUrl.trim() : '') ||
    (isVideoUrl(wallpaper.imageUrl) ? wallpaper.imageUrl!.trim() : '') ||
    (isVideoUrl(wallpaper.fileUrl) ? wallpaper.fileUrl!.trim() : '') ||
    (isVideoUrl(wallpaper.fullUrl) ? wallpaper.fullUrl!.trim() : '') ||
    (isVideoUrl(wallpaper.url) ? wallpaper.url.trim() : '') ||
    '';

  const [resolvedVideoSource, setResolvedVideoSource] = useState<string>(gridVideoCandidate);

  // True when a video wallpaper has NO separate static thumbnail/poster image
  const isVideoOnlyCard = Boolean(
    !staticPosterCandidate &&
      isVideo &&
      resolvedVideoSource &&
      resolvedVideoSource.trim() !== ''
  );

  // Lightweight preview URL for images & video posters
  const initialPreviewUrl =
    staticPosterCandidate && staticPosterCandidate.trim() !== ''
      ? getOptimizedPreviewUrl(staticPosterCandidate, 640, wallpaper.category)
      : getCategoryFallback(wallpaper.category);
  const [currentImgSrc, setCurrentImgSrc] = useState<string>(initialPreviewUrl);

  // Asynchronously resolve IndexedDB persistent blobs (e.g., idb://media/:id or stale blob: URLs)
  useEffect(() => {
    let isMounted = true;
    const rawImgTarget = staticPosterCandidate;

    if (!rawImgTarget || rawImgTarget.trim() === '' || rawImgTarget === 'null' || rawImgTarget === 'undefined') {
      const catFallback = getCategoryFallback(wallpaper.category);
      if (catFallback) {
        setCurrentImgSrc(catFallback);
        if (!gridVideoCandidate) {
          setImageLoaded(true);
        }
      } else {
        setHasPermanentError(true);
        setImageLoaded(true);
      }
    } else {
      setCurrentImgSrc(getOptimizedPreviewUrl(rawImgTarget, 640, wallpaper.category));
      setFallbackLevel(0);
      setHasPermanentError(false);
    }

    setVideoError(false);

    if (rawImgTarget && (rawImgTarget.startsWith('idb://') || rawImgTarget.startsWith('blob:'))) {
      safeResolveMediaUrl(wallpaper.id, rawImgTarget, wallpaper.category, currentTitle).then((resolved) => {
        if (isMounted) {
          if (resolved && resolved.trim() !== '') {
            setCurrentImgSrc(resolved);
          } else {
            setCurrentImgSrc(getCategoryFallback(wallpaper.category));
          }
        }
      });
    }

    // Resolve grid video source cleanly
    const rawVideo = gridVideoCandidate;
    if (rawVideo && (rawVideo.startsWith('idb://') || rawVideo.startsWith('blob:'))) {
      safeResolveMediaUrl(wallpaper.id, rawVideo, wallpaper.category, currentTitle).then((resolved) => {
        if (isMounted) {
          setResolvedVideoSource(resolved || '');
        }
      });
    } else {
      setResolvedVideoSource(rawVideo || '');
    }

    return () => {
      isMounted = false;
      if (videoRef.current) {
        try {
          videoRef.current.pause();
          videoRef.current.removeAttribute('src');
          videoRef.current.load();
        } catch {
          // Ignore
        }
      }
    };
  }, [
    wallpaper.id,
    wallpaper.url,
    wallpaper.imageUrl,
    wallpaper.fileUrl,
    wallpaper.previewUrl,
    wallpaper.fullUrl,
    wallpaper.videoUrl,
    wallpaper.posterUrl,
    wallpaper.thumbnailUrl,
    wallpaper.category,
    staticPosterCandidate,
    gridVideoCandidate,
    currentTitle,
  ]);

  // Ensure cached browser images render immediately without remaining hidden behind opacity-0
  useEffect(() => {
    const imgEl = imgRef.current;
    if (imgEl && imgEl.complete && imgEl.naturalWidth > 0) {
      setImageLoaded(true);
    }
  }, [currentImgSrc]);

  // Component lifecycle: ensure cleanup of timers and media decoding buffers on unmount
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (hoverDebounceTimerRef.current) {
        clearTimeout(hoverDebounceTimerRef.current);
        hoverDebounceTimerRef.current = null;
      }
      if (videoRef.current) {
        try {
          videoRef.current.pause();
          videoRef.current.removeAttribute('src');
          videoRef.current.load();
        } catch {
          // Ignore
        }
      }
    };
  }, []);

  // Strict IntersectionObserver: ensures off-screen elements cancel hover/pause playback to protect GPU/CPU
  useEffect(() => {
    const el = cardRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const inView = entry.isIntersecting;
          setIsInViewport(inView);
          if (!inView) {
            if (hoverDebounceTimerRef.current) {
              clearTimeout(hoverDebounceTimerRef.current);
              hoverDebounceTimerRef.current = null;
            }
            setIsHoverIntentConfirmed(false);
            setIsVideoPlaying(false);
            if (videoRef.current) {
              try {
                videoRef.current.pause();
                if (!isVideoOnlyCard) {
                  videoRef.current.currentTime = 0;
                  videoRef.current.removeAttribute('src');
                  videoRef.current.load();
                } else {
                  videoRef.current.currentTime = 0.08;
                }
              } catch {
                // Ignore
              }
            }
          }
        });
      },
      { rootMargin: '120px', threshold: 0.1 }
    );

    observer.observe(el);
    return () => {
      observer.disconnect();
    };
  }, [isVideoOnlyCard]);

  // 1. Strict Debounce (150ms) on mouse enter so video previews never fire when cursor glides across cards
  const handleMouseEnter = useCallback(() => {
    setIsHovered(true);

    if (hoverDebounceTimerRef.current) {
      clearTimeout(hoverDebounceTimerRef.current);
      hoverDebounceTimerRef.current = null;
    }

    if (!isVideo || !isInViewport || videoError) return;

    hoverDebounceTimerRef.current = setTimeout(() => {
      if (isMountedRef.current && isInViewport) {
        setIsHoverIntentConfirmed(true);
      }
    }, 150);
  }, [isVideo, isInViewport, videoError]);

  // 2. Hardware Acceleration & Resource Cleanup on mouse leave
  // Keep video-only cards paused cleanly on their first frame; release src completely on poster-backed cards
  const releaseHoverVideo = useCallback(() => {
    if (hoverDebounceTimerRef.current) {
      clearTimeout(hoverDebounceTimerRef.current);
      hoverDebounceTimerRef.current = null;
    }

    setIsHovered(false);
    setIsHoverIntentConfirmed(false);
    setIsVideoPlaying(false);

    const video = videoRef.current;
    if (video) {
      const releaseMediaBuffers = () => {
        try {
          video.pause();
          if (isVideoOnlyCard) {
            video.currentTime = video.duration && video.duration > 0.12 ? 0.08 : 0;
          } else {
            video.currentTime = 0;
            video.removeAttribute('src');
            video.load();
          }
        } catch {
          // Ignore
        }
      };

      if (playPromiseRef.current) {
        playPromiseRef.current.then(releaseMediaBuffers).catch(releaseMediaBuffers);
        playPromiseRef.current = null;
      } else {
        releaseMediaBuffers();
      }
    }
  }, [isVideoOnlyCard]);

  const handleMouseLeave = useCallback(() => {
    releaseHoverVideo();
  }, [releaseHoverVideo]);

  // Never auto-load dozens of heavy streams in the main grid when a static poster exists;
  // only stream on confirmed hover. For video-only cards (no poster), render paused on first frame.
  const shouldRenderHoverVideo = Boolean(
    !isVideoOnlyCard &&
      isVideo &&
      resolvedVideoSource &&
      resolvedVideoSource.trim() !== '' &&
      !videoError &&
      isHoverIntentConfirmed &&
      isInViewport
  );

  // Playback handler triggered strictly on confirmed 150ms hover inside viewport
  useEffect(() => {
    if (!isHoverIntentConfirmed || !isInViewport || !isVideo || videoError) return;

    const video = videoRef.current;
    if (video) {
      try {
        if (!isVideoOnlyCard) {
          video.load();
        }
        playPromiseRef.current = video.play().catch((err) => {
          if (err?.name !== 'AbortError') {
            console.warn('Grid hover preview play deferred:', err);
          }
        });
      } catch {
        // Ignore
      }
    }
  }, [isHoverIntentConfirmed, isInViewport, isVideo, isVideoOnlyCard, videoError]);

  // Image Fallback error handler: Transitions gracefully to Category Fallback, then Dark Neon,
  // and finally to the sleek branded DeskSpace4K Fallback Placeholder UI (never a broken box or empty card)
  const handleImageError = useCallback(() => {
    markUrlAsFailed(currentImgSrc);
    if (fallbackLevel === 0) {
      setFallbackLevel(1);
      const catFallback = getCategoryFallback(wallpaper.category);
      if (catFallback && catFallback !== currentImgSrc) {
        setCurrentImgSrc(catFallback);
        return;
      }
    }
    
    if (fallbackLevel === 1) {
      setFallbackLevel(2);
      const neonPlaceholder = getDarkNeonPlaceholder(currentTitle, wallpaper.category);
      if (neonPlaceholder && neonPlaceholder !== currentImgSrc) {
        setCurrentImgSrc(neonPlaceholder);
        return;
      }
    }

    // Permanent fallback: activate sleek branded UI card
    setHasPermanentError(true);
    setImageLoaded(true);
  }, [fallbackLevel, wallpaper.category, currentTitle, currentImgSrc]);

  // Navigation click: immediately stop any hover stream so preview modal gets full bandwidth
  const handleCardClick = () => {
    releaseHoverVideo();
    if (onOpenDetails) {
      onOpenDetails(wallpaper);
    } else {
      onOpenDownloadModal(wallpaper);
    }
  };

  return (
    <article
      ref={cardRef}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      style={{ transform: 'translateZ(0)', willChange: 'transform' }}
      className="group relative rounded-xl sm:rounded-2xl bg-[#16171E] border border-[#242634] hover:border-cyan-500/40 shadow-xl overflow-hidden transition-all duration-300 flex flex-col justify-between transform-gpu will-change-transform [backface-visibility:hidden] [transform:translateZ(0)]"
    >
      {/* 1. Media Container: Responsive 16:9 for desktop and 9:16 portrait for mobile */}
      <div
        style={{ transform: 'translateZ(0)', willChange: 'transform' }}
        className={`relative ${isMobileCard ? 'aspect-[9/16]' : 'aspect-video'} w-full overflow-hidden bg-[#0D0E13] cursor-pointer select-none transform-gpu will-change-transform [transform:translateZ(0)]`}
        onClick={handleCardClick}
      >
        {/* Skeleton pulse indicator while image or first video frame is loading */}
        {!imageLoaded && !hasPermanentError && (
          <div className="absolute inset-0 bg-[#12131A] animate-pulse flex items-center justify-center z-0">
            <span className="text-[9px] sm:text-[11px] text-neutral-600 font-mono tracking-wider">
              {isMobileCard ? '9:16 VERTICAL' : '4K ULTRA HD'}
            </span>
          </div>
        )}

        {/* Mobile Format indicator badge */}
        {isMobileCard && (
          <div className="absolute top-2 left-2 sm:top-2.5 sm:left-2.5 px-1.5 py-0.5 rounded-md bg-black/75 backdrop-blur-md border border-fuchsia-500/30 text-[9px] sm:text-[10px] font-semibold text-fuchsia-300 flex items-center gap-1 z-10 pointer-events-none">
            <Smartphone className="w-2.5 h-2.5 text-fuchsia-400" />
            <span className="font-mono text-[8px] sm:text-[9px]">9:16</span>
          </div>
        )}

        {/* Video-only wallpaper (no static poster image): Lightweight metadata-only first frame paused cleanly */}
        {isVideoOnlyCard ? (
          <video
            key={`${wallpaper.id}-frame`}
            ref={videoRef}
            src={resolvedVideoSource}
            preload="metadata"
            muted
            loop
            playsInline
            onLoadedMetadata={(e) => {
              const vid = e.currentTarget;
              if (!isHoverIntentConfirmed) {
                try {
                  vid.pause();
                  if (!vid.duration || vid.duration > 0.12) {
                    vid.currentTime = 0.08;
                  }
                } catch {
                  // Ignore seek restriction
                }
              }
              setImageLoaded(true);
            }}
            onLoadedData={() => setImageLoaded(true)}
            onSeeked={() => setImageLoaded(true)}
            onPlaying={() => setIsVideoPlaying(true)}
            onPause={() => setIsVideoPlaying(false)}
            onError={() => {
              console.warn(`Video-only card failed for ${wallpaper.id}, falling back cleanly to poster.`);
              setVideoError(true);
              setIsHoverIntentConfirmed(false);
              setIsVideoPlaying(false);
              setImageLoaded(true);
            }}
            style={{ transform: 'translateZ(0)', willChange: 'transform' }}
            className={`w-full h-full object-cover transition-all duration-500 group-hover:scale-105 transform-gpu will-change-transform [transform:translateZ(0)] ${
              imageLoaded ? 'opacity-100' : 'opacity-0'
            }`}
          />
        ) : hasPermanentError || !currentImgSrc || currentImgSrc.trim() === '' ? (
          /* Fallback Placeholder UI: Rendered whenever an image fails or media is missing */
          <div className="absolute inset-0 w-full h-full bg-gradient-to-br from-[#0B0C12] via-[#121422] to-[#07080D] flex flex-col items-center justify-center p-3 sm:p-4 text-center select-none border border-cyan-500/20 transform-gpu will-change-transform [transform:translateZ(0)]">
            {/* Ambient glowing radial effect */}
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(6,182,212,0.14),transparent_70%)] pointer-events-none" />

            <div className="relative z-10 flex flex-col items-center gap-1.5 sm:gap-2">
              <div className="p-1 sm:p-1.5 rounded-xl sm:rounded-2xl bg-[#0D0F18] border border-cyan-500/35 shadow-lg shadow-cyan-500/10">
                <DeskSpaceLogo size={isMobileCard ? 28 : 34} showText={false} />
              </div>

              <div className="px-1 sm:px-2 max-w-full">
                <div className="text-[9px] sm:text-[10px] font-mono font-black tracking-widest text-cyan-400 uppercase">
                  DESKSPACE4K
                </div>
                <h4 className="text-[11px] sm:text-xs font-bold text-white line-clamp-1 max-w-[180px] sm:max-w-[210px] mt-0.5" title={currentTitle}>
                  {currentTitle}
                </h4>
                <div className="text-[9px] sm:text-[10px] text-neutral-400 font-mono mt-0.5 truncate">
                  {cleanResolution} · {wallpaper.category}
                </div>
              </div>

              <div className="px-2 py-0.5 rounded-full bg-cyan-500/10 border border-cyan-500/25 text-[8px] sm:text-[9px] font-mono text-cyan-300">
                {lang === 'ar' ? 'معاينة 4K رقمية' : '4K Master'}
              </div>
            </div>
          </div>
        ) : (
          /* High-Resolution Static 4K Poster */
          <img
            ref={imgRef}
            src={currentImgSrc || getCategoryFallback(wallpaper.category)}
            alt={`${currentTitle} - 4K Ultra HD Desktop Wallpaper (${wallpaper.resolution || '3840×2160'}) - ${wallpaper.category}`}
            loading="lazy"
            decoding="async"
            width={wallpaper.width || 3840}
            height={wallpaper.height || 2160}
            referrerPolicy="no-referrer"
            onLoad={() => setImageLoaded(true)}
            onError={handleImageError}
            style={{ transform: 'translateZ(0)', willChange: 'transform' }}
            className={`w-full h-full object-cover transition-all duration-500 group-hover:scale-105 transform-gpu will-change-transform [transform:translateZ(0)] ${
              imageLoaded ? 'opacity-100' : 'opacity-0'
            }`}
          />
        )}

        {/* Poster-backed Live Hover Video Player: Strictly loads on active hover with preload="none" */}
        {shouldRenderHoverVideo && (
          <video
            key={`${wallpaper.id}-hover`}
            ref={videoRef}
            src={resolvedVideoSource}
            poster={staticPosterCandidate || undefined}
            loop
            muted
            playsInline
            preload="none"
            autoPlay
            onCanPlay={() => setImageLoaded(true)}
            onPlaying={() => setIsVideoPlaying(true)}
            onError={() => {
              console.warn(`Live hover preview failed for ${wallpaper.id}, falling back cleanly to poster.`);
              setVideoError(true);
              setIsHoverIntentConfirmed(false);
              setIsVideoPlaying(false);
            }}
            style={{ transform: 'translateZ(0)', willChange: 'transform' }}
            className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-300 transform-gpu will-change-transform [transform:translateZ(0)] ${
              isVideoPlaying ? 'opacity-100' : 'opacity-0'
            }`}
          />
        )}

        {/* Clean Live / 4K indicator pill on animated wallpapers */}
        {isLiveMedia && !isVideoPlaying && (
          <div className="absolute bottom-2 right-2 sm:bottom-2.5 sm:right-2.5 px-2 py-0.5 rounded-md bg-black/75 backdrop-blur-md border border-rose-500/35 text-[9px] sm:text-[10px] font-bold text-neutral-100 flex items-center gap-1 opacity-95 group-hover:opacity-100 transition-opacity pointer-events-none z-10">
            <Play className="w-2.5 h-2.5 fill-rose-400 text-rose-400" />
            <span className="font-mono text-[8px] sm:text-[9px] tracking-tight">
              {lang === 'ar' ? 'حي · 4K' : 'Live / 4K'}
            </span>
          </div>
        )}
      </div>

      {/* 2. Card Info & Actions: Clean metadata positioned OUTSIDE the artwork */}
      <div className="p-2.5 sm:p-4 flex flex-col justify-between flex-1 bg-[#16171E]">
        <div>
          {/* Title & Live / Mobile indicators */}
          <div className="flex items-start justify-between gap-1.5 sm:gap-2">
            <h3
              onClick={handleCardClick}
              className="text-xs sm:text-sm font-bold text-white group-hover:text-cyan-300 transition-colors cursor-pointer truncate flex-1 min-w-0"
              title={currentTitle}
            >
              {currentTitle}
            </h3>

            <div className="flex items-center gap-1 shrink-0">
              {isMobileCard && (
                <span className="inline-flex items-center gap-0.5 sm:gap-1 px-1 sm:px-1.5 py-0.5 rounded-md text-[9px] sm:text-[10px] font-bold bg-fuchsia-500/15 text-fuchsia-300 border border-fuchsia-500/30">
                  <Smartphone className="w-2.5 h-2.5" />
                  <span className="hidden sm:inline">9:16</span>
                </span>
              )}
              {(wallpaper.isLive || isLiveMedia) && (
                <span className="inline-flex items-center gap-0.5 sm:gap-1 px-1 sm:px-1.5 py-0.5 rounded-md text-[9px] sm:text-[10px] font-bold bg-rose-500/15 text-rose-400 border border-rose-500/30">
                  <Play className="w-2.5 h-2.5 fill-current" />
                  <span className="text-[8px] sm:text-[9px]">{lang === 'ar' ? 'حي 4K' : 'Live / 4K'}</span>
                </span>
              )}
            </div>
          </div>

          {/* Clean metadata (Resolution, Category, Downloads, File Size) */}
          <div className="flex flex-wrap items-center gap-1 sm:gap-1.5 text-[10px] sm:text-[11px] text-neutral-400 mt-1.5 sm:mt-2 font-normal leading-tight">
            <span className="font-mono text-cyan-400 font-semibold">{cleanResolution}</span>
            <span aria-hidden="true" className="text-neutral-600">·</span>
            <span className="truncate max-w-[80px] sm:max-w-none">{t.categories[wallpaper.category] || wallpaper.category}</span>
            <span aria-hidden="true" className="text-neutral-600 hidden sm:inline">·</span>
            <span className="font-mono tabular-nums hidden sm:inline">
              {(Number(wallpaper.downloads) || 0).toLocaleString()} {t.downloadsCount}
            </span>
          </div>
        </div>

        {/* Action Row: Primary 4K / Mobile Download button & Favorite heart button */}
        <div className="mt-2.5 sm:mt-4 pt-2 sm:pt-3 border-t border-[#222432] flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => {
              releaseHoverVideo();
              onOpenDownloadModal(wallpaper);
            }}
            className={`flex-1 flex items-center justify-center gap-1.5 sm:gap-2 min-h-[42px] sm:min-h-[44px] py-2 px-2 sm:px-3.5 rounded-xl text-[11px] sm:text-xs font-bold transition-all shadow-sm cursor-pointer touch-manipulation active:scale-[0.98] ${
              isMobileCard
                ? 'bg-gradient-to-r from-emerald-500/20 via-cyan-500/20 to-blue-500/20 hover:from-emerald-500 hover:to-cyan-500 text-emerald-300 hover:text-black border border-emerald-500/30'
                : 'bg-[#20222D] hover:bg-gradient-to-r hover:from-cyan-500 hover:to-blue-600 text-neutral-200 hover:text-black border border-[#2B2F40] hover:border-transparent'
            }`}
          >
            {isMobileCard ? (
              <Smartphone className="w-3.5 h-3.5 shrink-0 text-emerald-400 group-hover:text-black" />
            ) : (
              <Download className="w-3.5 h-3.5 stroke-[2.5] shrink-0" />
            )}
            <span className="truncate">
              {isMobileCard ? (lang === 'ar' ? 'تحميل للهاتف (حلقة 9:16)' : 'Get Mobile Live') : t.download4K}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onToggleFavorite(wallpaper.id)}
            className={`min-h-[42px] min-w-[42px] sm:min-h-[44px] sm:min-w-[44px] p-2 rounded-xl transition-all border cursor-pointer shrink-0 flex items-center justify-center touch-manipulation active:scale-[0.98] ${
              isFavorited
                ? 'bg-rose-500/20 border-rose-500/50 text-rose-400'
                : 'bg-[#20222D] hover:bg-[#282B38] border-[#2B2F40] text-neutral-400 hover:text-white'
            }`}
            title={isFavorited ? t.removeFromFavorites : t.addToFavorites}
            aria-label={isFavorited ? t.removeFromFavorites : t.addToFavorites}
          >
            <Heart className={`w-4 h-4 ${isFavorited ? 'fill-current' : ''}`} />
          </button>
        </div>
      </div>
    </article>
  );
};

export const WallpaperCard = React.memo(
  WallpaperCardComponent,
  (prev, next) =>
    prev.wallpaper.id === next.wallpaper.id &&
    prev.wallpaper.url === next.wallpaper.url &&
    prev.wallpaper.previewUrl === next.wallpaper.previewUrl &&
    prev.wallpaper.fullUrl === next.wallpaper.fullUrl &&
    prev.wallpaper.videoUrl === next.wallpaper.videoUrl &&
    prev.wallpaper.posterUrl === next.wallpaper.posterUrl &&
    prev.wallpaper.thumbnailUrl === next.wallpaper.thumbnailUrl &&
    prev.wallpaper.downloads === next.wallpaper.downloads &&
    prev.wallpaper.favorites === next.wallpaper.favorites &&
    prev.isFavorited === next.isFavorited &&
    prev.lang === next.lang
);
