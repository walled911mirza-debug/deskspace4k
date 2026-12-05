import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  Clock,
  Heart,
  MessageSquare,
  ArrowRight,
  ArrowLeft,
  Send,
  Sparkles,
  Download,
  Tag,
  CheckCircle2,
  User as UserIcon,
  ListTree,
  Calendar,
} from 'lucide-react';
import { BlogPost, Language, Wallpaper, User } from '../types';
import { translations } from '../translations';
import { DeskSpaceLogo } from './DeskSpaceLogo';
import { DEFAULT_FALLBACK_IMAGE } from '../utils/mediaUtils';
import { SEOManager } from '../utils/seo';
import { AdSenseUnit } from './AdSenseUnit';

interface BlogSectionProps {
  posts: BlogPost[];
  lang: Language;
  activeArticleSlug?: string | null;
  onOpenDownloadModal: (wallpaper: Wallpaper) => void;
  wallpapers: Wallpaper[];
  currentUser: User | null;
  onOpenAuthModal: () => void;
  onBackToWallpapers?: () => void;
}

interface TocHeading {
  id: string;
  level: 2 | 3;
  text: string;
}

function slugifyHeading(text: string, index: number): string {
  const cleaned = text
    .toLowerCase()
    .replace(/[^\w\u0600-\u06FF\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-');
  return cleaned ? `sec-${cleaned}-${index}` : `sec-heading-${index}`;
}

function getCategoryLabel(category: string, lang: Language): string {
  if (lang === 'ar') {
    switch (category) {
      case 'Tech':
        return 'تقنية وشاشات';
      case 'Guides':
        return 'أدلة وإرشادات';
      case 'Curation':
        return 'تنسيق المكاتب';
      case 'Art':
        return 'فنون رقمية';
      case 'Minimalism':
        return 'تبسيط وهدوء';
      default:
        return category;
    }
  }
  switch (category) {
    case 'Tech':
      return 'Tech & Displays';
    case 'Guides':
      return 'Guides & Setup';
    case 'Curation':
      return 'Workspace Curation';
    default:
      return category;
  }
}

export const BlogSection: React.FC<BlogSectionProps> = ({
  posts,
  lang,
  activeArticleSlug,
  onOpenDownloadModal,
  wallpapers,
  currentUser,
  onBackToWallpapers,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [localPosts, setLocalPosts] = useState<BlogPost[]>(posts);
  const [newCommentText, setNewCommentText] = useState<string>('');
  const [authorNameInput, setAuthorNameInput] = useState<string>('');
  const [commentSuccess, setCommentSuccess] = useState<boolean>(false);
  const [clappedArticles, setClappedArticles] = useState<string[]>([]);

  useEffect(() => {
    setLocalPosts(posts);
  }, [posts]);

  const t = translations[lang];

  const activeArticle = useMemo(() => {
    if (!activeArticleSlug) return null;
    const normalized = decodeURIComponent(activeArticleSlug).trim().toLowerCase();
    return (
      localPosts.find(
        (p) =>
          p.slug.toLowerCase() === normalized ||
          p.id.toLowerCase() === normalized
      ) || null
    );
  }, [activeArticleSlug, localPosts]);

  // Synchronize standalone article SEO tags + JSON-LD Article schema
  useEffect(() => {
    if (activeArticle) {
      SEOManager.updateBlogPostSEO(activeArticle, lang);
      try {
        window.scrollTo({ top: 0, behavior: 'instant' });
      } catch {
        window.scrollTo(0, 0);
      }
    }
  }, [activeArticle, lang]);

  const uniqueCategories = Array.from(new Set(localPosts.map((p) => p.category)));
  const categories = ['All', ...uniqueCategories];

  const filteredPosts = localPosts.filter((post) => {
    if (selectedCategory === 'All') return true;
    return post.category === selectedCategory;
  });

  const featuredPost = localPosts[0];

  const getPostTitle = (p?: BlogPost | null) => {
    if (!p) return '';
    if (typeof p.title === 'object' && p.title) {
      return p.title[lang] || p.title.en || p.title.ar || '';
    }
    return String(p.title || '');
  };

  const getPostExcerpt = (p?: BlogPost | null) => {
    if (!p) return '';
    if (typeof p.excerpt === 'object' && p.excerpt) {
      return p.excerpt[lang] || p.excerpt.en || p.excerpt.ar || '';
    }
    return String(p.excerpt || '');
  };

  const formatDate = (isoDate: string) => {
    try {
      return new Date(isoDate).toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      });
    } catch {
      return isoDate;
    }
  };

  const handleClap = (postId: string) => {
    if (clappedArticles.includes(postId)) return;
    setClappedArticles((prev) => [...prev, postId]);
    setLocalPosts((prev) =>
      prev.map((p) => (p.id === postId ? { ...p, likes: p.likes + 1 } : p))
    );
  };

  const handleAddComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeArticle || !newCommentText.trim()) return;

    const author =
      currentUser?.username ||
      authorNameInput.trim() ||
      (lang === 'ar' ? 'عاشق للشاشات' : 'Display Enthusiast');

    const newComment = {
      id: `comment_${Date.now()}`,
      author,
      content: newCommentText.trim(),
      createdAt: new Date().toISOString(),
    };

    const updatedComments = [newComment, ...(activeArticle.comments || [])];
    const updatedPost = { ...activeArticle, comments: updatedComments };

    setLocalPosts((prev) =>
      prev.map((p) => (p.id === activeArticle.id ? updatedPost : p))
    );

    setNewCommentText('');
    setCommentSuccess(true);
    setTimeout(() => setCommentSuccess(false), 3000);
  };

  const tocHeadings: TocHeading[] = useMemo(() => {
    if (!activeArticle) return [];
    const body = activeArticle.content?.[lang] || activeArticle.content?.en || '';
    const blocks = body.split('\n\n');
    const headings: TocHeading[] = [];
    blocks.forEach((block, idx) => {
      const trimmed = block.trim();
      if (trimmed.startsWith('## ')) {
        const text = trimmed.slice(3).trim();
        headings.push({ id: slugifyHeading(text, idx), level: 2, text });
      } else if (trimmed.startsWith('### ')) {
        const text = trimmed.slice(4).trim();
        headings.push({ id: slugifyHeading(text, idx), level: 3, text });
      }
    });
    return headings;
  }, [activeArticle, lang]);

  // ───────────────────────────────────────────────────────────────────────────
  // STANDALONE CRAWLABLE ARTICLE VIEW (/journal/:slug)
  // ───────────────────────────────────────────────────────────────────────────
  if (activeArticleSlug) {
    if (!activeArticle) {
      return (
        <section className="w-full max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14 text-center space-y-5">
          <BookOpen className="w-12 h-12 text-cyan-400 mx-auto" />
          <h1 className="text-2xl font-black text-white">
            {lang === 'ar' ? 'المقال غير موجود' : 'Article Not Found'}
          </h1>
          <p className="text-sm text-neutral-400">
            {lang === 'ar'
              ? 'تعذر العثور على المقال المطلوب في أرشيف المجلة.'
              : 'The requested editorial article could not be located in the DeskSpace Journal.'}
          </p>
          <Link
            to="/journal"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-black font-bold text-xs transition-colors"
          >
            {lang === 'ar' ? <ArrowRight className="w-4 h-4" /> : <ArrowLeft className="w-4 h-4" />}
            <span>{t.blogBackToIndex}</span>
          </Link>
        </section>
      );
    }

    const otherArticles = localPosts.filter((p) => p.id !== activeArticle.id).slice(0, 3);
    const articleBody = activeArticle.content?.[lang] || activeArticle.content?.en || '';

    const renderInline = (str: string) => {
      const parts = str.split(/(\*\*.*?\*\*|`.*?`)/g);
      return parts.map((part, pIdx) => {
        if (part.startsWith('**') && part.endsWith('**')) {
          return (
            <strong key={pIdx} className="text-white font-bold">
              {part.slice(2, -2)}
            </strong>
          );
        }
        if (part.startsWith('`') && part.endsWith('`')) {
          return (
            <code key={pIdx} className="px-1.5 py-0.5 rounded bg-[#1C1E28] text-cyan-400 font-mono text-xs">
              {part.slice(1, -1)}
            </code>
          );
        }
        return part;
      });
    };

    return (
      <article className="w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 animate-fade-in">
        {/* Top Breadcrumb Navigation */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-400">
            <Link
              to="/journal"
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-[#171922] hover:bg-[#1E212E] border border-[#272B3C] font-semibold text-neutral-300 hover:text-white transition-colors"
            >
              {lang === 'ar' ? <ArrowRight className="w-4 h-4 text-cyan-400" /> : <ArrowLeft className="w-4 h-4 text-cyan-400" />}
              <span>{t.blogBackToIndex}</span>
            </Link>
            <span>/</span>
            <Link to="/" className="hover:text-cyan-400 transition-colors">
              {t.navAll}
            </Link>
          </div>

          <span className="text-xs font-mono text-neutral-400 flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-cyan-400" />
            <span>{formatDate(activeArticle.publishedAt)}</span>
          </span>
        </div>

        {/* Main Standalone Article Card */}
        <div className="bg-[#14151B] border border-[#272A3C] rounded-3xl shadow-2xl overflow-hidden text-neutral-200">
          {/* Article Hero Cover */}
          <div className="relative aspect-[21/9] w-full overflow-hidden bg-black/60">
            <img
              src={activeArticle.coverImage || DEFAULT_FALLBACK_IMAGE}
              alt={getPostTitle(activeArticle)}
              onError={(e) => {
                (e.target as HTMLImageElement).src = DEFAULT_FALLBACK_IMAGE;
              }}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#14151B] via-[#14151B]/45 to-transparent" />
          </div>

          <div className="p-6 sm:p-10 -mt-14 relative z-10 space-y-6">
            {/* Category & Read Time */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 rounded-lg text-xs font-bold bg-cyan-500 text-black shadow-md shadow-cyan-500/20">
                {getCategoryLabel(activeArticle.category, lang)}
              </span>
              <span className="px-3 py-1 rounded-lg text-xs bg-[#1E202B] text-neutral-300 border border-[#2B2E40] font-mono flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-cyan-400" />
                {activeArticle.readTimeMinutes} {t.blogReadTime}
              </span>
            </div>

            {/* Article Headline */}
            <h1 className="text-2xl sm:text-4xl font-black text-white tracking-tight leading-tight">
              {getPostTitle(activeArticle)}
            </h1>

            <p className="text-sm sm:text-base text-neutral-300 leading-relaxed">
              {getPostExcerpt(activeArticle)}
            </p>

            {/* Author Card */}
            <div className="flex items-center gap-3.5 p-4 rounded-2xl bg-[#1A1C24] border border-[#282B3B]">
              <div className="w-12 h-12 rounded-2xl overflow-hidden border border-cyan-500/40 bg-[#0E101A] flex items-center justify-center p-1 shrink-0 shadow-md shadow-cyan-500/10">
                <DeskSpaceLogo size={42} showText={false} />
              </div>
              <div>
                <div className="text-sm font-bold text-white flex flex-wrap items-center gap-2">
                  <span>{activeArticle.author.name}</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-cyan-500/15 text-cyan-400 border border-cyan-500/30">
                    {t.blogOfficialEditorial}
                  </span>
                </div>
                <div className="text-xs text-neutral-400 mt-0.5">
                  {activeArticle.author.role[lang] || activeArticle.author.role.en}
                </div>
              </div>
            </div>

            {/* Structured Table of Contents */}
            {tocHeadings.length >= 2 && (
              <nav
                aria-label={t.blogTocTitle}
                className="p-4 sm:p-5 rounded-2xl bg-[#101118] border border-[#252838] space-y-2.5"
              >
                <div className="text-xs font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-2">
                  <ListTree className="w-4 h-4" />
                  <span>{t.blogTocTitle}</span>
                </div>
                <ul className="space-y-1.5 text-xs sm:text-sm">
                  {tocHeadings.map((h) => (
                    <li key={h.id} className={h.level === 3 ? (lang === 'ar' ? 'pr-4' : 'pl-4') : ''}>
                      <a
                        href={`#${h.id}`}
                        className="text-neutral-300 hover:text-cyan-300 transition-colors inline-flex items-center gap-1.5"
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-cyan-500/60 shrink-0" />
                        <span>{h.text}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            )}

            {/* Formatted Article Body */}
            <div className="prose prose-invert max-w-none text-sm sm:text-base leading-relaxed text-neutral-300 space-y-5 pt-4 border-t border-[#242738]">
              {articleBody.split('\n\n').map((paragraph, idx) => {
                const trimmed = paragraph.trim();

                if (trimmed.startsWith('## ')) {
                  const text = trimmed.slice(3).trim();
                  const anchorId = slugifyHeading(text, idx);
                  return (
                    <h2
                      key={idx}
                      id={anchorId}
                      className="text-xl sm:text-2xl font-black text-white pt-5 scroll-mt-24 flex items-center gap-2.5"
                    >
                      <span className="w-1.5 h-6 rounded-full bg-gradient-to-b from-cyan-400 to-blue-500 inline-block shrink-0" />
                      <span>{text}</span>
                    </h2>
                  );
                }

                if (trimmed.startsWith('### ')) {
                  const text = trimmed.slice(4).trim();
                  const anchorId = slugifyHeading(text, idx);
                  return (
                    <h3
                      key={idx}
                      id={anchorId}
                      className="text-lg sm:text-xl font-bold text-white pt-3 scroll-mt-24 flex items-center gap-2"
                    >
                      <span className="w-1.5 h-4 rounded-full bg-cyan-400 inline-block shrink-0" />
                      <span>{text}</span>
                    </h3>
                  );
                }

                if (trimmed.startsWith('> ')) {
                  const quoteText = trimmed
                    .split('\n')
                    .map((line) => line.replace(/^>\s*/, ''))
                    .join(' ');
                  return (
                    <blockquote
                      key={idx}
                      className="my-5 p-4 sm:p-5 rounded-2xl bg-[#10121A] border-s-4 border-cyan-400 text-neutral-200 italic text-sm sm:text-base"
                    >
                      {renderInline(quoteText)}
                    </blockquote>
                  );
                }

                if (trimmed.startsWith('|')) {
                  const lines = trimmed.split('\n').filter((l) => l.trim().length > 0);
                  if (lines.length >= 2) {
                    const parseRow = (line: string) =>
                      line
                        .split('|')
                        .map((c) => c.trim())
                        .filter((_, colIdx, arr) => colIdx > 0 && colIdx < arr.length - 1);
                    const headers = parseRow(lines[0]);
                    const bodyRows = lines.slice(2).map(parseRow);
                    return (
                      <div key={idx} className="my-6 overflow-x-auto rounded-xl border border-[#272B3C] bg-[#0E0F14]">
                        <table className={`w-full ${lang === 'ar' ? 'text-right' : 'text-left'} text-xs sm:text-sm`}>
                          <thead className="bg-[#181A24] border-b border-[#272B3C] text-cyan-400 font-bold">
                            <tr>
                              {headers.map((h, hIdx) => (
                                <th key={hIdx} className="px-4 py-3 font-semibold">{renderInline(h)}</th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#1F2230]">
                            {bodyRows.map((row, rIdx) => (
                              <tr key={rIdx} className="hover:bg-[#161822] transition-colors">
                                {row.map((cell, cIdx) => (
                                  <td key={cIdx} className="px-4 py-3 text-neutral-300">{renderInline(cell)}</td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    );
                  }
                }

                if (trimmed.startsWith('- ')) {
                  return (
                    <ul key={idx} className="list-disc list-inside space-y-1.5 text-neutral-300 text-sm sm:text-base">
                      {trimmed.split('\n').map((item, itemIdx) => (
                        <li key={itemIdx} className="leading-relaxed">
                          {renderInline(item.replace(/^[-\*]\s+/, ''))}
                        </li>
                      ))}
                    </ul>
                  );
                }

                if (/^\d+\.\s+/.test(trimmed)) {
                  return (
                    <ol key={idx} className="list-decimal list-inside space-y-1.5 text-neutral-300 text-sm sm:text-base">
                      {trimmed.split('\n').map((item, itemIdx) => (
                        <li key={itemIdx} className="leading-relaxed">
                          {renderInline(item.replace(/^\d+\.\s+/, ''))}
                        </li>
                      ))}
                    </ol>
                  );
                }

                return (
                  <p key={idx} className="leading-relaxed">
                    {renderInline(paragraph)}
                  </p>
                );
              })}
            </div>

            {/* SEO Tags */}
            <div className="flex flex-wrap items-center gap-2 pt-2 pb-2">
              <span className="text-xs text-neutral-400 flex items-center gap-1 font-mono">
                <Tag className="w-3.5 h-3.5 text-cyan-400" />
                <span>{lang === 'ar' ? 'الوسوم:' : 'Topics:'}</span>
              </span>
              {activeArticle.tags.map((tag) => (
                <span
                  key={tag}
                  className="px-2.5 py-1 rounded-lg bg-[#181922] border border-[#262838] text-[11px] font-mono text-neutral-300"
                >
                  #{tag}
                </span>
              ))}
            </div>

            {/* Related Wallpaper Spotlight */}
            {activeArticle.relatedWallpaperId && (
              (() => {
                const relatedWp = wallpapers.find((w) => w.id === activeArticle.relatedWallpaperId);
                if (!relatedWp) return null;
                const relTitle =
                  typeof relatedWp.title === 'object' && relatedWp.title
                    ? relatedWp.title[lang] || relatedWp.title.en || relatedWp.title.ar || ''
                    : String(relatedWp.title || '');

                return (
                  <div className="mt-6 p-5 rounded-2xl bg-gradient-to-r from-[#171922] via-[#1E202C] to-[#171922] border border-[#2B2E42] flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xl">
                    <div className="flex items-center gap-4">
                      <img
                        src={relatedWp.posterUrl || relatedWp.thumbnailUrl || relatedWp.url || DEFAULT_FALLBACK_IMAGE}
                        alt={relTitle}
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = DEFAULT_FALLBACK_IMAGE;
                        }}
                        className="w-24 h-16 object-cover rounded-xl border border-cyan-500/30 shrink-0"
                      />
                      <div>
                        <div className="text-xs font-semibold text-cyan-400 uppercase tracking-wider flex items-center gap-1">
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>{t.blogRelatedWallpaper}</span>
                        </div>
                        <h4 className="text-sm font-bold text-white mt-0.5">{relTitle}</h4>
                        <span className="text-[11px] font-mono text-neutral-400">
                          {relatedWp.resolution || '3840×2160'} UHD
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onOpenDownloadModal(relatedWp)}
                      className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 text-black font-bold text-xs shadow-md shadow-cyan-500/20 flex items-center gap-2 shrink-0 cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                      <span>{t.blogGetWallpaper}</span>
                    </button>
                  </div>
                );
              })()
            )}

            {/* Natural In-Article Reading Break */}
            <AdSenseUnit slot="article-break" lang={lang} className="hidden md:block" />

            {/* Article Clap / Engagement Bar */}
            <div className="flex items-center justify-between py-4 border-y border-[#242738]">
              <button
                type="button"
                onClick={() => handleClap(activeArticle.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  clappedArticles.includes(activeArticle.id)
                    ? 'bg-rose-500 text-white shadow-lg shadow-rose-500/30 scale-105'
                    : 'bg-[#1C1E28] hover:bg-[#252836] border border-[#2B2E40] text-neutral-300 hover:text-white'
                }`}
              >
                <Heart className={`w-4 h-4 ${clappedArticles.includes(activeArticle.id) ? 'fill-current' : ''}`} />
                <span>{t.blogClaps} ({activeArticle.likes})</span>
              </button>

              <div className="flex items-center gap-2 text-xs text-neutral-400">
                <MessageSquare className="w-4 h-4 text-cyan-400" />
                <span>{activeArticle.comments.length} {t.blogComments}</span>
              </div>
            </div>

            {/* Comments Section */}
            <div className="space-y-6 pt-2">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-cyan-400" />
                <span>{t.blogComments} ({activeArticle.comments.length})</span>
              </h3>

              {commentSuccess && (
                <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{t.blogCommentPublished}</span>
                </div>
              )}

              <form onSubmit={handleAddComment} className="p-4 rounded-2xl bg-[#1A1C24] border border-[#272A3B] space-y-3">
                <div className="text-xs font-semibold text-neutral-300">{t.blogAddComment}</div>

                {!currentUser && (
                  <input
                    type="text"
                    value={authorNameInput}
                    onChange={(e) => setAuthorNameInput(e.target.value)}
                    placeholder={lang === 'ar' ? 'اسمك الكريم (اختياري)' : 'Your Name (Optional)'}
                    className="w-full px-3 py-2 rounded-xl bg-[#121318] border border-[#2A2D3D] text-xs text-white placeholder:text-neutral-500 focus:outline-none focus:border-cyan-500"
                  />
                )}

                <textarea
                  rows={3}
                  required
                  value={newCommentText}
                  onChange={(e) => setNewCommentText(e.target.value)}
                  placeholder={t.blogCommentPlaceholder}
                  className="w-full px-3 py-2 rounded-xl bg-[#121318] border border-[#2A2D3D] text-xs text-white placeholder:text-neutral-500 focus:outline-none focus:border-cyan-500"
                />

                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] text-neutral-500">{t.blogCommentMarkdownHint}</span>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-black font-bold text-xs shadow-md transition-colors flex items-center gap-1.5 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{t.blogPostCommentBtn}</span>
                  </button>
                </div>
              </form>

              <div className="space-y-3">
                {activeArticle.comments.map((c) => (
                  <div key={c.id} className="p-4 rounded-xl bg-[#171820] border border-[#242736] space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-white flex items-center gap-1.5">
                        <UserIcon className="w-3.5 h-3.5 text-cyan-400" />
                        {c.author}
                      </span>
                      <span className="text-[10px] text-neutral-500 font-mono">
                        {formatDate(c.createdAt)}
                      </span>
                    </div>
                    <p className="text-xs text-neutral-300 leading-relaxed">{c.content}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* More from DeskSpace Journal */}
        {otherArticles.length > 0 && (
          <div className="mt-12 space-y-5">
            <h2 className="text-lg sm:text-xl font-black text-white">
              {lang === 'ar' ? 'مقالات أخرى في المجلة التقنية' : 'More from DeskSpace Journal'}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {otherArticles.map((post) => (
                <Link
                  key={post.id}
                  to={`/journal/${encodeURIComponent(post.slug)}`}
                  className="group rounded-2xl bg-[#16171E] border border-[#252838] hover:border-cyan-500/40 overflow-hidden shadow-lg transition-all flex flex-col justify-between p-4"
                >
                  <div>
                    <div className="aspect-video w-full rounded-xl overflow-hidden bg-black/40 mb-3">
                      <img
                        src={post.coverImage || DEFAULT_FALLBACK_IMAGE}
                        alt={getPostTitle(post)}
                        loading="lazy"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = DEFAULT_FALLBACK_IMAGE;
                        }}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    </div>
                    <h3 className="text-sm font-bold text-white group-hover:text-cyan-300 transition-colors line-clamp-2">
                      {getPostTitle(post)}
                    </h3>
                  </div>
                  <div className="mt-3 pt-2.5 border-t border-[#222534] flex items-center justify-between text-[11px] text-neutral-400">
                    <span>{post.readTimeMinutes} {t.blogReadTime}</span>
                    <span className="text-cyan-400 font-semibold">{t.blogReadMore}</span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </article>
    );
  }

  // ───────────────────────────────────────────────────────────────────────────
  // JOURNAL INDEX VIEW (/journal or /blog)
  // ───────────────────────────────────────────────────────────────────────────
  return (
    <section className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in">
      {onBackToWallpapers && (
        <div className="mb-6 flex items-center justify-between">
          <button
            type="button"
            onClick={onBackToWallpapers}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-[#171922] hover:bg-[#1E212E] border border-[#272B3C] text-xs font-semibold text-neutral-300 hover:text-white transition-colors cursor-pointer"
          >
            {lang === 'ar' ? <ArrowRight className="w-4 h-4 text-cyan-400" /> : <ArrowLeft className="w-4 h-4 text-cyan-400" />}
            <span>{t.blogBackToWallpapers.replace('← ', '')}</span>
          </button>

          <span className="text-xs text-neutral-400 font-mono">
            {localPosts.length} {t.blogCuratedArticles}
          </span>
        </div>
      )}

      {/* Blog Section Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b border-[#20222B]">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#181A24] border border-[#272B3C] text-xs text-cyan-400 font-semibold mb-3">
            <BookOpen className="w-3.5 h-3.5" />
            <span>{t.blogTitle}</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-black text-white tracking-tight">
            {t.blogTagline}
          </h1>
          <p className="text-xs sm:text-sm text-neutral-400 max-w-2xl mt-2 leading-relaxed">
            {t.blogSubtitle}
          </p>
        </div>

        {/* Category Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-cyan-500 text-black shadow-md shadow-cyan-500/20'
                  : 'bg-[#181920] text-neutral-400 hover:text-white hover:bg-[#20222C] border border-[#252835]'
              }`}
            >
              {cat === 'All' ? t.blogAllTopics : getCategoryLabel(cat, lang)}
            </button>
          ))}
        </div>
      </div>

      {/* Featured Hero Article */}
      {selectedCategory === 'All' && featuredPost && (
        <Link
          to={`/journal/${encodeURIComponent(featuredPost.slug)}`}
          className="my-8 group relative rounded-3xl bg-[#16171E] border border-[#272A3C] hover:border-cyan-500/50 shadow-2xl overflow-hidden transition-all duration-300 grid grid-cols-1 lg:grid-cols-12"
        >
          <div className="lg:col-span-7 relative aspect-video lg:aspect-auto overflow-hidden bg-black/40">
            <img
              src={featuredPost.coverImage || DEFAULT_FALLBACK_IMAGE}
              alt={getPostTitle(featuredPost)}
              loading="lazy"
              onError={(e) => {
                (e.target as HTMLImageElement).src = DEFAULT_FALLBACK_IMAGE;
              }}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent lg:hidden" />
          </div>

          <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-xs">
                <span className="px-2.5 py-0.5 rounded-md bg-cyan-500/10 text-cyan-400 border border-cyan-500/30 font-bold uppercase tracking-wider text-[10px]">
                  {t.blogFeaturedLabel} · {getCategoryLabel(featuredPost.category, lang)}
                </span>
                <span className="text-neutral-500">·</span>
                <span className="text-neutral-400 flex items-center gap-1 font-mono text-[11px]">
                  <Clock className="w-3.5 h-3.5" />
                  {featuredPost.readTimeMinutes} {t.blogReadTime}
                </span>
              </div>

              <h2 className="text-xl sm:text-2xl font-bold text-white group-hover:text-cyan-300 transition-colors leading-snug">
                {getPostTitle(featuredPost)}
              </h2>

              <p className="text-xs sm:text-sm text-neutral-400 line-clamp-3 leading-relaxed">
                {getPostExcerpt(featuredPost)}
              </p>
            </div>

            <div className="mt-6 pt-4 border-t border-[#242738] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl overflow-hidden border border-cyan-500/40 bg-[#0E101A] flex items-center justify-center p-0.5 shrink-0 shadow-sm shadow-cyan-500/10">
                  <DeskSpaceLogo size={28} showText={false} />
                </div>
                <div className={lang === 'ar' ? 'text-right' : 'text-left'}>
                  <div className="text-xs font-bold text-white flex items-center gap-1.5">
                    <span>{featuredPost.author.name}</span>
                    <span className="px-1.5 py-0.2 rounded text-[9px] bg-cyan-500/10 text-cyan-400 border border-cyan-500/30 font-mono">
                      {t.blogEditorialBadge}
                    </span>
                  </div>
                  <div className="text-[10px] text-neutral-400">
                    {featuredPost.author.role[lang] || featuredPost.author.role.en}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1 text-xs font-bold text-cyan-400 group-hover:translate-x-1 transition-transform">
                <span>{t.blogReadMore}</span>
                {lang === 'ar' ? <ArrowLeft className="w-4 h-4" /> : <ArrowRight className="w-4 h-4" />}
              </div>
            </div>
          </div>
        </Link>
      )}

      {/* Article Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-6">
        {filteredPosts.map((post) => (
          <Link
            key={post.id}
            to={`/journal/${encodeURIComponent(post.slug)}`}
            className="group relative rounded-2xl bg-[#16171E] border border-[#252838] hover:border-cyan-500/40 shadow-xl overflow-hidden transition-all duration-300 flex flex-col justify-between"
          >
            <div>
              <div className="relative aspect-video w-full overflow-hidden bg-black/40">
                <img
                  src={post.coverImage || DEFAULT_FALLBACK_IMAGE}
                  alt={getPostTitle(post)}
                  loading="lazy"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = DEFAULT_FALLBACK_IMAGE;
                  }}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute top-3 left-3">
                  <span className="px-2.5 py-0.5 text-[10px] font-bold rounded-md bg-black/75 backdrop-blur-md text-cyan-400 border border-cyan-500/30 uppercase tracking-wider">
                    {getCategoryLabel(post.category, lang)}
                  </span>
                </div>
              </div>

              <div className="p-5">
                <div className="flex items-center gap-2 text-[11px] text-neutral-400 mb-2">
                  <span className="flex items-center gap-1 font-mono">
                    <Clock className="w-3 h-3 text-cyan-400" />
                    {post.readTimeMinutes} {t.blogReadTime}
                  </span>
                  <span>·</span>
                  <span>{formatDate(post.publishedAt)}</span>
                </div>

                <h2 className="text-base font-bold text-white group-hover:text-cyan-300 transition-colors line-clamp-2 leading-snug">
                  {getPostTitle(post)}
                </h2>

                <p className="text-xs text-neutral-400 mt-2 line-clamp-2 leading-relaxed">
                  {getPostExcerpt(post)}
                </p>
              </div>
            </div>

            <div className="p-5 pt-0">
              <div className="pt-3 border-t border-[#232635] flex items-center justify-between text-xs text-neutral-400">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-lg overflow-hidden border border-cyan-500/30 bg-[#0E101A] flex items-center justify-center p-0.5 shrink-0">
                    <DeskSpaceLogo size={20} showText={false} />
                  </div>
                  <span className="text-[11px] font-medium text-neutral-300 truncate max-w-[120px]">
                    {post.author.name}
                  </span>
                </div>

                <div className="flex items-center gap-3 text-[11px]">
                  <span className="flex items-center gap-1">
                    <Heart className="w-3.5 h-3.5" />
                    <span className="font-mono">{post.likes}</span>
                  </span>
                  <span className="flex items-center gap-1">
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span className="font-mono">{post.comments.length}</span>
                  </span>
                </div>
              </div>
            </div>
          </Link>
        ))}
      </div>

      {/* Non-Intrusive Sponsored Placement Break in Blog Feed */}
      <AdSenseUnit slot="article-break" lang={lang} className="hidden md:block" />
    </section>
  );
};
