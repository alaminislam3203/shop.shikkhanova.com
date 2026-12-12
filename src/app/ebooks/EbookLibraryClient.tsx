'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import PopularCategoriesSection from '@/components/PopularCategoriesSection';
import PopularAuthorsSection from '@/components/PopularAuthorsSection';
import {
  BookOpen,
  Search,
  Download,
  Heart,
  Bookmark,
  Send,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  ExternalLink,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useLanguage } from '@/context/LanguageContext';
import DonateSupportModal from '@/components/DonateSupportModal';
import type { Product } from '@/lib/api-services';
import { getProductName } from '@/lib/language';
import {
  getSavedEbooks,
  SAVED_EBOOKS_EVENT,
  toggleSavedEbook,
  type SavedEbookItem,
} from '@/lib/savedEbooks';

interface OpenLibraryBook {
  workId: string;
  title: string;
  authors: string[];
  firstPublishYear?: number;
  coverUrl: string;
  ia?: string;
  hasFulltext: boolean;
  isFreeDownload: boolean;
  readUrl?: string;
  pdfUrl?: string;
  epubUrl?: string;
  subjects: string[];
}

const SUBJECTS = [
  { id: 'bengali', bn: 'বাংলা বই', en: 'Bengali Books' },
  { id: 'science', bn: 'বিজ্ঞান', en: 'Science' },
  { id: 'mathematics', bn: 'গণিত', en: 'Mathematics' },
  { id: 'physics', bn: 'পদার্থবিজ্ঞান', en: 'Physics' },
  { id: 'chemistry', bn: 'রসায়ন', en: 'Chemistry' },
  { id: 'biology', bn: 'জীববিজ্ঞান', en: 'Biology' },
  { id: 'computer_science', bn: 'প্রোগ্রামিং ও কম্পিউটার', en: 'Computer Science' },
  { id: 'fiction', bn: 'গল্প ও উপন্যাস', en: 'Fiction & Novels' },
  { id: 'history', bn: 'ইতিহাস', en: 'History' },
  { id: 'islam', bn: 'ইসলামিক ও ধর্মীয়', en: 'Islamic & Religion' },
  { id: 'business', bn: 'ব্যবসা ও অর্থনীতি', en: 'Business & Economics' },
  { id: 'literature', bn: 'সাহিত্য', en: 'Literature' },
  { id: 'children', bn: 'শিশু-কিশোর', en: 'Children' },
];

