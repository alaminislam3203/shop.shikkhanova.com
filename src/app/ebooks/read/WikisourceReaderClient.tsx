'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ArrowLeft,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Heart,
  List,
  Moon,
  Search,
  Sun,
  Type,
} from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import DonateSupportModal from '@/components/DonateSupportModal';

interface WikisourceSearchItem {
  pageId: number;
  title: string;
  snippet: string;
  wordcount: number;
}

interface WikisourcePageData {
  title: string;
  displayTitle: string;
  html: string;
  chapters: string[];
}

const CURATED_CLASSICS = [
  { title: 'গীতাঞ্জলি', author: 'রবীন্দ্রনাথ ঠাকুর' },
  { title: 'সঞ্চয়িতা', author: 'রবীন্দ্রনাথ ঠাকুর' },
  { title: 'অগ্নিবীণা', author: 'কাজী নজরুল ইসলাম' },
  { title: 'বিষের বাঁশী', author: 'কাজী নজরুল ইসলাম' },
  { title: 'দেবদাস', author: 'শরৎচন্দ্র চট্টোপাধ্যায়' },
  { title: 'শ্রীকান্ত', author: 'শরৎচন্দ্র চট্টোপাধ্যায়' },
  { title: 'কপালকুণ্ডলা', author: 'বঙ্কিমচন্দ্র চট্টোপাধ্যায়' },
  { title: 'আবোল তাবোল', author: 'সুকুমার রায়' },
  { title: 'সুলতানার স্বপ্ন', author: 'রোকেয়া সাখাওয়াত হোসেন' },
  { title: 'রূপসী বাংলা', author: 'জীবনানন্দ দাশ' },
  { title: 'নকশী কাঁথার মাঠ', author: 'জসীম উদ্‌দীন' },
  { title: 'মেঘনাদবধ কাব্য', author: 'মাইকেল মধুসূদন দত্ত' },
];

