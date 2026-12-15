import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Sparkles,
  Flame,
  Clock,
  Heart,
  BookOpen,
  ArrowRight,
  ArrowLeft,
  Smartphone,
  ChevronDown,
  Film,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { WallpaperCard } from './components/WallpaperCard';
import { WallpaperDetailsPage } from './components/WallpaperDetailsPage';
import { DownloadModal } from './components/DownloadModal';
import { Pagination } from './components/Pagination';
import { AuthModal } from './components/AuthModal';
import { UserProfileModal } from './components/UserProfileModal';
import { LegalPage } from './components/LegalPage';
// Lazy load SecretAdminModal to guarantee ZERO bundle overhead for public visitors
const SecretAdminModal = React.lazy(() =>
  import('./components/SecretAdminModal').then((m) => ({ default: m.SecretAdminModal }))
);
import { Footer } from './components/Footer';
import { BlogSection } from './components/BlogSection';
import { MobileLiveSection } from './components/MobileLiveSection';
import { EmptyState } from './components/EmptyState';
import { Wallpaper, Category, Language, User, BlogPost, LegalPageType } from './types';
import { translations } from './translations';
import { INITIAL_WALLPAPERS } from './data/initialWallpapers';
import { ErrorBoundary } from './components/ErrorBoundary';
import {
  STORAGE_KEYS,
  safeLoadBlogPosts,
  safeSaveBlogPosts,
  loadCustomBlogPostsFromIndexedDB,
  getDeletedBlogPostIds,
  permanentlyDeleteBlogPostFromIndexedDB,
  matchesIdOrSlug,
} from './utils/storageManager';
import {
  saveGalleryNavigationState,
  getGalleryNavigationState,
  restoreGalleryScroll,
} from './utils/navigationState';
import { DEFAULT_FALLBACK_IMAGE } from './utils/mediaUtils';
import { SEOManager } from './utils/seo';
import { isSupabaseConfigured } from './lib/supabase';
import {
  fetchWallpapersBatchFromSupabase,
  WALLPAPERS_BATCH_SIZE,
  syncWallpaperStats,
} from './lib/wallpapersService';