export default function EbookLibraryClient({
  storeEbooks,
}: {
  storeEbooks: Product[];
}) {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';
  const searchParams = useSearchParams();

  const [subject, setSubject] = useState('bengali');
  const [searchInput, setSearchInput] = useState('');
  const [activeQuery, setActiveQuery] = useState('');
  const [activeAuthor, setActiveAuthor] = useState('');
  const [activeAuthorLabel, setActiveAuthorLabel] = useState('');
  const [page, setPage] = useState(1);
  const [books, setBooks] = useState<OpenLibraryBook[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [savedBooks, setSavedBooks] = useState<SavedEbookItem[]>([]);
  const [showSavedOnly, setShowSavedOnly] = useState(false);
  const resultsRef = useRef<HTMLDivElement>(null);

  const scrollToResults = () => {
    setTimeout(() => {
      resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  useEffect(() => {
    const syncSaved = () => setSavedBooks(getSavedEbooks());
    syncSaved();
    window.addEventListener(SAVED_EBOOKS_EVENT, syncSaved);
    return () => window.removeEventListener(SAVED_EBOOKS_EVENT, syncSaved);
  }, []);

  const handleToggleSave = (book: OpenLibraryBook) => {
    const { saved, list } = toggleSavedEbook({
      workId: book.workId,
      title: book.title,
      authors: book.authors,
      coverUrl: book.coverUrl,
      isFreeDownload: book.isFreeDownload,
      pdfUrl: book.pdfUrl,
      readUrl: book.readUrl,
    });
    setSavedBooks(list);
    toast.success(
      saved
        ? isBn
          ? 'সংরক্ষিত তালিকায় যোগ হয়েছে'
          : 'Saved to your reading list'
        : isBn
          ? 'সংরক্ষিত তালিকা থেকে সরানো হয়েছে'
          : 'Removed from saved books',
    );
  };

  const [donateOpen, setDonateOpen] = useState(false);
  const [requestOpen, setRequestOpen] = useState(false);
  const [reqTitle, setReqTitle] = useState('');
  const [reqAuthor, setReqAuthor] = useState('');
  const [reqSubmitting, setReqSubmitting] = useState(false);

  useEffect(() => {
    const qParam = searchParams.get('q')?.trim() || '';
    const authorParam = searchParams.get('author')?.trim() || '';
    const authorBnParam = searchParams.get('authorBn')?.trim() || '';
    if (authorParam) {
      setActiveAuthor(authorParam);
      setActiveAuthorLabel(authorBnParam || authorParam);
      setActiveQuery('');
      setSearchInput('');
      setShowSavedOnly(false);
      setPage(1);
      scrollToResults();
    } else if (qParam) {
      setActiveQuery(qParam);
      setSearchInput(qParam);
      setActiveAuthor('');
      setActiveAuthorLabel('');
      setShowSavedOnly(false);
      setPage(1);
      scrollToResults();
    }
  }, [searchParams]);

  const fetchBooks = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: '24',
      });
      if (activeAuthor) {
        params.set('author', activeAuthor);
      } else if (activeQuery) {
        params.set('q', activeQuery);
      } else {
        params.set('subject', subject);
      }
      const res = await fetch(`/api/backend/ebooks/openlibrary/search?${params}`);
      const json = await res.json();
      setBooks(Array.isArray(json.books) ? json.books : []);
      setTotal(Number(json.total || 0));
    } catch {
      setBooks([]);
    } finally {
      setLoading(false);
    }
  }, [subject, activeQuery, activeAuthor, page]);

  useEffect(() => {
    fetchBooks();
  }, [fetchBooks]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    setShowSavedOnly(false);
    setActiveAuthor('');
    setActiveAuthorLabel('');
    setActiveQuery(searchInput.trim());
    scrollToResults();
  };

  const handleSelectAuthor = (nameEn: string, nameBn: string) => {
    setPage(1);
    setShowSavedOnly(false);
    setActiveQuery('');
    setSearchInput('');
    setActiveAuthor(nameEn);
    setActiveAuthorLabel(isBn ? nameBn : nameEn);
    scrollToResults();
  };

  const handleSelectCategory = (query: string) => {
    setPage(1);
    setShowSavedOnly(false);
    setActiveAuthor('');
    setActiveAuthorLabel('');
    setActiveQuery(query);
    setSearchInput(query);
    scrollToResults();
  };

  const handleRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reqTitle.trim()) return;
    setReqSubmitting(true);
    try {
      await fetch('/api/backend/ebooks/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bookTitle: reqTitle, authorName: reqAuthor }),
      });
      toast.success(
        isBn
          ? 'আপনার বইয়ের রিকোয়েস্ট গ্রহণ করা হয়েছে!'
          : 'Book request submitted successfully!',
      );
      setReqTitle('');
      setReqAuthor('');
      setRequestOpen(false);
    } catch {
      toast.error(isBn ? 'রিকোয়েস্ট পাঠানো যায়নি' : 'Failed to submit request');
    } finally {
      setReqSubmitting(false);
    }
  };

  const savedIdSet = new Set(savedBooks.map((b) => b.workId));
  const visibleBooks: OpenLibraryBook[] = showSavedOnly
    ? savedBooks.map((b) => ({
        workId: b.workId,
        title: b.title,
        authors: b.authors,
        coverUrl: b.coverUrl,
        hasFulltext: Boolean(b.pdfUrl || b.readUrl),
        isFreeDownload: Boolean(b.isFreeDownload),
        pdfUrl: b.pdfUrl,
        readUrl: b.readUrl,
        subjects: [],
      }))
    : books;

  return (
    <div className="min-h-screen bg-[#F4F6F9] pb-16">
      {/* Hero Banner */}
      <section className="bg-[#0F2C59] text-white py-10 md:py-14">
        <div className="max-w-7xl mx-auto px-5">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-xs font-semibold mb-3">
                <BookOpen className="w-4 h-4 text-amber-300" />
                {isBn
                  ? 'উন্মুক্ত ডিজিটাল ই-বুক লাইব্রেরি'
                  : 'Open Digital E-Book Library'}
              </div>
              <h1 className="text-2xl sm:text-4xl font-bold leading-tight">
                {isBn
                  ? 'লক্ষ লক্ষ বই পড়ুন ও ডাউনলোড করুন সম্পূর্ণ ফ্রি!'
                  : 'Read & Download Millions of Free E-Books'}
              </h1>
              <p className="text-sm sm:text-base text-white/80 mt-2.5">
                {isBn
                  ? 'বিজ্ঞান, গণিত, প্রোগ্রামিং, সাহিত্য, ইতিহাস, ইসলামিক ও একাডেমিক সব ধরনের বই — অনলাইনে পড়ুন, PDF ডাউনলোড করুন এবং AI বাংলা সারসংক্ষেপ দেখুন।'
                  : 'Explore Science, Math, Programming, Fiction, History, and Academic e-books powered by Open Library alongside Shikkha Nova Shop books.'}
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <Link
                href="/ebooks/read"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-amber-400 text-slate-900 text-sm font-bold shadow-lg hover:bg-amber-300 transition-colors"
              >
                <BookOpen className="w-4 h-4" />
                {isBn ? 'বাংলা টেক্সট পড়ুন (ব্লগ ভিউ)' : 'Read Bengali Text'}
              </Link>
              <button
                type="button"
                onClick={() => setDonateOpen(true)}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#C8102E] text-white text-sm font-bold shadow-lg hover:opacity-95 transition-opacity"
              >
                <Heart className="w-4 h-4 fill-white" />
                {isBn ? 'অনুদান দিন' : 'Donate / Support'}
              </button>
              <button
                type="button"
                onClick={() => setRequestOpen(true)}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white text-[#0F2C59] text-sm font-bold shadow hover:bg-slate-100 transition-colors"
              >
                <Send className="w-4 h-4" />
                {isBn ? 'বই রিকোয়েস্ট করুন' : 'Request a Book'}
              </button>
            </div>
          </div>

          {/* Search Bar */}
          <form
            onSubmit={handleSearch}
            className="mt-7 flex flex-col sm:flex-row gap-3 max-w-3xl"
          >
            <div className="relative flex-1">
              <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder={
                  isBn
                    ? 'বইয়ের নাম, লেখক বা ISBN লিখে খুঁজুন (যেমন: Physics, Python, Shakespeare)...'
                    : 'Search by book title, author or ISBN (e.g. Physics, Python, History)...'
                }
                className="w-full h-12 pl-11 pr-4 rounded-xl bg-white text-slate-900 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-amber-300"
              />
            </div>
            <button
              type="submit"
              className="h-12 px-7 rounded-xl bg-[#0d6efd] text-white text-sm font-bold hover:bg-blue-600 transition-colors shrink-0"
            >
              {isBn ? 'বই খুঁজুন' : 'Search Books'}
            </button>
          </form>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-5 mt-8 space-y-10">
        {/* Store E-Books Section (if any in DB) */}
        {storeEbooks && storeEbooks.length > 0 && (
          <section>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-[#0F2C59] flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-[#C8102E]" />
                {isBn
                  ? 'শিক্ষানোভা শপের নিজস্ব ই-বুক ও বাংলা বই'
                  : 'Shikkha Nova Shop E-Books'}
              </h2>
              <Link
                href="/products"
                className="text-xs font-semibold text-[#0d6efd] hover:underline"
              >
                {isBn ? 'সব শপ বই দেখুন →' : 'View All Shop Books →'}
              </Link>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {storeEbooks.slice(0, 6).map((p) => (
                <Link
                  key={p.id}
                  href={`/products/${p.sku || p.id}`}
                  className="group bg-white rounded-2xl border border-slate-200 p-3 hover:shadow-md transition-all flex flex-col"
                >
                  <div className="aspect-[3/4] rounded-xl overflow-hidden bg-slate-100 mb-2.5">
                    <img
                      src={p.images?.[0]?.url || '/images/demo/book-placeholder.jpg'}
                      alt={getProductName(p, lang)}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                  <h3 className="text-xs font-bold text-slate-900 line-clamp-2">
                    {getProductName(p, lang)}
                  </h3>
                  <p className="text-xs font-bold text-[#C8102E] mt-auto pt-2">
                    ৳{p.discountPrice ?? p.price}
                  </p>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Subject Filter Chips */}
        <section ref={resultsRef} className="scroll-mt-24">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div className="flex flex-wrap gap-2">
              {SUBJECTS.map((sub) => {
                const active = !activeQuery && !showSavedOnly && subject === sub.id;
                return (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => {
                      setActiveQuery('');
                      setSearchInput('');
                      setActiveAuthor('');
                      setActiveAuthorLabel('');
                      setShowSavedOnly(false);
                      setSubject(sub.id);
                      setPage(1);
                    }}
                    className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all border ${
                      active
                        ? 'bg-[#0F2C59] text-white border-[#0F2C59] shadow-sm'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-[#0F2C59]'
                    }`}
                  >
                    {isBn ? sub.bn : sub.en}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setShowSavedOnly((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all ${
                showSavedOnly
                  ? 'bg-amber-50 text-amber-800 border-amber-300'
                  : 'bg-white text-slate-700 border-slate-200'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5" />
              {isBn
                ? `সংরক্ষিত (${savedBooks.length})`
                : `Saved (${savedBooks.length})`}
            </button>
          </div>

          {/* Status Bar */}
          <div className="flex items-center justify-between text-xs text-slate-500 mb-4">
            <span>
              {activeAuthor
                ? isBn
                  ? `লেখক "${activeAuthorLabel}" এর বই: ${total.toLocaleString()}টি ফলাফল`
                  : `Books by "${activeAuthorLabel}": ${total.toLocaleString()} results`
                : activeQuery
                  ? isBn
                    ? `"${activeQuery}" এর জন্য ফলাফল: ${total.toLocaleString()}টি বই`
                    : `Results for "${activeQuery}": ${total.toLocaleString()} books`
                  : isBn
                    ? `মোট উপলব্ধ বই: ${total.toLocaleString()}`
                    : `Available books: ${total.toLocaleString()}`}
            </span>
            {(activeQuery || activeAuthor) && (
              <div className="flex items-center gap-3">
                {activeAuthor && (
                  <Link
                    href={`/ebooks/read?q=${encodeURIComponent(activeAuthorLabel)}`}
                    className="text-xs font-bold text-[#0d6efd] hover:underline"
                  >
                    {isBn
                      ? `${activeAuthorLabel}-এর বাংলা টেক্সট বই পড়ুন →`
                      : `Read ${activeAuthorLabel} in Bengali Text →`}
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setActiveQuery('');
                    setSearchInput('');
                    setActiveAuthor('');
                    setActiveAuthorLabel('');
                    setPage(1);
                  }}
                  className="text-[#C8102E] font-semibold hover:underline"
                >
                  {isBn ? 'ফিল্টার মুছুন' : 'Clear filter'}
                </button>
              </div>
            )}
          </div>

          {/* Books Grid */}
          {loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {Array.from({ length: 12 }).map((_, i) => (
                <div
                  key={i}
                  className="bg-white rounded-2xl border border-slate-200 p-3 animate-pulse"
                >
                  <div className="aspect-[3/4] rounded-xl bg-slate-200 mb-3" />
                  <div className="h-3.5 bg-slate-200 rounded w-3/4 mb-2" />
                  <div className="h-3 bg-slate-100 rounded w-1/2" />
                </div>
              ))}
            </div>
          ) : visibleBooks.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-3">
              <BookOpen className="w-10 h-10 text-slate-300 mx-auto" />
              <p className="text-sm font-semibold text-slate-700">
                {isBn
                  ? 'এই সার্চ বা ফিল্টারে কোনো বই পাওয়া যায়নি।'
                  : 'No books found for this filter.'}
              </p>
              <button
                type="button"
                onClick={() => setRequestOpen(true)}
                className="px-4 py-2 rounded-xl bg-[#0F2C59] text-white text-xs font-bold"
              >
                {isBn ? 'এই বইটি রিকোয়েস্ট করুন' : 'Request This Book'}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {visibleBooks.map((book) => {
                const isSaved = savedIdSet.has(book.workId);
                return (
                  <div
                    key={book.workId}
                    className="group bg-white rounded-2xl border border-slate-200 p-3 hover:shadow-lg transition-all flex flex-col relative"
                  >
                    <button
                      type="button"
                      onClick={() => handleToggleSave(book)}
                      title={isBn ? 'বুকমার্ক করুন' : 'Save book'}
                      className={`absolute top-5 right-5 z-10 w-8 h-8 rounded-full flex items-center justify-center shadow transition-colors ${
                        isSaved
                          ? 'bg-amber-500 text-white'
                          : 'bg-white/90 text-slate-600 hover:text-amber-600'
                      }`}
                    >
                      <Bookmark
                        className={`w-4 h-4 ${isSaved ? 'fill-white' : ''}`}
                      />
                    </button>

                    <Link
                      href={`/ebooks/${encodeURIComponent(book.workId)}`}
                      className="block aspect-[3/4] rounded-xl overflow-hidden bg-slate-100 mb-3 relative"
                    >
                      <img
                        src={book.coverUrl}
                        alt={book.title}
                        loading="lazy"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      {book.isFreeDownload && (
                        <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded-md bg-emerald-600 text-white text-[10px] font-bold shadow">
                          {isBn ? 'ফ্রি PDF' : 'Free PDF'}
                        </span>
                      )}
                    </Link>

                    <Link
                      href={`/ebooks/${encodeURIComponent(book.workId)}`}
                      className="text-xs font-bold text-slate-900 line-clamp-2 hover:text-[#0d6efd] transition-colors"
                    >
                      {book.title}
                    </Link>
                    <p className="text-[11px] text-slate-500 line-clamp-1 mt-1">
                      {book.authors.join(', ') || (isBn ? 'অজানা লেখক' : 'Unknown Author')}
                    </p>

                    <div className="mt-auto pt-3 flex items-center gap-1.5">
                      <Link
                        href={`/ebooks/${encodeURIComponent(book.workId)}`}
                        className="flex-1 py-1.5 px-2 rounded-lg bg-[#0F2C59] text-white text-[11px] font-semibold text-center hover:opacity-95 transition-opacity"
                      >
                        {isBn ? 'বিস্তারিত ও পড়ুন' : 'Read / Details'}
                      </Link>
                      {book.pdfUrl ? (
                        <a
                          href={book.pdfUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={isBn ? 'PDF ডাউনলোড' : 'Download PDF'}
                          className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </a>
                      ) : (
                        <a
                          href={book.readUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={isBn ? 'Open Library-তে দেখুন' : 'Open on Open Library'}
                          className="p-1.5 rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Pagination */}
          {!showSavedOnly && total > 24 && (
            <div className="mt-8 flex items-center justify-center gap-3">
              <button
                type="button"
                disabled={page <= 1 || loading}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 disabled:opacity-40"
              >
                <ChevronLeft className="w-4 h-4" />
                {isBn ? 'পূর্ববর্তী' : 'Previous'}
              </button>
              <span className="text-xs font-bold text-slate-700 px-3">
                {isBn ? `পৃষ্ঠা ${page}` : `Page ${page}`}
              </span>
              <button
                type="button"
                disabled={books.length < 24 || loading}
                onClick={() => setPage((p) => p + 1)}
                className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 disabled:opacity-40"
              >
                {isBn ? 'পরবর্তী' : 'Next'}
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </section>
      </div>

      {/* Popular Authors & Categories in Shop Theme */}
      <div className="mt-8 space-y-4">
        <PopularAuthorsSection onSelectAuthor={handleSelectAuthor} />
        <PopularCategoriesSection onSelectCategory={handleSelectCategory} />
      </div>

      {/* Donate Modal */}
      <DonateSupportModal
        open={donateOpen}
        onClose={() => setDonateOpen(false)}
      />

      {/* Book Request Modal */}
      {requestOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          onClick={() => setRequestOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900">
                {isBn ? 'নতুন বই রিকোয়েস্ট করুন' : 'Request a Book'}
              </h3>
              <button
                type="button"
                onClick={() => setRequestOpen(false)}
                className="p-1 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleRequestSubmit} className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1.5">
                  {isBn ? 'বইয়ের নাম *' : 'Book Title *'}
                </label>
                <input
                  type="text"
                  required
                  value={reqTitle}
                  onChange={(e) => setReqTitle(e.target.value)}
                  placeholder={
                    isBn ? 'যেমন: এইচএসসি পদার্থবিজ্ঞান' : 'e.g. Calculus by Howard Anton'
                  }
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2C59]/20"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1.5">
                  {isBn ? 'লেখকের নাম (ঐচ্ছিক)' : 'Author Name (optional)'}
                </label>
                <input
                  type="text"
                  value={reqAuthor}
                  onChange={(e) => setReqAuthor(e.target.value)}
                  placeholder={isBn ? 'লেখকের নাম' : 'Author name'}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2C59]/20"
                />
              </div>
              <button
                type="submit"
                disabled={reqSubmitting}
                className="w-full py-2.5 rounded-xl bg-[#0F2C59] text-white text-sm font-bold hover:opacity-95 disabled:opacity-50"
              >
                {reqSubmitting
                  ? isBn
                    ? 'পাঠানো হচ্ছে...'
                    : 'Submitting...'
                  : isBn
                    ? 'রিকোয়েস্ট পাঠান'
                    : 'Submit Request'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