export default function WikisourceReaderClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { lang } = useLanguage();
  const isBn = lang === 'bn';

  const activeTitle = searchParams.get('title')?.trim() || '';
  const activeQuery = searchParams.get('q')?.trim() || '';

  const [searchInput, setSearchInput] = useState(activeQuery);
  const [searchResults, setSearchResults] = useState<WikisourceSearchItem[]>([]);
  const [searching, setSearching] = useState(false);

  const [pageData, setPageData] = useState<WikisourcePageData | null>(null);
  const [loadingPage, setLoadingPage] = useState(false);
  const [pageError, setPageError] = useState('');

  const [fontSize, setFontSize] = useState(18);
  const [theme, setTheme] = useState<'light' | 'sepia' | 'dark'>('light');
  const [showChapters, setShowChapters] = useState(true);
  const [donateOpen, setDonateOpen] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const onScroll = () => {
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight > 0) {
        setProgress(Math.min(100, Math.round((window.scrollY / docHeight) * 100)));
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!activeTitle) {
      setPageData(null);
      return;
    }
    let active = true;
    setLoadingPage(true);
    setPageError('');
    fetch(
      `/api/backend/ebooks/wikisource/page?title=${encodeURIComponent(activeTitle)}`,
    )
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.message || 'Not found');
        return json;
      })
      .then((json) => {
        if (active) setPageData(json);
      })
      .catch((err) => {
        if (active) {
          setPageData(null);
          setPageError(err?.message || 'Failed to load');
        }
      })
      .finally(() => {
        if (active) setLoadingPage(false);
      });
    return () => {
      active = false;
    };
  }, [activeTitle]);

  useEffect(() => {
    if (activeTitle) return;
    let active = true;
    setSearching(true);
    const params = new URLSearchParams({ limit: '18' });
    if (activeQuery) params.set('q', activeQuery);
    fetch(`/api/backend/ebooks/wikisource/search?${params}`)
      .then((res) => res.json())
      .then((json) => {
        if (active) {
          setSearchResults(Array.isArray(json.books) ? json.books : []);
        }
      })
      .catch(() => {
        if (active) setSearchResults([]);
      })
      .finally(() => {
        if (active) setSearching(false);
      });
    return () => {
      active = false;
    };
  }, [activeTitle, activeQuery]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchInput.trim();
    router.push(q ? `/ebooks/read?q=${encodeURIComponent(q)}` : '/ebooks/read');
  };

  const themeClasses =
    theme === 'dark'
      ? 'bg-[#061224] text-slate-200'
      : theme === 'sepia'
        ? 'bg-[#fbf6ea] text-[#2b2418]'
        : 'bg-[#F4F6F9] text-[#1A202C]';

  const cardClasses =
    theme === 'dark'
      ? 'bg-[#0A1E3C] border-[#163E7A] text-slate-100'
      : theme === 'sepia'
        ? 'bg-[#fffdf7] border-[#e8dec8] text-[#2b2418]'
        : 'bg-white border-slate-200 text-[#1A202C]';

  // Sibling chapter navigation if reading a subpage (e.g. "গীতাঞ্জলি/১")
  const parentTitle = activeTitle.includes('/')
    ? activeTitle.split('/')[0]
    : '';

  return (
    <div className={`min-h-screen transition-colors duration-200 pb-16 ${themeClasses}`}>
      {/* Reading Progress Bar */}
      {activeTitle && (
        <div className="fixed top-0 left-0 right-0 h-1 z-50 bg-transparent">
          <div
            className="h-full bg-[#C8102E] transition-all duration-150"
            style={{ width: `${progress}%` }}
          />
        </div>
      )}

      {/* Reader Top Bar */}
      <div className="sticky top-0 z-30 border-b border-slate-200 backdrop-blur-md bg-white/95 text-[#1A202C] shadow-2xs">
        <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href="/ebooks"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F2C59] hover:underline"
            >
              <ArrowLeft className="w-4 h-4" />
              {isBn ? 'ই-বুক লাইব্রেরি' : 'E-Book Library'}
            </Link>
            {parentTitle && (
              <Link
                href={`/ebooks/read?title=${encodeURIComponent(parentTitle)}`}
                className="text-xs font-semibold text-[#0d6efd] hover:underline"
              >
                • {parentTitle}
              </Link>
            )}
          </div>

          <form onSubmit={handleSearch} className="flex items-center gap-2 flex-1 max-w-md">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder={
                  isBn
                    ? 'বাংলা বই, কবিতা বা গল্প খুঁজুন...'
                    : 'Search Bengali books, poems, stories...'
                }
                className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-200 text-xs bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F2C59]/20"
              />
            </div>
            <button
              type="submit"
              className="h-9 px-3.5 rounded-lg bg-[#0F2C59] text-white text-xs font-bold"
            >
              {isBn ? 'খুঁজুন' : 'Search'}
            </button>
          </form>

          <div className="flex items-center gap-1.5">
            {activeTitle && (
              <>
                <button
                  type="button"
                  onClick={() => setFontSize((s) => Math.max(14, s - 2))}
                  className="px-2 py-1.5 rounded-lg border border-slate-200 text-xs font-bold hover:bg-slate-100"
                  title="Decrease Font"
                >
                  <Type className="w-3.5 h-3.5 inline mr-0.5" />-
                </button>
                <button
                  type="button"
                  onClick={() => setFontSize((s) => Math.min(28, s + 2))}
                  className="px-2 py-1.5 rounded-lg border border-slate-200 text-xs font-bold hover:bg-slate-100"
                  title="Increase Font"
                >
                  <Type className="w-3.5 h-3.5 inline mr-0.5" />+
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setTheme((t) =>
                      t === 'light' ? 'sepia' : t === 'sepia' ? 'dark' : 'light',
                    )
                  }
                  className="p-2 rounded-lg border border-slate-200 hover:bg-slate-100"
                  title={isBn ? 'থিম পরিবর্তন' : 'Switch Theme'}
                >
                  {theme === 'dark' ? (
                    <Sun className="w-4 h-4 text-amber-500" />
                  ) : (
                    <Moon className="w-4 h-4 text-slate-700" />
                  )}
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => setDonateOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#C8102E] text-white text-xs font-bold"
            >
              <Heart className="w-3.5 h-3.5 fill-white" />
              {isBn ? 'অনুদান' : 'Donate'}
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-5xl mx-auto px-4 pt-8">
        {!activeTitle ? (
          <div className="space-y-8">
            {/* Curated Classics Grid */}
            <section className={`rounded-3xl border p-6 shadow-sm ${cardClasses}`}>
              <h1 className="text-xl sm:text-2xl font-bold text-[#0F2C59] flex items-center gap-2.5 mb-5">
                <span className="w-1 h-6 rounded-full bg-[#C8102E] inline-block" />
                <BookOpen className="w-6 h-6 text-[#0d6efd]" />
                {isBn
                  ? 'বাংলা বই ও সাহিত্য পড়ুন (ব্লগ / টেক্সট রিডার)'
                  : 'Read Bengali Classics in Clean Text Format'}
              </h1>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {CURATED_CLASSICS.map((item) => (
                  <Link
                    key={item.title}
                    href={`/ebooks/read?title=${encodeURIComponent(item.title)}`}
                    className="rounded-2xl border border-slate-200 bg-slate-50/70 hover:bg-[#0F2C59] hover:border-[#0F2C59] hover:text-white p-4 transition-all group shadow-2xs"
                  >
                    <p className="text-sm font-bold text-[#0F2C59] group-hover:text-white">
                      {item.title}
                    </p>
                    <p className="text-xs text-slate-500 group-hover:text-white/80 mt-1">
                      {item.author}
                    </p>
                  </Link>
                ))}
              </div>
            </section>

            {/* Search Results */}
            <section className={`rounded-3xl border p-6 shadow-sm ${cardClasses}`}>
              <h2 className="text-lg font-bold text-[#0F2C59] flex items-center gap-2 mb-4">
                <span className="w-1 h-5 rounded-full bg-[#C8102E] inline-block" />
                {activeQuery
                  ? isBn
                    ? `"${activeQuery}" এর বাংলা টেক্সট বই ও রচনা`
                    : `Bengali works matching "${activeQuery}"`
                  : isBn
                    ? 'জনপ্রিয় বাংলা রচনা ও কাব্যগ্রন্থ'
                    : 'Popular Bengali Works'}
              </h2>
              {searching ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <div
                      key={i}
                      className="h-28 rounded-2xl bg-slate-200/60 animate-pulse"
                    />
                  ))}
                </div>
              ) : searchResults.length === 0 ? (
                <p className="text-sm opacity-70">
                  {isBn ? 'কোনো ফলাফল পাওয়া যায়নি।' : 'No works found.'}
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                  {searchResults.map((item) => (
                    <Link
                      key={item.pageId}
                      href={`/ebooks/read?title=${encodeURIComponent(item.title)}`}
                      className="rounded-2xl border border-slate-200/80 bg-white/80 hover:border-[#0d6efd] p-4 transition-all flex flex-col justify-between"
                    >
                      <div>
                        <h3 className="text-sm font-bold text-slate-900 line-clamp-2">
                          {item.title}
                        </h3>
                        {item.snippet && (
                          <p className="text-xs text-slate-600 line-clamp-2 mt-1.5">
                            {item.snippet}...
                          </p>
                        )}
                      </div>
                      <span className="text-xs font-bold text-[#0d6efd] mt-3 inline-flex items-center gap-1">
                        {isBn ? 'পড়ুন' : 'Read Now'} <ChevronRight className="w-3.5 h-3.5" />
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </section>
          </div>
        ) : loadingPage ? (
          <div className={`rounded-3xl border p-8 space-y-4 animate-pulse ${cardClasses}`}>
            <div className="h-8 bg-slate-300/50 rounded w-1/2" />
            <div className="h-4 bg-slate-300/40 rounded w-full" />
            <div className="h-4 bg-slate-300/40 rounded w-5/6" />
            <div className="h-4 bg-slate-300/40 rounded w-4/5" />
          </div>
        ) : pageError || !pageData ? (
          <div className={`rounded-3xl border p-10 text-center space-y-3 ${cardClasses}`}>
            <p className="text-base font-bold">
              {isBn ? 'দুঃখিত, এই বই/রচনাটি পাওয়া যায়নি।' : 'Sorry, this work was not found.'}
            </p>
            <Link
              href="/ebooks/read"
              className="inline-block px-5 py-2.5 rounded-xl bg-[#0F2C59] text-white text-xs font-bold"
            >
              {isBn ? 'সব বাংলা বই দেখুন' : 'Browse Bengali Works'}
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-6 items-start">
            {/* Article / Book Body */}
            <article className={`rounded-3xl border p-6 sm:p-10 shadow-sm ${cardClasses}`}>
              <div className="flex items-center justify-between gap-3 pb-5 mb-6 border-b border-current/10">
                <h1 className={`text-2xl sm:text-3xl font-bold leading-snug ${theme === 'light' ? 'text-[#0F2C59]' : ''}`}>
                  {pageData.displayTitle}
                </h1>
                {pageData.chapters.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowChapters((v) => !v)}
                    className="lg:hidden inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-current/20 text-xs font-semibold"
                  >
                    <List className="w-4 h-4" />
                    {isBn ? 'সূচিপত্র' : 'Chapters'}
                  </button>
                )}
              </div>

              <div
                style={{ fontSize: `${fontSize}px`, lineHeight: 1.9 }}
                className="prose max-w-none prose-headings:font-bold prose-a:text-[#0d6efd] prose-a:no-underline hover:prose-a:underline [&_p]:mb-4 [&_h2]:text-xl [&_h2]:mt-6 [&_h2]:mb-3 [&_h3]:text-lg [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5"
                dangerouslySetInnerHTML={{ __html: pageData.html }}
              />

              <div className="mt-10 pt-6 border-t border-current/10 flex flex-wrap items-center justify-between gap-3">
                <Link
                  href="/ebooks/read"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-current/20 text-xs font-bold"
                >
                  <ChevronLeft className="w-4 h-4" />
                  {isBn ? 'অন্য বই পড়ুন' : 'Read Another Book'}
                </Link>
                <button
                  type="button"
                  onClick={() => setDonateOpen(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#C8102E] text-white text-xs font-bold"
                >
                  <Heart className="w-3.5 h-3.5 fill-white" />
                  {isBn ? 'ফ্রি লাইব্রেরিতে অনুদান দিন' : 'Support Free Library'}
                </button>
              </div>
            </article>

            {/* Chapters / Table of Contents */}
            {pageData.chapters.length > 0 && showChapters && (
              <aside className={`rounded-3xl border p-5 shadow-sm lg:sticky lg:top-20 ${cardClasses}`}>
                <h2 className="text-sm font-bold flex items-center gap-2 mb-3 pb-2 border-b border-current/10">
                  <List className="w-4 h-4 text-[#0d6efd]" />
                  {isBn ? 'সূচিপত্র / অধ্যায়সমূহ' : 'Chapters / Sections'}
                </h2>
                <div className="max-h-[60vh] overflow-y-auto space-y-1.5 pr-1">
                  {pageData.chapters.map((ch) => (
                    <Link
                      key={ch}
                      href={`/ebooks/read?title=${encodeURIComponent(ch)}`}
                      className={`block px-3 py-2 rounded-xl text-xs font-medium transition-colors ${
                        ch === pageData.title
                          ? 'bg-[#0F2C59] text-white font-bold'
                          : 'hover:bg-current/5'
                      }`}
                    >
                      {ch.includes('/') ? ch.split('/').slice(1).join(' / ') : ch}
                    </Link>
                  ))}
                </div>
              </aside>
            )}
          </div>
        )}
      </div>

      <DonateSupportModal
        open={donateOpen}
        onClose={() => setDonateOpen(false)}
        bookTitle={pageData?.displayTitle || activeTitle}
      />
    </div>
  );
}
