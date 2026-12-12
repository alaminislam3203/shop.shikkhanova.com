'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { BookOpen, ArrowRight, Download } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';

interface FeaturedEbook {
  workId: string;
  title: string;
  authors: string[];
  coverUrl: string;
  isFreeDownload: boolean;
}

export default function EbookLibrarySection() {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';
  const [books, setBooks] = useState<FeaturedEbook[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch('/api/backend/ebooks/openlibrary/search?subject=bengali&sort=top&limit=6')
      .then((res) => res.json())
      .then((data) => {
        if (active && Array.isArray(data?.books)) {
          setBooks(data.books);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (!loading && books.length === 0) return null;

  return (
    <section className="max-w-7xl mx-auto px-5 py-4">
      <div className="rounded-3xl bg-white border border-slate-200 p-5 sm:p-7 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0d6efd] bg-blue-50 px-3 py-1 rounded-full mb-2">
              <BookOpen className="w-3.5 h-3.5" />
              {isBn ? 'ফ্রি ডিজিটাল লাইব্রেরি' : 'Free Digital Library'}
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-[#0F2C59]">
              {isBn
                ? 'ফ্রি ই-বুক পড়ুন ও ডাউনলোড করুন'
                : 'Read & Download Free E-Books'}
            </h2>
          </div>
          <Link
            href="/ebooks"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0F2C59] text-white text-xs sm:text-sm font-bold hover:opacity-95 transition-opacity"
          >
            {isBn ? 'সব ই-বুক দেখুন' : 'Explore Library'}
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="animate-pulse">
                <div className="aspect-[3/4] rounded-xl bg-slate-200 mb-2" />
                <div className="h-3 bg-slate-200 rounded w-3/4 mb-1" />
                <div className="h-2.5 bg-slate-100 rounded w-1/2" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-4">
            {books.map((book) => (
              <Link
                key={book.workId}
                href={`/ebooks/${encodeURIComponent(book.workId)}`}
                className="group flex flex-col rounded-2xl border border-slate-100 bg-slate-50/60 p-2.5 hover:bg-white hover:shadow-md transition-all"
              >
                <div className="aspect-[3/4] rounded-xl overflow-hidden bg-slate-200 mb-2.5 relative">
                  <img
                    src={book.coverUrl}
                    alt={book.title}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  {book.isFreeDownload && (
                    <span className="absolute bottom-1.5 left-1.5 inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-bold">
                      <Download className="w-2.5 h-2.5" />
                      PDF
                    </span>
                  )}
                </div>
                <h3 className="text-xs font-bold text-slate-900 line-clamp-2 group-hover:text-[#0d6efd]">
                  {book.title}
                </h3>
                <p className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">
                  {book.authors.join(', ') || (isBn ? 'অজানা লেখক' : 'Unknown')}
                </p>
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
