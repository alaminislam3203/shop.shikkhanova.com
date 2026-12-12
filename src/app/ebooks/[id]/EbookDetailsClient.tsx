'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  Download,
  Heart,
  Sparkles,
  ExternalLink,
  ArrowLeft,
  Loader2,
  X,
  ShoppingBag,
  FileText,
  Bookmark,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useLanguage } from '@/context/LanguageContext';
import DonateSupportModal from '@/components/DonateSupportModal';
import type { Product } from '@/lib/api-services';
import { getProductName } from '@/lib/language';
import { isEbookSaved, toggleSavedEbook } from '@/lib/savedEbooks';

export interface BookWorkDetail {
  workId: string;
  title: string;
  subtitle?: string;
  description?: string;
  authors: string[];
  subjects: string[];
  coverUrl: string;
  firstPublishDate?: string;
  publishers: string[];
  numberOfPages?: number;
  isbn?: string;
  ia?: string;
  embedReaderUrl?: string;
  readUrl: string;
  pdfUrl?: string;
  epubUrl?: string;
}

export default function EbookDetailsClient({
  book,
  relatedStoreProducts,
}: {
  book: BookWorkDetail;
  relatedStoreProducts: Product[];
}) {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';

  const [readerOpen, setReaderOpen] = useState(false);
  const [donateOpen, setDonateOpen] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiSummary, setAiSummary] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setSaved(isEbookSaved(book.workId));
  }, [book.workId]);

  const handleToggleSave = () => {
    const res = toggleSavedEbook({
      workId: book.workId,
      title: book.title,
      authors: book.authors,
      coverUrl: book.coverUrl,
      isFreeDownload: Boolean(book.pdfUrl),
      pdfUrl: book.pdfUrl,
      readUrl: book.readUrl,
    });
    setSaved(res.saved);
    toast.success(
      res.saved
        ? isBn
          ? 'বইটি সংরক্ষিত তালিকায় যোগ হয়েছে'
          : 'Saved to your reading list'
        : isBn
          ? 'সংরক্ষিত তালিকা থেকে সরানো হয়েছে'
          : 'Removed from saved books',
    );
  };

  const handleGenerateAiSummary = async () => {
    setAiLoading(true);
    try {
      const res = await fetch('/api/backend/ebooks/ai-summary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: book.title,
          authors: book.authors,
          description: book.description,
          subjects: book.subjects,
          lang,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.summary) {
        throw new Error(json.message || 'Failed');
      }
      setAiSummary(json.summary);
    } catch {
      toast.error(
        isBn
          ? 'AI সারসংক্ষেপ তৈরি করা যায়নি। একটু পর আবার চেষ্টা করুন।'
          : 'Could not generate AI summary right now.',
      );
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F6F9] py-8 pb-16">
      <div className="max-w-6xl mx-auto px-5 space-y-8">
        {/* Breadcrumb */}
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <Link href="/" className="hover:text-[#0F2C59] font-medium">
              {isBn ? 'হোম' : 'Home'}
            </Link>
            <span>/</span>
            <Link href="/ebooks" className="hover:text-[#0F2C59] font-medium">
              {isBn ? 'ই-বুক লাইব্রেরি' : 'E-Book Library'}
            </Link>
            <span>/</span>
            <span className="text-slate-900 font-semibold line-clamp-1 max-w-[220px]">
              {book.title}
            </span>
          </div>

          <Link
            href="/ebooks"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F2C59] hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            {isBn ? 'লাইব্রেরিতে ফিরে যান' : 'Back to Library'}
          </Link>
        </div>

        {/* Main Book Card */}
        <div className="rounded-3xl bg-white border border-slate-200 p-6 md:p-8 shadow-sm grid grid-cols-1 md:grid-cols-[260px_1fr] gap-8">
          {/* Cover */}
          <div className="space-y-3">
            <div className="aspect-[3/4] rounded-2xl overflow-hidden bg-slate-100 border border-slate-200 shadow-sm">
              <img
                src={book.coverUrl}
                alt={book.title}
                className="w-full h-full object-cover"
              />
            </div>
            <button
              type="button"
              onClick={handleToggleSave}
              className={`w-full py-2.5 px-4 rounded-xl border text-xs font-bold transition-colors flex items-center justify-center gap-2 ${
                saved
                  ? 'bg-amber-50 text-amber-800 border-amber-300'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              <Bookmark className={`w-4 h-4 ${saved ? 'fill-amber-500 text-amber-500' : ''}`} />
              {saved
                ? isBn
                  ? 'সংরক্ষিত আছে'
                  : 'Saved in Library'
                : isBn
                  ? 'বইটি সংরক্ষণ করুন'
                  : 'Save for Later'}
            </button>
            <button
              type="button"
              onClick={() => setDonateOpen(true)}
              className="w-full py-2.5 px-4 rounded-xl bg-rose-50 text-[#C8102E] border border-rose-200 text-xs font-bold hover:bg-rose-100 transition-colors flex items-center justify-center gap-2"
            >
              <Heart className="w-4 h-4 fill-[#C8102E]" />
              {isBn ? 'অনুদান দিন (Support)' : 'Donate / Support'}
            </button>
          </div>

          {/* Info & Actions */}
          <div className="space-y-5">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-[#0d6efd] text-xs font-bold mb-2">
                <BookOpen className="w-3.5 h-3.5" />
                {isBn ? 'ফ্রি ডিজিটাল বই' : 'Free Digital Book'}
              </span>
              <h1 className="text-2xl md:text-3xl font-bold text-slate-900 leading-snug">
                {book.title}
              </h1>
              {book.subtitle && (
                <p className="text-sm text-slate-500 mt-1">{book.subtitle}</p>
              )}
              <p className="text-sm font-semibold text-[#0F2C59] mt-2">
                {isBn ? 'লেখক: ' : 'By '}
                {book.authors.length > 0
                  ? book.authors.join(', ')
                  : isBn
                    ? 'অজানা লেখক'
                    : 'Unknown Author'}
              </p>
            </div>

            {/* Metadata Pills */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {book.firstPublishDate && (
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                  <p className="text-[11px] text-slate-500">
                    {isBn ? 'প্রকাশকাল' : 'Published'}
                  </p>
                  <p className="text-xs font-bold text-slate-900 mt-0.5">
                    {book.firstPublishDate}
                  </p>
                </div>
              )}
              {book.numberOfPages && (
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                  <p className="text-[11px] text-slate-500">
                    {isBn ? 'পৃষ্ঠা সংখ্যা' : 'Pages'}
                  </p>
                  <p className="text-xs font-bold text-slate-900 mt-0.5">
                    {book.numberOfPages}
                  </p>
                </div>
              )}
              {book.publishers.length > 0 && (
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                  <p className="text-[11px] text-slate-500">
                    {isBn ? 'প্রকাশনী' : 'Publisher'}
                  </p>
                  <p className="text-xs font-bold text-slate-900 mt-0.5 truncate">
                    {book.publishers[0]}
                  </p>
                </div>
              )}
              {book.isbn && (
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                  <p className="text-[11px] text-slate-500">ISBN</p>
                  <p className="text-xs font-bold text-slate-900 mt-0.5 truncate">
                    {book.isbn}
                  </p>
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap gap-3 pt-1">
              {book.embedReaderUrl ? (
                <button
                  type="button"
                  onClick={() => setReaderOpen((v) => !v)}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#0F2C59] text-white text-sm font-bold shadow hover:opacity-95 transition-opacity"
                >
                  <BookOpen className="w-4 h-4" />
                  {readerOpen
                    ? isBn
                      ? 'রিডার বন্ধ করুন'
                      : 'Close Reader'
                    : isBn
                      ? 'অনলাইনে পড়ুন'
                      : 'Read Online'}
                </button>
              ) : (
                <a
                  href={book.readUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#0F2C59] text-white text-sm font-bold shadow hover:opacity-95 transition-opacity"
                >
                  <ExternalLink className="w-4 h-4" />
                  {isBn ? 'অনলাইনে প্রিভিউ পড়ুন' : 'Read / Preview'}
                </a>
              )}

              {book.pdfUrl && (
                <a
                  href={book.pdfUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-emerald-600 text-white text-sm font-bold shadow hover:bg-emerald-700 transition-colors"
                >
                  <Download className="w-4 h-4" />
                  {isBn ? 'বইটি ডাউনলোড করুন (PDF)' : 'Download Book (PDF)'}
                </a>
              )}

              {book.epubUrl && (
                <a
                  href={book.epubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-white border border-slate-300 text-slate-800 text-sm font-bold hover:bg-slate-50 transition-colors"
                >
                  <FileText className="w-4 h-4" />
                  {isBn ? 'ePub ডাউনলোড' : 'Download ePub'}
                </a>
              )}

              <button
                type="button"
                onClick={handleGenerateAiSummary}
                disabled={aiLoading}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-violet-600 text-white text-sm font-bold shadow hover:bg-violet-700 transition-colors disabled:opacity-60"
              >
                {aiLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Sparkles className="w-4 h-4" />
                )}
                {isBn
                  ? 'AI দিয়ে বাংলা সারসংক্ষেপ দেখুন'
                  : 'AI Book Summary'}
              </button>
            </div>

            {/* AI Summary Output */}
            {aiSummary && (
              <div className="rounded-2xl bg-violet-50 border border-violet-200 p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-violet-800 flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4" />
                    {isBn ? 'AI বইয়ের সারসংক্ষেপ' : 'AI Book Summary'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setAiSummary('')}
                    className="text-violet-500 hover:text-violet-700"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="text-sm text-slate-800 whitespace-pre-line leading-relaxed">
                  {aiSummary}
                </div>
              </div>
            )}

            {/* Description */}
            {book.description && (
              <div className="pt-2 border-t border-slate-100">
                <h2 className="text-sm font-bold text-slate-900 mb-1.5">
                  {isBn ? 'বই সম্পর্কে' : 'About this Book'}
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                  {book.description}
                </p>
              </div>
            )}

            {/* Subjects */}
            {book.subjects.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {book.subjects.map((sub) => (
                  <Link
                    key={sub}
                    href={`/ebooks?q=${encodeURIComponent(sub)}`}
                    className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-[11px] font-medium hover:bg-slate-200"
                  >
                    {sub}
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Embedded Interactive Reader */}
        {readerOpen && book.embedReaderUrl && (
          <div className="rounded-3xl bg-white border border-slate-200 p-4 shadow-sm">
            <div className="flex items-center justify-between mb-3 px-2">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-[#0F2C59]" />
                {isBn ? 'অনলাইন বুক রিডার' : 'Online Book Reader'} — {book.title}
              </h2>
              <button
                type="button"
                onClick={() => setReaderOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <iframe
              src={book.embedReaderUrl}
              title={book.title}
              className="w-full h-[650px] rounded-2xl border border-slate-200"
              allowFullScreen
            />
          </div>
        )}

        {/* Cross-Sell: Related Store Books */}
        {relatedStoreProducts && relatedStoreProducts.length > 0 && (
          <section className="rounded-3xl bg-white border border-slate-200 p-6 shadow-sm">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold text-[#0F2C59] flex items-center gap-2">
                <ShoppingBag className="w-5 h-5 text-[#C8102E]" />
                {isBn
                  ? 'আমাদের শপ থেকে প্রিন্ট বই ও শিক্ষা উপকরণ কিনুন'
                  : 'Buy Print Books & Study Supplies'}
              </h2>
              <Link
                href="/products"
                className="text-xs font-semibold text-[#0d6efd] hover:underline"
              >
                {isBn ? 'সব দেখুন →' : 'View All →'}
              </Link>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {relatedStoreProducts.slice(0, 4).map((p) => (
                <Link
                  key={p.id}
                  href={`/products/${p.sku || p.id}`}
                  className="group rounded-2xl border border-slate-200 p-3 hover:shadow-md transition-all flex flex-col"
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
      </div>

      <DonateSupportModal
        open={donateOpen}
        onClose={() => setDonateOpen(false)}
        bookTitle={book.title}
      />
    </div>
  );
}