export default function App() {
  const location = useLocation();
  const navigate = useNavigate();

  // 1. Core State
  const [lang, setLang] = useState<Language>(() => {
    try {
      return (localStorage.getItem(STORAGE_KEYS.LANG) as Language) || 'en';
    } catch {
      return 'en';
    }
  });

  const [wallpapers, setWallpapers] = useState<Wallpaper[]>(() => INITIAL_WALLPAPERS);

  const [blogPosts, setBlogPosts] = useState<BlogPost[]>(() => {
    return safeLoadBlogPosts();
  });

  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.USER);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [guestFavorites, setGuestFavorites] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.GUEST_FAVORITES);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // 2. Hydrate wallpapers strictly from Supabase public.wallpapers & blog posts from storage
  const isBlogHydratedRef = React.useRef(false);

  const [wallpapersLoading, setWallpapersLoading] = useState<boolean>(true);
  const [loadingMoreDesktop, setLoadingMoreDesktop] = useState<boolean>(false);
  const [wallpapersError, setWallpapersError] = useState<string | null>(null);
  const [desktopTotalCount, setDesktopTotalCount] = useState<number>(0);
  const [desktopHasMore, setDesktopHasMore] = useState<boolean>(false);
  const [desktopLoadedThroughPage, setDesktopLoadedThroughPage] = useState<number>(1);

  useEffect(() => {
    let isMounted = true;

    // Hydrate Custom Blog Posts (Data Safety Protocol)
    loadCustomBlogPostsFromIndexedDB()
      .then((customPosts) => {
        if (!isMounted) return;
        isBlogHydratedRef.current = true;
        const deletedIds = getDeletedBlogPostIds();

        setBlogPosts((prev) => {
          const prevClean = prev.filter((p) => !deletedIds.has(p.id));
          if (!customPosts || customPosts.length === 0) return prevClean;

          const filteredCustom = customPosts.filter((p) => !deletedIds.has(p.id));
          const customMap = new Map(filteredCustom.map((item) => [item.id, item]));
          let hasChanges = prevClean.length !== prev.length;

          const updated = prevClean.map((item) => {
            const fromDb = customMap.get(item.id);
            if (fromDb) {
              hasChanges = true;
              return {
                ...item,
                ...fromDb,
              };
            }
            return item;
          });

          const existingIds = new Set(prevClean.map((p) => p.id));
          const missingFromPrev = filteredCustom.filter((p) => !existingIds.has(p.id));
          if (missingFromPrev.length > 0) hasChanges = true;

          if (!hasChanges) return prevClean;
          return [...missingFromPrev, ...updated];
        });
      })
      .catch(() => {
        if (isMounted) isBlogHydratedRef.current = true;
      });

    return () => {
      isMounted = false;
    };
  }, []);

  // Helper to strictly identify Mobile 9:16 Wallpapers
  const isMobileWallpaper = (w: Wallpaper): boolean => {
    const safeTags = Array.isArray(w?.tags) ? w.tags : [];
    return Boolean(
      w.deviceFormat === 'mobile' ||
      w.aspectRatio === '9:16' ||
      w.isMobile === true ||
      w.category === 'Mobile' ||
      (w.width && w.height && w.height > w.width) ||
      safeTags.some((t) => {
        const lower = String(t || '').toLowerCase();
        return (
          lower.includes('mobile live') ||
          lower.includes('9:16') ||
          lower === 'vertical' ||
          lower === 'mobile' ||
          lower === 'smartphone'
        );
      })
    );
  };

  // 3. Navigation & Filtering State
  const [selectedCategory, setSelectedCategory] = useState<Category | 'All' | 'Live' | 'MobileLive' | 'Blog'>(() => {
    if (typeof window !== 'undefined') {
      const path = window.location.pathname.toLowerCase();
      if (path.startsWith('/blog') || path.startsWith('/journal')) return 'Blog';
      if (path.startsWith('/mobile') || path.startsWith('/mobile-live')) return 'MobileLive';
      const saved = getGalleryNavigationState();
      if (saved && saved.category && (path === '' || path === '/')) {
        return saved.category;
      }
    }
    return 'All';
  });
  const [searchQuery, setSearchQuery] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      const path = window.location.pathname.toLowerCase();
      const saved = getGalleryNavigationState();
      if (saved && saved.searchQuery && (path === '' || path === '/')) {
        return saved.searchQuery;
      }
    }
    return '';
  });
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState<string>(searchQuery);
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchQuery(searchQuery);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);
  const [sortBy, setSortBy] = useState<'latest' | 'popular' | 'favorites'>(() => {
    if (typeof window !== 'undefined') {
      const saved = getGalleryNavigationState();
      if (saved && saved.sortBy) {
        return saved.sortBy;
      }
    }
    return 'popular';
  });

  // Direct check for /secret-admin path or hash on initial load
  const isDirectSecretAdmin = () => {
    if (typeof window === 'undefined') return false;
    const rawPath = (window.location.pathname || '').toLowerCase();
    const cleanPath = rawPath.replace(/\/+$/, '');
    const hash = (window.location.hash || '').toLowerCase();
    return (
      cleanPath === '/secret-admin' ||
      cleanPath.endsWith('/secret-admin') ||
      hash === '#secret-admin' ||
      hash === '#/secret-admin' ||
      hash.includes('secret-admin')
    );
  };

  // 4. Modals State
  const [downloadModalWallpaper, setDownloadModalWallpaper] = useState<Wallpaper | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isAdminModalOpen, setIsAdminModalOpen] = useState<boolean>(isDirectSecretAdmin);

  // 5. Route Detection: Legal Policy Pages, Journal/Blog Index & Articles, and /wallpaper/:id
  const normalizedPath = (location.pathname || '/').toLowerCase().replace(/\/+$/, '') || '/';

  const activeLegalPage: LegalPageType | null = useMemo(() => {
    switch (normalizedPath) {
      case '/privacy-policy':
        return 'privacy';
      case '/terms':
        return 'terms';
      case '/about':
        return 'about';
      case '/contact':
        return 'contact';
      case '/dmca':
        return 'dmca';
      default:
        return null;
    }
  }, [normalizedPath]);

  const journalMatch = location.pathname.match(/^\/(?:journal|blog)\/([^/?#]+)/i);
  const activeArticleSlug = journalMatch ? decodeURIComponent(journalMatch[1]) : null;
  const isJournalRoute =
    normalizedPath === '/journal' ||
    normalizedPath === '/blog' ||
    Boolean(activeArticleSlug);

  const wallpaperMatch = location.pathname.match(/^\/wallpaper\/([^/?#]+)/i);
  const activeWallpaperId = wallpaperMatch ? decodeURIComponent(wallpaperMatch[1]) : null;
  const activeWallpaper = useMemo(() => {
    if (!activeWallpaperId) return null;
    return wallpapers.find((w) => matchesIdOrSlug(w, activeWallpaperId)) || null;
  }, [activeWallpaperId, wallpapers]);

  // Sync Language, Direction, and Dynamic SEO Meta Tags for Search Engines
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.LANG, lang);
    } catch {
      // ignore storage errors in restricted environments
    }
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';

    // Individual pages that own their dedicated structured SEO
    if (activeWallpaperId) {
      if (activeWallpaper) {
        SEOManager.updateWallpaperSEO(activeWallpaper, lang);
      }
      return;
    }

    if (activeLegalPage || activeArticleSlug) {
      return;
    }

    if (selectedCategory === 'Blog' || isJournalRoute) {
      const pageTitle =
        lang === 'ar'
          ? 'المدونة التقنية · هندسة شاشات 4K و OLED · DeskSpace4K'
          : 'DeskSpace Journal · 4K & OLED Display Optics · DeskSpace4K';
      const pageDesc =
        lang === 'ar'
          ? 'مقالات وأدلة تقنية متقدمة حول شاشات 4K و OLED، الترددات العالية، ومعايرة الألوان، ونسب العرض.'
          : 'Deep-dive editorial articles on 4K display calibration, OLED contrast, aspect ratios, canvas cropping, and live wallpaper performance.';
      SEOManager.updateRouteSEO({
        title: pageTitle,
        description: pageDesc,
        path: normalizedPath === '/blog' ? '/blog' : '/journal',
        lang,
      });
      return;
    }

    if (selectedCategory === 'MobileLive' || normalizedPath === '/mobile' || normalizedPath === '/mobile-live') {
      const pageTitle =
        lang === 'ar'
          ? 'خلفيات هاتف حية 4K رأسية (9:16) · DeskSpace4K'
          : 'Mobile Live Wallpapers 4K Vertical (9:16) · DeskSpace4K';
      const pageDesc =
        lang === 'ar'
          ? 'حمل أفضل خلفيات الهواتف الذكية الحية الرأسية بدقة 4K و FHD (9:16) بمعدل 60 إطاراً في الثانية مجاناً على DeskSpace4K.'
          : 'Download ultra-smooth 60 FPS 9:16 portrait 4K & FHD Mobile Live Wallpapers for iPhone and Android on DeskSpace4K.';
      SEOManager.updateRouteSEO({
        title: pageTitle,
        description: pageDesc,
        path: normalizedPath === '/mobile' ? '/mobile' : '/mobile-live',
        lang,
      });
      return;
    }

    const baseTitle =
      lang === 'ar'
        ? 'DeskSpace4K - خلفيات 4K مجانية وخلفيات حية متحركة'
        : 'DeskSpace4K - Free 4K Wallpapers & Live Wallpapers';
    const categoryText = selectedCategory === 'All' ? '' : ` · ${selectedCategory}`;
    const pageTitle = `${baseTitle}${categoryText}`;
    const pageDesc =
      lang === 'ar'
        ? 'حمل مجاناً خلفيات سطح المكتب بدقة 4K وخلفيات Ultra HD وخلفيات متحركة حية للكمبيوتر والهاتف على DeskSpace4K.'
        : 'Download free 4K desktop wallpapers, Ultra HD backgrounds, and live motion wallpapers for PC and mobile on DeskSpace4K.';

    SEOManager.updateRouteSEO({
      title: pageTitle,
      description: pageDesc,
      path: '/',
      lang,
    });
  }, [
    lang,
    selectedCategory,
    activeWallpaperId,
    activeWallpaper,
    activeLegalPage,
    activeArticleSlug,
    isJournalRoute,
    normalizedPath,
  ]);

  // Sync User to LocalStorage
  useEffect(() => {
    try {
      if (currentUser) {
        localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(currentUser));
      } else {
        localStorage.removeItem(STORAGE_KEYS.USER);
      }
    } catch (e) {
      console.warn('Storage quota exceeded while syncing user', e);
    }
  }, [currentUser]);

  // Sync Guest Favorites
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.GUEST_FAVORITES, JSON.stringify(guestFavorites));
    } catch (e) {
      console.warn('Storage quota exceeded while syncing guest favorites', e);
    }
  }, [guestFavorites]);

  // Sync Blog Posts safely to Storage (Guarded against pre-hydration overwriting)
  useEffect(() => {
    if (!isBlogHydratedRef.current) return;
    safeSaveBlogPosts(blogPosts);
  }, [blogPosts]);

  // 6. Client-side Routing & Secret Admin Access Mechanism
  useEffect(() => {
    const rawPath = (location.pathname || window.location.pathname || '').toLowerCase();
    const cleanPath = rawPath.replace(/\/+$/, '');
    const hash = (location.hash || window.location.hash || '').toLowerCase();

    // Check if user is navigating directly to secret-admin route or hash
    const isSecretRoute =
      cleanPath === '/secret-admin' ||
      cleanPath.endsWith('/secret-admin') ||
      hash === '#secret-admin' ||
      hash === '#/secret-admin' ||
      hash.includes('secret-admin');

    if (isSecretRoute) {
      setIsAdminModalOpen((prev) => (prev ? prev : true));
    }

    // Sync /journal, /blog and /mobile paths with selectedCategory
    if (cleanPath === '/journal' || cleanPath.startsWith('/journal/') || cleanPath === '/blog' || cleanPath.startsWith('/blog/')) {
      setSelectedCategory((prev) => (prev === 'Blog' ? prev : 'Blog'));
    } else if (cleanPath === '/mobile' || cleanPath === '/mobile-live') {
      setSelectedCategory((prev) => (prev === 'MobileLive' ? prev : 'MobileLive'));
    } else if (
      cleanPath === '/privacy-policy' ||
      cleanPath === '/terms' ||
      cleanPath === '/about' ||
      cleanPath === '/contact' ||
      cleanPath === '/dmca'
    ) {
      setSelectedCategory((prev) => (prev === 'Blog' || prev === 'MobileLive' ? 'All' : prev));
    } else if (cleanPath === '' || cleanPath === '/') {
      setSelectedCategory((prev) => (prev === 'Blog' || prev === 'MobileLive' ? 'All' : prev));
    }
  }, [location.pathname, location.hash]);

  // Fallback Catch-all Route: Redirect unknown routes cleanly to / to prevent blank or 404 screens
  useEffect(() => {
    const raw = (location.pathname || '').toLowerCase().replace(/\/+$/, '');
    const isKnownStatic =
      raw === '' ||
      raw === '/' ||
      raw === '/blog' ||
      raw === '/journal' ||
      raw === '/mobile' ||
      raw === '/mobile-live' ||
      raw === '/secret-admin' ||
      raw === '/privacy-policy' ||
      raw === '/terms' ||
      raw === '/about' ||
      raw === '/contact' ||
      raw === '/dmca';
    const isKnownPrefix =
      raw.startsWith('/wallpaper/') ||
      raw.startsWith('/journal/') ||
      raw.startsWith('/blog/');

    if (!isKnownStatic && !isKnownPrefix) {
      navigate('/', { replace: true });
    }
  }, [location.pathname, navigate]);

  // Fallback popstate and hashchange listeners for native browser back/forward buttons
  useEffect(() => {
    const handleNativeRouteSync = () => {
      const rawPath = window.location.pathname.toLowerCase();
      const cleanPath = rawPath.replace(/\/+$/, '');
      const hash = window.location.hash.toLowerCase();

      if (
        cleanPath === '/secret-admin' ||
        cleanPath.endsWith('/secret-admin') ||
        hash === '#secret-admin' ||
        hash === '#/secret-admin' ||
        hash.includes('secret-admin')
      ) {
        setIsAdminModalOpen((prev) => (prev ? prev : true));
      } else if (cleanPath === '/journal' || cleanPath.startsWith('/journal/') || cleanPath === '/blog' || cleanPath.startsWith('/blog/')) {
        setSelectedCategory('Blog');
      } else if (cleanPath === '/mobile' || cleanPath === '/mobile-live') {
        setSelectedCategory('MobileLive');
      } else if (cleanPath === '' || cleanPath === '/') {
        setSelectedCategory((prev) => (prev === 'MobileLive' || prev === 'Blog' ? 'All' : prev));
      }
    };

    window.addEventListener('hashchange', handleNativeRouteSync);
    window.addEventListener('popstate', handleNativeRouteSync);
    return () => {
      window.removeEventListener('hashchange', handleNativeRouteSync);
      window.removeEventListener('popstate', handleNativeRouteSync);
    };
  }, []);

  const handleCloseAdmin = () => {
    setIsAdminModalOpen(false);
    const currentPath = (location.pathname || window.location.pathname || '').toLowerCase();
    const currentHash = (location.hash || window.location.hash || '').toLowerCase();

    if (currentPath.includes('secret-admin')) {
      navigate('/', { replace: true });
    } else if (currentHash.includes('secret-admin')) {
      window.history.replaceState(null, '', location.pathname || '/');
    }
  };

  const handleSelectCategory = (cat: Category | 'All' | 'Live' | 'MobileLive' | 'Blog') => {
    setSelectedCategory(cat);
    if (cat === 'Blog') {
      if (location.pathname !== '/journal') {
        navigate('/journal');
      }
    } else if (cat === 'MobileLive') {
      if (location.pathname !== '/mobile-live') {
        navigate('/mobile-live');
      }
    } else {
      if (location.pathname !== '/') {
        navigate('/');
      }
    }
  };

  // Toggle Language
  const toggleLanguage = () => {
    setLang((prev) => (prev === 'en' ? 'ar' : 'en'));
  };

  // Active Favorites Set
  const activeFavorites = useMemo(() => {
    return currentUser ? currentUser.favorites : guestFavorites;
  }, [currentUser, guestFavorites]);

  // Toggle Favorite
  const handleToggleFavorite = (wallpaperId: string) => {
    const target = wallpapers.find((w) => w.id === wallpaperId);
    if (currentUser) {
      const exists = currentUser.favorites.includes(wallpaperId);
      const newFavs = exists
        ? currentUser.favorites.filter((id) => id !== wallpaperId)
        : [...currentUser.favorites, wallpaperId];

      setCurrentUser({
        ...currentUser,
        favorites: newFavs,
      });

      const nextCount = Math.max(0, (Number(target?.favorites) || 0) + (exists ? -1 : 1));
      setWallpapers((prev) =>
        prev.map((w) =>
          w.id === wallpaperId ? { ...w, favorites: Math.max(0, (Number(w.favorites) || 0) + (exists ? -1 : 1)) } : w
        )
      );
      syncWallpaperStats(wallpaperId, { favorites: nextCount });
    } else {
      const exists = guestFavorites.includes(wallpaperId);
      const newFavs = exists
        ? guestFavorites.filter((id) => id !== wallpaperId)
        : [...guestFavorites, wallpaperId];

      setGuestFavorites(newFavs);

      const nextCount = Math.max(0, (Number(target?.favorites) || 0) + (exists ? -1 : 1));
      setWallpapers((prev) =>
        prev.map((w) =>
          w.id === wallpaperId ? { ...w, favorites: Math.max(0, (Number(w.favorites) || 0) + (exists ? -1 : 1)) } : w
        )
      );
      syncWallpaperStats(wallpaperId, { favorites: nextCount });
    }
  };

  // Record Download
  const handleRecordDownload = (wallpaper: Wallpaper, resolutionStr: string) => {
    const nextDownloads = (Number(wallpaper.downloads) || 0) + 1;
    setWallpapers((prev) =>
      prev.map((w) => (w.id === wallpaper.id ? { ...w, downloads: (Number(w.downloads) || 0) + 1 } : w))
    );
    syncWallpaperStats(wallpaper.id, { downloads: nextDownloads });

    if (currentUser) {
      const historyItem = {
        id: `dl_${Date.now()}`,
        wallpaperId: wallpaper.id,
        wallpaperTitle: wallpaper.title?.[lang] || wallpaper.title?.en || wallpaper.title?.ar || '4K Wallpaper',
        wallpaperUrl: wallpaper.url,
        resolution: resolutionStr,
        downloadedAt: new Date().toISOString(),
      };

      setCurrentUser({
        ...currentUser,
        downloadHistory: [historyItem, ...currentUser.downloadHistory],
      });
    }
  };

  // Strict record validation: Filter out corrupted records or records missing essential media/titles from public feed
  const isValidPublicWallpaper = (w: Wallpaper): boolean => {
    if (!w || typeof w !== 'object' || !w.id) return false;
    const hasTitle = Boolean(
      (w.title?.en && w.title.en.trim() !== '') ||
      (w.title?.ar && w.title.ar.trim() !== '')
    );
    const hasMedia = Boolean(
      (w.previewUrl && w.previewUrl.trim() !== '' && w.previewUrl !== 'undefined' && w.previewUrl !== 'null') ||
      (w.fullUrl && w.fullUrl.trim() !== '' && w.fullUrl !== 'undefined' && w.fullUrl !== 'null') ||
      (w.url && w.url.trim() !== '' && w.url !== 'undefined' && w.url !== 'null') ||
      (w.imageUrl && w.imageUrl.trim() !== '' && w.imageUrl !== 'undefined' && w.imageUrl !== 'null') ||
      (w.fileUrl && w.fileUrl.trim() !== '' && w.fileUrl !== 'undefined' && w.fileUrl !== 'null') ||
      (w.thumbnailUrl && w.thumbnailUrl.trim() !== '' && w.thumbnailUrl !== 'undefined') ||
      (w.posterUrl && w.posterUrl.trim() !== '' && w.posterUrl !== 'undefined') ||
      (w.videoUrl && w.videoUrl.trim() !== '' && w.videoUrl !== 'undefined')
    );
    return hasTitle && hasMedia;
  };

  // Split collections: STRICTLY desktop 16:9 vs mobile 9:16 (corrupted/empty records filtered out)
  const desktopWallpapers = useMemo(() => {
    return wallpapers.filter((w) => isValidPublicWallpaper(w) && !isMobileWallpaper(w));
  }, [wallpapers]);

  const mobileWallpapers = useMemo(() => {
    return wallpapers.filter((w) => isValidPublicWallpaper(w) && isMobileWallpaper(w));
  }, [wallpapers]);

  // Filter & Sort Desktop Wallpapers (Server-fetched batches + instant local fallback filtering)
  const filteredDesktopWallpapers = useMemo(() => {
    let result = [...desktopWallpapers];

    if (selectedCategory === 'Live') {
      result = result.filter((w) => w.isLive === true);
    } else if (selectedCategory !== 'All' && selectedCategory !== 'Blog' && selectedCategory !== 'MobileLive') {
      result = result.filter((w) => w.category === selectedCategory);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter((w) => {
        const titleEn = String(w.title?.en || '').toLowerCase();
        const titleAr = String(w.title?.ar || '').toLowerCase();
        const cat = String(w.category || '').toLowerCase();
        const tags = (Array.isArray(w.tags) ? w.tags : []).join(' ').toLowerCase();
        return titleEn.includes(q) || titleAr.includes(q) || cat.includes(q) || tags.includes(q);
      });
    }

    if (!isSupabaseConfigured) {
      result.sort((a, b) => {
        if (sortBy === 'popular') return (Number(b.downloads) || 0) - (Number(a.downloads) || 0);
        if (sortBy === 'favorites') return (Number(b.favorites) || 0) - (Number(a.favorites) || 0);
        const timeB = Date.parse(b.createdAt || '') || 0;
        const timeA = Date.parse(a.createdAt || '') || 0;
        return timeB - timeA;
      });
    }

    return result;
  }, [desktopWallpapers, selectedCategory, searchQuery, sortBy]);

  // High performance traditional pagination synchronized with URL query parameters
  const [currentPage, setCurrentPage] = useState<number>(() => {
    if (typeof window !== 'undefined') {
      const p = new URLSearchParams(window.location.search).get('page');
      if (p) {
        const n = parseInt(p, 10);
        return isNaN(n) || n < 1 ? 1 : n;
      }
      const saved = getGalleryNavigationState();
      if (saved && typeof saved.page === 'number' && saved.page >= 1) {
        return saved.page;
      }
    }
    return 1;
  });

  const [itemsPerPage, setItemsPerPage] = useState<number>(() => {
    if (typeof window !== 'undefined') {
      const l = new URLSearchParams(window.location.search).get('limit');
      if (l) {
        const n = parseInt(l, 10);
        return [12, 24, 36, 48].includes(n) ? n : 24;
      }
      const saved = getGalleryNavigationState();
      if (saved && [12, 24, 36, 48].includes(saved.itemsPerPage)) {
        return saved.itemsPerPage;
      }
    }
    return 24;
  });

  const galleryTopRef = React.useRef<HTMLDivElement>(null);
  const isRestoringNavigationRef = React.useRef<boolean>(false);
  const hasNavigatedInAppRef = React.useRef<boolean>(false);
  const previousPathnameRef = React.useRef<string>(location.pathname);

  // Sync state when URL query params change (e.g. browser Back / Forward buttons)
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const p = parseInt(params.get('page') || '1', 10);
    const safePage = isNaN(p) || p < 1 ? 1 : p;
    const l = parseInt(params.get('limit') || '24', 10);
    const safeLimit = [12, 24, 36, 48].includes(l) ? l : 24;

    setCurrentPage((prev) => (prev !== safePage ? safePage : prev));
    setItemsPerPage((prev) => (prev !== safeLimit ? safeLimit : prev));
  }, [location.search]);

  // Reset to page 1 whenever category, search query, or sort order changes (guarded during back navigation restoration)
  useEffect(() => {
    if (isRestoringNavigationRef.current) {
      setTimeout(() => {
        isRestoringNavigationRef.current = false;
      }, 350);
      return;
    }
    setCurrentPage(1);
    const params = new URLSearchParams(location.search);
    if (params.has('page')) {
      params.delete('page');
      const newQuery = params.toString();
      navigate(`${location.pathname}${newQuery ? `?${newQuery}` : ''}${location.hash}`, {
        replace: true,
      });
    }
  }, [selectedCategory, searchQuery, sortBy]);

  // Seamless scroll position restoration and state recovery when returning from detail view
  useEffect(() => {
    const prevPath = previousPathnameRef.current;
    const currentPath = location.pathname;
    previousPathnameRef.current = currentPath;

    if (prevPath.startsWith('/wallpaper/') && !currentPath.startsWith('/wallpaper/')) {
      const saved = getGalleryNavigationState();
      if (saved) {
        isRestoringNavigationRef.current = true;
        if (saved.category && saved.category !== selectedCategory) {
          setSelectedCategory(saved.category);
        }
        if (typeof saved.searchQuery === 'string' && saved.searchQuery !== searchQuery) {
          setSearchQuery(saved.searchQuery);
        }
        if (saved.sortBy && saved.sortBy !== sortBy) {
          setSortBy(saved.sortBy);
        }
        if (typeof saved.page === 'number' && saved.page !== currentPage) {
          setCurrentPage(saved.page);
        }
        if (typeof saved.itemsPerPage === 'number' && saved.itemsPerPage !== itemsPerPage) {
          setItemsPerPage(saved.itemsPerPage);
        }
        if (typeof saved.scrollY === 'number' && saved.scrollY > 0) {
          restoreGalleryScroll(saved.scrollY);
        }
      }
    }
  }, [location.pathname, selectedCategory, searchQuery, sortBy, currentPage, itemsPerPage]);

  // Handlers for navigating to wallpaper details and returning to gallery
  const handleOpenWallpaperDetails = useCallback(
    (wp: Wallpaper) => {
      hasNavigatedInAppRef.current = true;
      if (!location.pathname.startsWith('/wallpaper/')) {
        saveGalleryNavigationState({
          pathname: location.pathname,
          search: location.search,
          category: selectedCategory,
          searchQuery,
          sortBy,
          page: currentPage,
          itemsPerPage,
          scrollY: window.scrollY || document.documentElement.scrollTop || 0,
          timestamp: Date.now(),
        });
      }
      navigate(`/wallpaper/${encodeURIComponent(wp.id)}`);
    },
    [location.pathname, location.search, selectedCategory, searchQuery, sortBy, currentPage, itemsPerPage, navigate]
  );

  const handleBackToGallery = useCallback(() => {
    const saved = getGalleryNavigationState();
    if (hasNavigatedInAppRef.current || (typeof window !== 'undefined' && window.history.length > 2)) {
      navigate(-1);
    } else if (saved && saved.pathname) {
      navigate(`${saved.pathname}${saved.search || ''}`);
    } else if (activeWallpaper && isMobileWallpaper(activeWallpaper)) {
      navigate('/mobile');
    } else {
      navigate('/');
    }
  }, [navigate, activeWallpaper]);

  const activeDesktopCategory = useMemo(
    () => (selectedCategory === 'Blog' || selectedCategory === 'MobileLive' ? 'All' : selectedCategory),
    [selectedCategory]
  );

  const loadDesktopBatch = useCallback(
    async (pageNum: number, append: boolean = false) => {
      if (append) {
        setLoadingMoreDesktop(true);
      } else {
        setWallpapersLoading(true);
      }
      setWallpapersError(null);

      try {
        const res = await fetchWallpapersBatchFromSupabase({
          page: pageNum,
          limit: itemsPerPage || WALLPAPERS_BATCH_SIZE,
          deviceFormat: 'desktop',
          category: activeDesktopCategory,
          sortBy,
          searchQuery: debouncedSearchQuery,
        });

        if (!res.configured) {
          setWallpapers((prev) => (prev.length > 0 ? prev : INITIAL_WALLPAPERS));
          setDesktopTotalCount(INITIAL_WALLPAPERS.filter((w) => !isMobileWallpaper(w)).length);
          setDesktopHasMore(false);
          setDesktopLoadedThroughPage(1);
          setWallpapersError(null);
          return;
        }

        if (res.error) {
          setWallpapersError(res.error);
          return;
        }

        setDesktopTotalCount(res.totalCount);
        setDesktopHasMore(res.hasMore);
        setDesktopLoadedThroughPage(pageNum);

        if (append) {
          setWallpapers((prev) => {
            const existingIds = new Set(prev.map((item) => item.id));
            const uniqueNew = res.wallpapers.filter((item) => !existingIds.has(item.id));
            return [...prev, ...uniqueNew];
          });
        } else {
          setWallpapers(res.wallpapers);
        }
      } catch (err: any) {
        setWallpapersError(err?.message || 'Unable to reach wallpaper database.');
      } finally {
        setWallpapersLoading(false);
        setLoadingMoreDesktop(false);
      }
    },
    [itemsPerPage, activeDesktopCategory, sortBy, debouncedSearchQuery]
  );

  const loadWallpapersFromCloud = useCallback(async () => {
    await loadDesktopBatch(currentPage, false);
  }, [loadDesktopBatch, currentPage]);

  // Fetch active 24-item batch whenever page, limit, category, sort, or debounced search changes
  useEffect(() => {
    loadDesktopBatch(currentPage, false);
  }, [loadDesktopBatch, currentPage]);

  const handleLoadMoreDesktop = useCallback(() => {
    if (loadingMoreDesktop || wallpapersLoading || !desktopHasMore) return;
    loadDesktopBatch(desktopLoadedThroughPage + 1, true);
  }, [loadingMoreDesktop, wallpapersLoading, desktopHasMore, loadDesktopBatch, desktopLoadedThroughPage]);

  // Compute total pages using Supabase exact count (supports up to 4,000+ records)
  const effectiveDesktopTotal = isSupabaseConfigured
    ? Math.max(desktopTotalCount, filteredDesktopWallpapers.length)
    : filteredDesktopWallpapers.length;
  const totalPages = Math.max(1, Math.ceil(effectiveDesktopTotal / itemsPerPage));

  useEffect(() => {
    if (!wallpapersLoading && currentPage > totalPages && totalPages > 0) {
      setCurrentPage(totalPages);
    }
  }, [wallpapersLoading, currentPage, totalPages]);

  // Page change handler with URL sync and browser history
  const handlePageChange = useCallback(
    (newPage: number) => {
      setCurrentPage(newPage);
      const params = new URLSearchParams(location.search);
      if (newPage > 1) {
        params.set('page', String(newPage));
      } else {
        params.delete('page');
      }
      if (itemsPerPage !== WALLPAPERS_BATCH_SIZE) {
        params.set('limit', String(itemsPerPage));
      } else {
        params.delete('limit');
      }
      const newQuery = params.toString();
      navigate(`${location.pathname}${newQuery ? `?${newQuery}` : ''}${location.hash}`, {
        replace: false,
      });
    },
    [location.pathname, location.search, location.hash, itemsPerPage, navigate]
  );

  // Items per page change handler with URL sync
  const handleItemsPerPageChange = useCallback(
    (newLimit: number) => {
      setItemsPerPage(newLimit);
      setCurrentPage(1);
      const params = new URLSearchParams(location.search);
      params.delete('page');
      if (newLimit !== WALLPAPERS_BATCH_SIZE) {
        params.set('limit', String(newLimit));
      } else {
        params.delete('limit');
      }
      const newQuery = params.toString();
      navigate(`${location.pathname}${newQuery ? `?${newQuery}` : ''}${location.hash}`, {
        replace: false,
      });
    },
    [location.pathname, location.search, location.hash, navigate]
  );

  // Strict DOM hygiene:
  // When Supabase batch mode is active, wallpapers holds ONLY the fetched page (or Load More batches).
  // When local fallback mode is active, slice the current page.
  const displayedDesktopWallpapers = useMemo(() => {
    if (isSupabaseConfigured) {
      return filteredDesktopWallpapers;
    }
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredDesktopWallpapers.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredDesktopWallpapers, currentPage, itemsPerPage]);

  // Admin bulk and management actions
  const handleAddWallpapers = useCallback((newItems: Wallpaper[]) => {
    setWallpapers((prev) => {
      const existing = new Set(prev.map((w) => w.id));
      const unique = newItems.filter((w) => !existing.has(w.id));
      return [...unique, ...prev];
    });
    setDesktopTotalCount((c) => c + newItems.filter((w) => !isMobileWallpaper(w)).length);
  }, []);

  const handleUpdateWallpaper = useCallback((updated: Wallpaper) => {
    setWallpapers((prev) => prev.map((w) => (w.id === updated.id ? updated : w)));
  }, []);

  const handleDeleteWallpaper = useCallback(async (id: string) => {
    // Synchronize React state after Supabase deletion succeeds
    setWallpapers((prev) => prev.filter((w) => w.id !== id));
    setDesktopTotalCount((c) => Math.max(0, c - 1));

    // Clean up favorites and download history if this wallpaper was present
    setCurrentUser((prevUser) => {
      if (!prevUser) return prevUser;
      const hasFav = prevUser.favorites.includes(id);
      const hasHist = prevUser.downloadHistory.some((d) => d.wallpaperId === id);
      if (!hasFav && !hasHist) return prevUser;
      return {
        ...prevUser,
        favorites: prevUser.favorites.filter((fid) => fid !== id),
        downloadHistory: prevUser.downloadHistory.filter((d) => d.wallpaperId !== id),
      };
    });

    setGuestFavorites((prev) => prev.filter((fid) => fid !== id));
    return { success: true };
  }, []);

  const handleResetDefaults = useCallback(() => {
    loadWallpapersFromCloud();
  }, [loadWallpapersFromCloud]);

  // Admin blog management actions
  const handleAddBlogPost = useCallback((newPost: BlogPost) => {
    setBlogPosts((prev) => [newPost, ...prev]);
  }, []);

  const handleUpdateBlogPost = useCallback((updatedPost: BlogPost) => {
    setBlogPosts((prev) => prev.map((p) => (p.id === updatedPost.id ? updatedPost : p)));
  }, []);

  const handleDeleteBlogPost = useCallback(async (id: string) => {
    // 1. Immediately synchronize React state so UI updates instantly
    setBlogPosts((prev) => prev.filter((p) => p.id !== id));

    // 2. Commit permanent deletion to IndexedDB and mark in deleted articles store / localStorage
    return permanentlyDeleteBlogPostFromIndexedDB(id);
  }, []);

  const t = translations[lang];

  return (
    <div className="min-h-screen bg-[#101010] text-[#E2E8F0] flex flex-col selection:bg-cyan-500/25 selection:text-cyan-300">
      {/* 1. Public Header (Strictly NO admin links) */}
      <Header
        currentCategory={selectedCategory}
        onSelectCategory={handleSelectCategory}
        lang={lang}
        onToggleLanguage={toggleLanguage}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        currentUser={currentUser}
        favoritesCount={activeFavorites.length}
        onOpenAuthModal={() => setIsAuthModalOpen(true)}
        onOpenProfileModal={() => {
          if (currentUser) setIsProfileModalOpen(true);
          else setIsAuthModalOpen(true);
        }}
        onOpenFavorites={() => {
          if (currentUser) {
            setIsProfileModalOpen(true);
          } else if (guestFavorites.length > 0) {
            setSearchQuery('');
            setSelectedCategory('All');
            navigate('/');
          } else {
            setIsAuthModalOpen(true);
          }
        }}
      />

      {/* 2. Main View Switcher: Legal Pages vs Details Page vs Journal/Blog vs Mobile Live vs Gallery */}
      {activeLegalPage ? (
        <main className="flex-1">
          <ErrorBoundary isSection fallbackTitle={lang === 'ar' ? 'الصفحة القانونية' : 'Policy Page'}>
            <LegalPage type={activeLegalPage} lang={lang} />
          </ErrorBoundary>
        </main>
      ) : activeWallpaperId ? (
        <main className="flex-1">
          <ErrorBoundary isSection fallbackTitle={lang === 'ar' ? 'صفحة تفاصيل الخلفية' : 'Wallpaper Details Studio'}>
            <WallpaperDetailsPage
              key={activeWallpaperId}
              wallpaper={activeWallpaper}
              allWallpapers={wallpapers}
              lang={lang}
              isFavorited={activeWallpaper ? activeFavorites.includes(activeWallpaper.id) : false}
              onToggleFavorite={handleToggleFavorite}
              onRecordDownload={handleRecordDownload}
              onBackToGallery={handleBackToGallery}
              onSelectWallpaper={handleOpenWallpaperDetails}
              onSelectTag={(tag) => {
                setSearchQuery(tag);
                setSelectedCategory('All');
                setCurrentPage(1);
                navigate('/');
              }}
              onSelectCategory={(cat) => {
                setSelectedCategory(cat);
                setCurrentPage(1);
                if (cat === 'Mobile' || (cat as string) === 'MobileLive') {
                  navigate('/mobile-live');
                } else {
                  navigate('/');
                }
              }}
            />
          </ErrorBoundary>
        </main>
      ) : selectedCategory === 'Blog' || isJournalRoute ? (
        <main className="flex-1">
          <ErrorBoundary isSection fallbackTitle={lang === 'ar' ? 'مدونة ديسك سبيس' : 'DeskSpace Journal'}>
            <BlogSection
              posts={blogPosts}
              lang={lang}
              activeArticleSlug={activeArticleSlug}
              onOpenDownloadModal={(wp) => handleOpenWallpaperDetails(wp)}
              wallpapers={desktopWallpapers}
              currentUser={currentUser}
              onOpenAuthModal={() => setIsAuthModalOpen(true)}
              onBackToWallpapers={() => {
                setSelectedCategory('All');
                navigate('/');
              }}
            />
          </ErrorBoundary>
        </main>
      ) : selectedCategory === 'MobileLive' || normalizedPath === '/mobile' || normalizedPath === '/mobile-live' ? (
        <main className="flex-1">
          <ErrorBoundary isSection fallbackTitle={lang === 'ar' ? 'قسم خلفيات الهاتف الحية' : 'Mobile Live Wallpapers'}>
            <MobileLiveSection
              wallpapers={mobileWallpapers}
              lang={lang}
              activeFavorites={activeFavorites}
              onToggleFavorite={handleToggleFavorite}
              onOpenDownloadModal={(wp) => setDownloadModalWallpaper(wp)}
              onOpenDetails={(wp) => handleOpenWallpaperDetails(wp)}
              onBackToDesktop={() => {
                setSelectedCategory('All');
                navigate('/');
              }}
              isLoading={wallpapersLoading}
              error={wallpapersError}
              onRetry={loadWallpapersFromCloud}
            />
          </ErrorBoundary>
        </main>
      ) : (
        <>
          {/* Hero Section */}
          <HeroSection
            lang={lang}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            onSelectTag={(tag) => setSearchQuery(tag)}
            onSelectCategory={(cat) => {
              setSelectedCategory(cat);
              if (location.pathname !== '/') navigate('/');
            }}
            onOpenBlog={() => {
              setSelectedCategory('Blog');
              navigate('/journal');
            }}
          />

          {/* Main Desktop Wallpaper Gallery (STRICTLY 16:9 - ALL Mobile Wallpapers Excluded) */}
          <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-8">
            <div id="wallpaper-gallery-top" ref={galleryTopRef} className="scroll-mt-28" />
            {/* Mobile/Tablet Horizontal Category Rail */}
            <div className="lg:hidden mb-4 sm:mb-6 -mx-3 px-3 overflow-x-auto no-scrollbar">
              <div className="flex items-center gap-2 min-w-max pb-1">
                <button
                  type="button"
                  onClick={() => setSelectedCategory('All')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer touch-manipulation min-h-[36px] flex items-center gap-1.5 ${
                    selectedCategory === 'All'
                      ? 'bg-cyan-500 text-black shadow-lg shadow-cyan-500/25 font-bold'
                      : 'bg-[#15161E] text-neutral-300 border border-[#232535] hover:text-white hover:border-[#34374A]'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{t.navAll}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedCategory('Live')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer touch-manipulation min-h-[36px] flex items-center gap-1.5 ${
                    selectedCategory === 'Live'
                      ? 'bg-gradient-to-r from-cyan-500 to-blue-500 text-black font-bold shadow-lg shadow-cyan-500/25'
                      : 'bg-[#15161E] text-cyan-400 border border-cyan-500/30 hover:border-cyan-400'
                  }`}
                >
                  <Film className="w-3.5 h-3.5 animate-pulse" />
                  <span>{t.navLive}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory('MobileLive');
                    navigate('/mobile-live');
                  }}
                  className="px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer touch-manipulation min-h-[36px] flex items-center gap-1.5 bg-[#15161E] text-emerald-400 border border-emerald-500/30 hover:border-emerald-400 hover:bg-emerald-500/10"
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>{lang === 'ar' ? 'خلفيات هاتف' : 'Mobile Live'}</span>
                </button>

                {(['Anime', 'Gaming', 'Nature', 'Space', 'Cars', 'Minimalist'] as Category[]).map((cat) => {
                  const isActive = selectedCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedCategory(cat)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer touch-manipulation min-h-[36px] ${
                        isActive
                          ? 'bg-cyan-500 text-black font-bold shadow-lg shadow-cyan-500/25'
                          : 'bg-[#15161E] text-neutral-300 border border-[#232535] hover:text-white hover:border-[#34374A]'
                      }`}
                    >
                      {t.categories[cat] || cat}
                    </button>
                  );
                })}

                <Link
                  to="/journal"
                  onClick={() => setSelectedCategory('Blog')}
                  className="px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer touch-manipulation min-h-[36px] flex items-center gap-1.5 bg-[#15161E] text-purple-300 border border-purple-500/30 hover:border-purple-400 hover:bg-purple-500/10"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>{t.navBlog}</span>
                </Link>
              </div>
            </div>

            {/* Controls Toolbar: Active category label, result count, and sort pills */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 mb-6 sm:mb-8 pb-4 border-b border-[#20222B]">
              <div>
                <h2 className="text-lg sm:text-2xl font-black text-white tracking-tight flex items-center gap-2">
                  <span>
                    {selectedCategory === 'All'
                      ? t.navAll
                      : selectedCategory === 'Live'
                      ? t.navLive
                      : t.categories[selectedCategory as Category] || selectedCategory}
                  </span>
                  <span className="text-[11px] sm:text-xs px-2 sm:px-2.5 py-0.5 rounded-full bg-[#181920] border border-[#272935] text-cyan-400 font-mono font-semibold">
                    {effectiveDesktopTotal}
                  </span>
                </h2>
                <p className="text-xs text-neutral-400 mt-1">
                  {effectiveDesktopTotal} {t.wallpapersFound}
                  {searchQuery && (
                    <span>
                      {' '}
                      {t.matchingQueryLabel} &ldquo;<span className="text-cyan-400">{searchQuery}</span>&rdquo;
                    </span>
                  )}
                </p>
              </div>

              {/* Sort Segments - clean horizontal scrolling or fit on small viewports */}
              <div className="flex items-center justify-between sm:justify-start gap-2 w-full sm:w-auto overflow-x-auto no-scrollbar">
                <span className="text-xs font-medium text-neutral-400 hidden sm:inline shrink-0">
                  {t.sortBy}:
                </span>
                <div className="flex items-center p-1 bg-[#17181F] rounded-xl border border-[#262835] text-xs w-full sm:w-auto justify-between sm:justify-start min-w-[270px] sm:min-w-0">
                  <button
                    type="button"
                    onClick={() => setSortBy('popular')}
                    className={`flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-2 sm:py-1.5 rounded-lg font-medium transition-colors cursor-pointer min-h-[38px] sm:min-h-0 touch-manipulation ${
                      sortBy === 'popular'
                        ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30'
                        : 'text-neutral-400 hover:text-white'
                    }`}
                  >
                    <Flame className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{t.sortPopular}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSortBy('latest')}
                    className={`flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-2 sm:py-1.5 rounded-lg font-medium transition-colors cursor-pointer min-h-[38px] sm:min-h-0 touch-manipulation ${
                      sortBy === 'latest'
                        ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30'
                        : 'text-neutral-400 hover:text-white'
                    }`}
                  >
                    <Clock className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{t.sortLatest}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSortBy('favorites')}
                    className={`flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-2 sm:py-1.5 rounded-lg font-medium transition-colors cursor-pointer min-h-[38px] sm:min-h-0 touch-manipulation ${
                      sortBy === 'favorites'
                        ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30'
                        : 'text-neutral-400 hover:text-white'
                    }`}
                  >
                    <Heart className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{t.sortFavorites}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Non-crashing Cloud Fetch Error Banner */}
            {wallpapersError && (
              <div className="mb-6 p-4 rounded-2xl bg-red-500/10 border border-red-500/30 text-red-200 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start sm:items-center gap-2.5">
                  <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5 sm:mt-0" />
                  <span>
                    {lang === 'ar'
                      ? `تعذر تحديث الخلفيات من الخادم: ${wallpapersError}`
                      : `Could not refresh wallpapers from database: ${wallpapersError}`}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={loadWallpapersFromCloud}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-500/20 hover:bg-red-500/30 border border-red-500/40 text-red-200 font-bold transition-colors cursor-pointer shrink-0"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${wallpapersLoading ? 'animate-spin' : ''}`} />
                  <span>{lang === 'ar' ? 'إعادة المحاولة' : 'Retry'}</span>
                </button>
              </div>
            )}

            {/* Desktop Wallpaper Grid - 2 columns on mobile, 3 on lg, 4 on xl */}
            {wallpapersLoading && desktopWallpapers.length === 0 ? (
              <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-5 lg:gap-6">
                {Array.from({ length: 8 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="aspect-video rounded-xl sm:rounded-2xl bg-[#15161E] border border-[#222432] animate-pulse p-4 flex flex-col justify-end gap-2"
                  >
                    <div className="w-2/3 h-3 rounded bg-white/10" />
                    <div className="w-1/3 h-2.5 rounded bg-white/5" />
                  </div>
                ))}
              </div>
            ) : filteredDesktopWallpapers.length === 0 ? (
              <EmptyState
                mode="desktop"
                lang={lang}
                isFilterEmpty={desktopWallpapers.length > 0}
                searchQuery={searchQuery}
                onClearFilters={() => {
                  setSearchQuery('');
                  setSelectedCategory('All');
                }}
              />
            ) : (
              <>
                <ErrorBoundary isSection fallbackTitle={lang === 'ar' ? 'معرض خلفيات سطح المكتب' : 'Desktop 4K Wallpaper Gallery'}>
                  <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-5 lg:gap-6">
                    {displayedDesktopWallpapers.map((wallpaper) => (
                      <WallpaperCard
                        key={wallpaper.id}
                        wallpaper={wallpaper}
                        lang={lang}
                        isFavorited={activeFavorites.includes(wallpaper.id)}
                        onToggleFavorite={handleToggleFavorite}
                        onOpenDownloadModal={(wp) => setDownloadModalWallpaper(wp)}
                        onOpenDetails={handleOpenWallpaperDetails}
                      />
                    ))}
                  </div>
                </ErrorBoundary>

                {/* Load More Batch Button (24 wallpapers per batch) */}
                {isSupabaseConfigured && desktopHasMore && (
                  <div className="mt-8 flex justify-center">
                    <button
                      type="button"
                      onClick={handleLoadMoreDesktop}
                      disabled={loadingMoreDesktop}
                      className="inline-flex items-center justify-center gap-2.5 px-6 py-3 rounded-2xl bg-[#161822] hover:bg-[#1E2130] border border-cyan-500/40 hover:border-cyan-400 text-cyan-300 hover:text-white text-xs sm:text-sm font-black shadow-lg shadow-cyan-500/10 transition-all cursor-pointer disabled:opacity-60"
                    >
                      {loadingMoreDesktop ? (
                        <>
                          <RefreshCw className="w-4 h-4 animate-spin text-cyan-400" />
                          <span>{lang === 'ar' ? 'جاري تحميل الدفعة التالية...' : 'Loading next 24 wallpapers...'}</span>
                        </>
                      ) : (
                        <>
                          <ChevronDown className="w-4 h-4 text-cyan-400" />
                          <span>
                            {lang === 'ar'
                              ? `تحميل المزيد (+24) · المعروض ${displayedDesktopWallpapers.length} من ${effectiveDesktopTotal}`
                              : `Load More (+24) · Showing ${displayedDesktopWallpapers.length} of ${effectiveDesktopTotal}`}
                          </span>
                        </>
                      )}
                    </button>
                  </div>
                )}

                {/* Traditional High-Performance Pagination Bar */}
                {effectiveDesktopTotal > 0 && (
                  <Pagination
                    currentPage={currentPage}
                    totalPages={totalPages}
                    totalItems={effectiveDesktopTotal}
                    itemsPerPage={itemsPerPage}
                    onPageChange={handlePageChange}
                    onItemsPerPageChange={handleItemsPerPageChange}
                    lang={lang}
                    variant="cyan"
                    scrollTargetRef={galleryTopRef}
                  />
                )}
              </>
            )}

            {/* Seamless Journal Spotlight at bottom of gallery */}
            <div className="mt-16 pt-8 border-t border-[#1F212C]">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
                <div>
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 text-xs font-semibold mb-2">
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>{t.blogTitle}</span>
                  </div>
                  <h3 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                    {lang === 'ar' ? 'مقالات وأدلة تقنية لتنسيق شاشتك' : 'Guides & Optics for Your Battlestation'}
                  </h3>
                  <p className="text-xs text-neutral-400 mt-1 max-w-xl">
                    {lang === 'ar'
                      ? 'اقرأ تحليلات مفصلة حول كيفية تحقيق أقصى استفادة من شاشات 4K و OLED، وضبط الألوان، وتحسين الخلفيات المتحركة.'
                      : 'In-depth articles covering 4K subpixels, OLED infinite contrast, and hardware decoding for 60 FPS live wallpapers.'}
                  </p>
                </div>

                <Link
                  to="/journal"
                  onClick={() => setSelectedCategory('Blog')}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#181922] hover:bg-[#202230] border border-[#2B2E40] text-xs font-bold text-cyan-400 hover:text-cyan-300 transition-colors shrink-0"
                >
                  <span>{lang === 'ar' ? 'استكشف المدونة بالكامل' : 'Explore All Articles'}</span>
                  {lang === 'ar' ? <ArrowLeft className="w-4 h-4" /> : <ArrowRight className="w-4 h-4" />}
                </Link>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {blogPosts.slice(0, 3).map((post) => (
                  <Link
                    key={post.id}
                    to={`/journal/${encodeURIComponent(post.slug)}`}
                    className="group p-4 rounded-2xl bg-[#14151C] hover:bg-[#181922] border border-[#232534] hover:border-cyan-500/40 transition-all flex flex-col justify-between"
                  >
                    <div>
                      <div className="aspect-video w-full rounded-xl overflow-hidden mb-3 bg-black/40">
                        <img
                          src={post.coverImage || DEFAULT_FALLBACK_IMAGE}
                          alt={post.title[lang] || post.title.en}
                          loading="lazy"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = DEFAULT_FALLBACK_IMAGE;
                          }}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      </div>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#1C1E2A] text-cyan-400 border border-cyan-500/20 uppercase tracking-wider">
                        {post.category}
                      </span>
                      <h4 className="text-sm font-bold text-white group-hover:text-cyan-300 transition-colors mt-2 line-clamp-2 leading-snug">
                        {post.title[lang] || post.title.en}
                      </h4>
                      <p className="text-xs text-neutral-400 mt-1.5 line-clamp-2">
                        {post.excerpt[lang] || post.excerpt.en}
                      </p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-[#1E202B] flex items-center justify-between text-[11px] text-neutral-400">
                      <span>{post.readTimeMinutes || 6} {t.blogReadTime}</span>
                      <span className="text-cyan-400 font-semibold group-hover:translate-x-0.5 transition-transform">
                        {lang === 'ar' ? 'قراءة المقال ←' : 'Read Article →'}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </main>
        </>
      )}

      {/* 3. Global Footer */}
      <Footer
        lang={lang}
        onOpenBlog={() => {
          setSelectedCategory('Blog');
        }}
      />

      {/* 4. Modals */}
      <DownloadModal
        isOpen={Boolean(downloadModalWallpaper)}
        onClose={() => setDownloadModalWallpaper(null)}
        wallpaper={downloadModalWallpaper}
        lang={lang}
        isFavorited={
          downloadModalWallpaper ? activeFavorites.includes(downloadModalWallpaper.id) : false
        }
        onToggleFavorite={handleToggleFavorite}
        onRecordDownload={handleRecordDownload}
      />

      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        lang={lang}
        onLoginSuccess={(user) => setCurrentUser(user)}
      />

      {currentUser && (
        <UserProfileModal
          isOpen={isProfileModalOpen}
          onClose={() => setIsProfileModalOpen(false)}
          lang={lang}
          user={currentUser}
          wallpapers={wallpapers}
          onSignOut={() => setCurrentUser(null)}
          onRemoveFavorite={handleToggleFavorite}
          onOpenDownloadModal={(wp) => setDownloadModalWallpaper(wp)}
        />
      )}

      {/* Protected Secret Admin Modal with Desktop Password verification (Code-Split for 0% Visitor Bundle Overhead) */}
      {isAdminModalOpen && (
        <ErrorBoundary isSection fallbackTitle="Admin Safety Mode">
          <React.Suspense
            fallback={
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-xl text-neutral-300 text-xs font-bold">
                {t.loadingAdminLabel}
              </div>
            }
          >
            <SecretAdminModal
              isOpen={isAdminModalOpen}
              onClose={handleCloseAdmin}
              lang={lang}
              wallpapers={wallpapers}
              onAddWallpapers={handleAddWallpapers}
              onUpdateWallpaper={handleUpdateWallpaper}
              onDeleteWallpaper={handleDeleteWallpaper}
              onResetDefaults={handleResetDefaults}
              totalDownloads={wallpapers.reduce((sum, w) => sum + (Number(w.downloads) || 0), 0)}
              totalUsers={currentUser ? 1 : 0}
              blogPosts={blogPosts}
              onAddBlogPost={handleAddBlogPost}
              onUpdateBlogPost={handleUpdateBlogPost}
              onDeleteBlogPost={handleDeleteBlogPost}
              onRefreshFromCloud={loadWallpapersFromCloud}
              cloudSyncError={wallpapersError}
            />
          </React.Suspense>
        </ErrorBoundary>
      )}
    </div>
  );
}
