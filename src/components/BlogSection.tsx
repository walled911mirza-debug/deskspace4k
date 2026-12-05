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
  Hash,
} from 'lucide-react';
import { BlogPost, Language, Wallpaper, User } from '../types';
import { translations } from '../translations';
import { DeskSpaceLogo } from './DeskSpaceLogo';
import { DEFAULT_FALLBACK_IMAGE } from '../utils/mediaUtils';
import { AdSenseUnit } from './AdSenseUnit';
import { SEOManager } from '../utils/seo';

interface BlogSectionProps {
  posts: BlogPost[];
  lang: Language;
  onOpenDownloadModal: (wallpaper: Wallpaper) => void;
  wallpapers: Wallpaper[];
  currentUser: User | null;
  onOpenAuthModal: () => void;
  onBackToWallpapers?: () => void;
  activeArticleSlug?: string | null;
}

interface TocHeading {
  id: string;
  level: 2 | 3;
  text: string;
}

export const BlogSection: React.FC<BlogSectionProps> = ({
  posts,
  lang,
  onOpenDownloadModal,
  wallpapers,
  currentUser,
  onBackToWallpapers,
  activeArticleSlug = null,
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

  // Synchronize SEO metadata & scroll on route/article change
  useEffect(() => {
    if (activeArticleSlug) {
      if (activeArticle) {
        SEOManager.updateBlogPostSEO(activeArticle, lang);
      } else {
        SEOManager.updateRouteSEO({
          title: lang === 'ar' ? 'المقال غير موجود · مدونة ديسك سبيس 4K' : 'Article Not Found · DeskSpace4K Journal',
          description:
            lang === 'ar'
              ? 'تعذر العثور على المقال المطلوب في مدونة ديسك سبيس 4K.'
              : 'The requested technical article could not be found in DeskSpace4K Journal.',
          path: `/journal/${encodeURIComponent(activeArticleSlug)}`,
        });
      }
      try {
        window.scrollTo({ top: 0, behavior: 'instant' });
      } catch {
        window.scrollTo(0, 0);
      }
    } else {
      SEOManager.updateRouteSEO({
        title:
          lang === 'ar'
            ? 'المدونة التقنية · هندسة شاشات 4K و OLED · DeskSpace4K'
            : 'DeskSpace Journal · 4K & OLED Display Optics · DeskSpace4K',
        description:
          lang === 'ar'
            ? 'مقالات وأدلة تقنية متقدمة حول شاشات 4K و OLED، الترددات العالية، ومعايرة الألوان HDR.'
            : 'Deep dive editorial guides on 4K display optics, OLED contrast, HDR10 calibration, aspect ratios, and live wallpaper GPU performance.',
        path: '/journal',
      });
    }
  }, [activeArticleSlug, activeArticle, lang]);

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

  const getCategoryLabel = (cat: string) => {
    if (cat === 'All') return t.blogAllTopics;
    if (cat === 'Tech') return lang === 'ar' ? 'تقنية وشاشات ⚡' : 'Tech & Displays ⚡';
    if (cat === 'Guides') return lang === 'ar' ? 'أدلة وإرشادات 📖' : 'Guides & Setup 📖';
    if (cat === 'Curation') return lang === 'ar' ? 'التنسيق والأبعاد 🎨' : 'Curation & Ratios 🎨';
    return cat;
  };

  // Parse paragraphs and Table of Contents headings for standalone article view
  const parsedArticleBlocks = useMemo(() => {
    if (!activeArticle) return { blocks: [] as string[], headings: [] as TocHeading[] };
    const rawBody = activeArticle.content[lang] || activeArticle.content.en || '';
    const blocks = rawBody.split('\n\n');
    const headings: TocHeading[] = [];
    let tocCounter = 0;

    blocks.forEach((block) => {
      const trimmed = block.trim();
      if (trimmed.startsWith('## ')) {
        headings.push({
          id: `toc-heading-${tocCounter++}`,
          level: 2,
          text: trimmed.replace(/^##\s+/, '').trim(),
        });
      } else if (trimmed.startsWith('### ')) {
        headings.push({
          id: `toc-heading-${tocCounter++}`,
          level: 3,
          text: trimmed.replace(/^###\s+/, '').trim(),
        });
      }
    });

    return { blocks, headings };
  }, [activeArticle, lang]);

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

    const updatedComments = [newComment, ...activeArticle.comments];
    const updatedPost = { ...activeArticle, comments: updatedComments };

    setLocalPosts((prev) =>
      prev.map((p) => (p.id === activeArticle.id ? updatedPost : p))
    );

    setNewCommentText('');
    setCommentSuccess(true);
    setTimeout(() => setCommentSuccess(false), 3000);
  };

  const renderInlineMarkdown = (str: string) => {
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

  // =========================================================================
  // STANDALONE CRAWLABLE ARTICLE VIEW (/journal/:slug or /blog/:slug)
  // =========================================================================
  if (activeArticleSlug) {
    if (!activeArticle) {
      return (
        <section className="w-full max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16 animate-fade-in">
          <div className="p-8 text-center rounded-3xl bg-[#15161D] border border-[#252838] shadow-2xl space-y-4">
            <BookOpen className="w-10 h-10 text-cyan-400 mx-auto" />
            <h1 className="text-xl sm:text-2xl font-black text-white">
              {lang === 'ar' ? 'المقال غير موجود' : 'Article Not Found'}
            </h1>
            <p className="text-xs sm:text-sm text-neutral-400">
              {lang === 'ar'
                ? 'تعذر العثور على المقال المطلوب. يمكنك استكشاف جميع المقالات التقنية في المدونة.'
                : 'The requested editorial guide could not be found. Browse all technical guides in DeskSpace Journal.'}
            </p>
            <div className="pt-2">
              <Link
                to="/journal"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-black font-bold text-xs transition-colors"
              >
                {lang === 'ar' ? <ArrowRight className="w-4 h-4" /> : <ArrowLeft className="w-4 h-4" />}
                <span>{t.blogBackToJournal}</span>
              </Link>
            </div>
          </div>
        </section>
      );
    }

    const otherArticles = localPosts.filter((p) => p.id !== activeArticle.id).slice(0, 3);
    let headingRenderIndex = 0;

    return (
      <article className="w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in">
        {/* Top Breadcrumbs */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-2 text-neutral-400">
            <Link
              to="/journal"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#171922] hover:bg-[#1E212E] border border-[#272B3C] text-neutral-200 hover:text-white transition-colors font-semibold"
            >
              {lang === 'ar' ? <ArrowRight className="w-3.5 h-3.5 text-cyan-400" /> : <ArrowLeft className="w-3.5 h-3.5 text-cyan-400" />}
              <span>{t.blogBackToJournal}</span>
            </Link>
            <span className="text-neutral-600">/</span>
            <Link to="/" className="hover:text-cyan-400 transition-colors">
              {t.brandName}
            </Link>
            <span className="text-neutral-600">/</span>
            <span className="text-neutral-300 truncate max-w-[220px] sm:max-w-sm">
              {getPostTitle(activeArticle)}
            </span>
          </div>

          <span className="text-xs font-mono text-cyan-400 bg-cyan-500/10 border border-cyan-500/25 px-2.5 py-1 rounded-lg">
            {getCategoryLabel(activeArticle.category)}
          </span>
        </div>

        {/* Main Article Card */}
        <div className="rounded-3xl bg-[#14151B] border border-[#272A3C] shadow-2xl overflow-hidden text-neutral-200">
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
            {/* Meta Badges */}
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="px-3 py-1 rounded-lg text-xs font-bold bg-cyan-500 text-black shadow-md shadow-cyan-500/20">
                {getCategoryLabel(activeArticle.category)}
              </span>
              <span className="px-3 py-1 rounded-lg text-xs bg-[#1E202B] text-neutral-300 border border-[#2B2E40] font-mono flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-cyan-400" />
                {activeArticle.readTimeMinutes} {t.blogReadTime}
              </span>
              <time
                dateTime={activeArticle.publishedAt}
                className="text-xs text-neutral-400 font-mono"
              >
                {new Date(activeArticle.publishedAt).toLocaleDateString()}
              </time>
            </div>

            {/* Article Title */}
            <h1 className="text-2xl sm:text-4xl font-black text-white tracking-tight leading-tight">
              {getPostTitle(activeArticle)}
            </h1>

            {/* Excerpt Lead */}
            <p className="text-sm sm:text-base text-neutral-300 leading-relaxed border-s-2 border-cyan-500 ps-4">
              {getPostExcerpt(activeArticle)}
            </p>

            {/* Author Card */}
            <div className="flex items-center gap-3.5 p-3.5 rounded-2xl bg-[#1A1C24] border border-[#282B3B]">
              <div className="w-12 h-12 rounded-2xl overflow-hidden border border-cyan-500/40 bg-[#0E101A] flex items-center justify-center p-1 shrink-0 shadow-md shadow-cyan-500/10">
                <DeskSpaceLogo size={42} showText={false} />
              </div>
              <div>
                <div className="text-sm font-bold text-white flex flex-wrap items-center gap-2">
                  <span>{activeArticle.author.name}</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-cyan-500/15 text-cyan-400 border border-cyan-500/30">
                    {lang === 'ar' ? 'فريق التحرير الرسمي' : 'Official Editorial Team'}
                  </span>
                </div>
                <div className="text-xs text-neutral-400 mt-0.5">
                  {activeArticle.author.role[lang] || activeArticle.author.role.en}
                </div>
              </div>
            </div>

            {/* Interactive Table of Contents */}
            {parsedArticleBlocks.headings.length > 0 && (
              <nav
                aria-label={t.blogTocTitle}
                className="p-4 sm:p-5 rounded-2xl bg-[#101218] border border-[#242838] space-y-2.5"
              >
                <div className="text-xs font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-2">
                  <ListTree className="w-4 h-4 shrink-0" />
                  <span>{t.blogTocTitle}</span>
                </div>
                <ul className="space-y-1.5 text-xs sm:text-sm">
                  {parsedArticleBlocks.headings.map((h) => (
                    <li key={h.id} className={h.level === 3 ? 'ps-3' : ''}>
                      <a
                        href={`#${h.id}`}
                        onClick={(e) => {
                          e.preventDefault();
                          const targetEl = document.getElementById(h.id);
                          if (targetEl) {
                            targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
                          }
                        }}
                        className="inline-flex items-center gap-2 text-neutral-300 hover:text-cyan-300 transition-colors"
                      >
                        <Hash className="w-3.5 h-3.5 text-cyan-500/70 shrink-0" />
                        <span>{h.text}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            )}

            {/* Formatted Article Body */}
            <div className="prose prose-invert max-w-none text-sm sm:text-base leading-relaxed text-neutral-300 space-y-5 pt-4 border-t border-[#242738]">
              {parsedArticleBlocks.blocks.map((paragraph, idx) => {
                const trimmed = paragraph.trim();

                if (trimmed.startsWith('## ')) {
                  const tocId = `toc-heading-${headingRenderIndex++}`;
                  return (
                    <h2
                      key={idx}
                      id={tocId}
                      className="text-xl sm:text-2xl font-black text-white pt-5 scroll-mt-24 flex items-center gap-2.5"
                    >
                      <span className="w-2 h-5 rounded-full bg-cyan-400 inline-block shrink-0" />
                      <span>{trimmed.replace(/^##\s+/, '')}</span>
                    </h2>
                  );
                }

                if (trimmed.startsWith('### ')) {
                  const tocId = `toc-heading-${headingRenderIndex++}`;
                  return (
                    <h3
                      key={idx}
                      id={tocId}
                      className="text-lg sm:text-xl font-bold text-white pt-4 scroll-mt-24 flex items-center gap-2"
                    >
                      <span className="w-1.5 h-4 rounded-full bg-cyan-400 inline-block shrink-0" />
                      <span>{trimmed.replace(/^###\s+/, '')}</span>
                    </h3>
                  );
                }

                if (trimmed.startsWith('> ')) {
                  return (
                    <blockquote
                      key={idx}
                      className="p-4 rounded-xl bg-[#181B26] border-s-4 border-cyan-400 text-neutral-200 italic text-sm"
                    >
                      {renderInlineMarkdown(trimmed.replace(/^>\s+/, ''))}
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
                        <table className="w-full text-start text-xs sm:text-sm">
                          <thead className="bg-[#181A24] border-b border-[#272B3C] text-cyan-400 font-bold">
                            <tr>
                              {headers.map((h, hIdx) => (
                                <th key={hIdx} className="px-4 py-3 font-semibold text-start">{renderInlineMarkdown(h)}</th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#1F2230]">
                            {bodyRows.map((row, rIdx) => (
                              <tr key={rIdx} className="hover:bg-[#161822] transition-colors">
                                {row.map((cell, cIdx) => (
                                  <td key={cIdx} className="px-4 py-3 text-neutral-300">{renderInlineMarkdown(cell)}</td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    );
                  }
                }

                if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
                  return (
                    <ul key={idx} className="list-disc list-inside space-y-1.5 text-neutral-300 text-sm">
                      {trimmed.split('\n').map((item, itemIdx) => (
                        <li key={itemIdx} className="leading-relaxed">
                          {renderInlineMarkdown(item.replace(/^[-*]\s+/, ''))}
                        </li>
                      ))}
                    </ul>
                  );
                }

                if (/^\d+\.\s+/.test(trimmed)) {
                  return (
                    <ol key={idx} className="list-decimal list-inside space-y-1.5 text-neutral-300 text-sm">
                      {trimmed.split('\n').map((item, itemIdx) => (
                        <li key={itemIdx} className="leading-relaxed">
                          {renderInlineMarkdown(item.replace(/^\d+\.\s+/, ''))}
                        </li>
                      ))}
                    </ol>
                  );
                }

                return (
                  <p key={idx} className="leading-relaxed">
                    {renderInlineMarkdown(paragraph)}
                  </p>
                );
              })}
            </div>

            {/* SEO Tags */}
            <div className="flex flex-wrap items-center gap-2 pt-2 pb-2">
              <span className="text-xs text-neutral-400 flex items-center gap-1 font-mono">
                <Tag className="w-3.5 h-3.5 text-cyan-400" />
                <span>{lang === 'ar' ? 'الوسوم:' : 'Tags:'}</span>
              </span>
              {activeArticle.tags.map((tag) => (
                <span
                  key={tag}
                  className="px-2.5 py-1 rounded-lg bg-[#181922] border border-[#262838] text-[11px] font-mono text-neutral-300 hover:border-cyan-500/40 hover:text-cyan-300 transition-colors"
                >
                  #{tag}
                </span>
              ))}
            </div>

            {/* Related Wallpaper Spotlight */}
            {activeArticle.relatedWallpaperId &&
              (() => {
                const relatedWp = wallpapers.find((w) => w.id === activeArticle.relatedWallpaperId);
                if (!relatedWp) return null;
                const relTitle =
                  typeof relatedWp.title === 'object' && relatedWp.title
                    ? relatedWp.title[lang] || relatedWp.title.en || relatedWp.title.ar || ''
                    : String(relatedWp.title || '');

                return (
                  <div className="mt-8 p-5 rounded-2xl bg-gradient-to-r from-[#171922] via-[#1E202C] to-[#171922] border border-[#2B2E42] flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xl">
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
                          {relatedWp.resolution || '4K'} UHD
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
              })()}

            {/* Non-Intrusive Sponsored Reading Break */}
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
                <span>
                  {t.blogClaps} ({activeArticle.likes})
                </span>
              </button>

              <div className="flex items-center gap-2 text-xs text-neutral-400">
                <MessageSquare className="w-4 h-4 text-cyan-400" />
                <span>
                  {activeArticle.comments.length} {t.blogComments}
                </span>
              </div>
            </div>

            {/* Comments Section */}
            <div className="space-y-6 pt-2">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-cyan-400" />
                <span>
                  {t.blogComments} ({activeArticle.comments.length})
                </span>
              </h3>

              {commentSuccess && (
                <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>
                    {lang === 'ar' ? 'تم نشر تعليقك بنجاح!' : 'Comment published successfully!'}
                  </span>
                </div>
              )}

              {/* Add Comment Form */}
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

                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-neutral-500">
                    {lang === 'ar' ? 'يدعم التنسيق · يرجى الالتزام باللياقة' : 'Markdown supported · Be courteous'}
                  </span>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-black font-bold text-xs shadow-md transition-colors flex items-center gap-1.5 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{t.blogPostCommentBtn}</span>
                  </button>
                </div>
              </form>

              {/* Comments List */}
              <div className="space-y-3">
                {activeArticle.comments.map((c) => (
                  <div key={c.id} className="p-4 rounded-xl bg-[#171820] border border-[#242736] space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-white flex items-center gap-1.5">
                        <UserIcon className="w-3.5 h-3.5 text-cyan-400" />
                        {c.author}
                      </span>
                      <span className="text-[10px] text-neutral-500 font-mono">
                        {new Date(c.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-xs text-neutral-300 leading-relaxed">{c.content}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* More Editorial Guides */}
        {otherArticles.length > 0 && (
          <div className="mt-12 pt-8 border-t border-[#20222B]">
            <h2 className="text-lg sm:text-xl font-black text-white mb-5">
              {lang === 'ar' ? 'المزيد من المقالات والأدلة التقنية' : 'More Technical Guides in DeskSpace Journal'}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {otherArticles.map((post) => (
                <Link
                  key={post.id}
                  to={`/journal/${encodeURIComponent(post.slug)}`}
                  className="group rounded-2xl bg-[#16171E] border border-[#252838] hover:border-cyan-500/40 overflow-hidden shadow-lg transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="aspect-video w-full overflow-hidden bg-black/40">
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
                    <div className="p-4">
                      <div className="text-[10px] font-mono text-cyan-400 uppercase font-bold mb-1">
                        {getCategoryLabel(post.category)}
                      </div>
                      <h3 className="text-sm font-bold text-white group-hover:text-cyan-300 transition-colors line-clamp-2 leading-snug">
                        {getPostTitle(post)}
                      </h3>
                    </div>
                  </div>
                  <div className="px-4 pb-4 flex items-center justify-between text-[11px] text-neutral-400">
                    <span>
                      {post.readTimeMinutes} {t.blogReadTime}
                    </span>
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

  // =========================================================================
  // JOURNAL INDEX VIEW (/journal or /blog)
  // =========================================================================
  return (
    <section className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in">
      {/* Top back bar */}
      {onBackToWallpapers && (
        <div className="mb-6 flex items-center justify-between">
          <button
            type="button"
            onClick={onBackToWallpapers}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-[#171922] hover:bg-[#1E212E] border border-[#272B3C] text-xs font-semibold text-neutral-300 hover:text-white transition-colors cursor-pointer"
          >
            {lang === 'ar' ? <ArrowRight className="w-4 h-4 text-cyan-400" /> : <ArrowLeft className="w-4 h-4 text-cyan-400" />}
            <span>{t.blogBackToWallpapers}</span>
          </button>

          <span className="text-xs text-neutral-400 font-mono">
            {posts.length} {lang === 'ar' ? 'مقالات تقنية منسقة' : 'Curated Articles'}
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
              {getCategoryLabel(cat)}
            </button>
          ))}
        </div>
      </div>

      {/* Featured Hero Article (if All is selected) */}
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
                  {t.blogFeaturedLabel} · {featuredPost.category}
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
                <div className="text-start">
                  <div className="text-xs font-bold text-white flex items-center gap-1.5">
                    <span>{featuredPost.author.name}</span>
                    <span className="px-1.5 py-0.2 rounded text-[9px] bg-cyan-500/10 text-cyan-400 border border-cyan-500/30 font-mono">
                      {lang === 'ar' ? 'معتمد' : 'Editorial'}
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
                    {post.category}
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
                  <span>{new Date(post.publishedAt).toLocaleDateString()}</span>
                </div>

                <h3 className="text-base font-bold text-white group-hover:text-cyan-300 transition-colors line-clamp-2 leading-snug">
                  {getPostTitle(post)}
                </h3>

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
                  <span className="flex items-center gap-1 hover:text-rose-400 transition-colors">
                    <Heart className="w-3.5 h-3.5" />
                    <span className="font-mono">{post.likes}</span>
                  </span>
                  <span className="flex items-center gap-1 hover:text-cyan-400 transition-colors">
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span className="font-mono">{post.comments.length}</span>
                  </span>
                </div>
              </div>
            </div>
          </Link>
        ))}
      </div>

      {/* Non-Intrusive Sponsored Placement Break in Blog Feed (Hidden on Mobile) */}
      <AdSenseUnit slot="article-break" lang={lang} className="hidden md:block" />
    </section>
  );
};
