'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { BookOpen, Download, Trash2, Bookmark } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import {
  getSavedEbooks,
  removeSavedEbook,
  SAVED_EBOOKS_EVENT,
  type SavedEbookItem,
} from '@/lib/savedEbooks';

export default function SavedEbooksPage() {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';
  const [books, setBooks] = useState<SavedEbookItem[]>([]);

  useEffect(() => {
    const sync = () => setBooks(getSavedEbooks());
    sync();
    window.addEventListener(SAVED_EBOOKS_EVENT, sync);
    return () => window.removeEventListener(SAVED_EBOOKS_EVENT, sync);
  }, []);

  return (
    <div className="space-y-6">
      <div className="rounded-3xl bg-white border border-gray-100 shadow-sm p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-blue-50 text-[#0d6efd] flex items-center justify-center">
            <Bookmark className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-gray-900">
              {isBn ? 'সংরক্ষিত ই-বুক' : 'Saved E-Books'} ({books.length})
            </h1>
            <p className="text-xs text-gray-500 mt-0.5">
              {isBn
                ? 'আপনার বুকমার্ক করা সব ফ্রি ই-বুক এখান থেকে পড়ুন বা ডাউনলোড করুন'
                : 'Read or download all your bookmarked free e-books'}
            </p>
          </div>
        </div>
        <Link
          href="/ebooks"
          className="px-4 py-2.5 rounded-xl bg-[#0F2C59] text-white text-xs font-bold hover:opacity-95 transition-opacity"
        >
          {isBn ? 'আরও ই-বুক খুঁজুন' : 'Browse E-Book Library'}
        </Link>
      </div>

      {books.length === 0 ? (
        <div className="rounded-3xl bg-white border border-gray-100 p-12 text-center space-y-3 shadow-sm">
          <BookOpen className="w-10 h-10 text-gray-300 mx-auto" />
          <p className="text-sm font-semibold text-gray-700">
            {isBn
              ? 'এখনো কোনো ই-বুক সংরক্ষণ করা হয়নি।'
              : 'No saved e-books yet.'}
          </p>
          <p className="text-xs text-gray-500">
            {isBn
              ? 'ফ্রি ই-বুক লাইব্রেরি থেকে যেকোনো বইয়ের বুকমার্ক আইকনে ক্লিক করে সংরক্ষণ করুন।'
              : 'Click the bookmark icon on any book in the Free E-Book Library to save it here.'}
          </p>
          <Link
            href="/ebooks"
            className="inline-block mt-2 px-5 py-2.5 rounded-xl bg-[#0d6efd] text-white text-xs font-bold"
          >
            {isBn ? 'ই-বুক লাইব্রেরিতে যান' : 'Go to E-Book Library'}
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {books.map((book) => (
            <div
              key={book.workId}
              className="rounded-2xl bg-white border border-gray-100 p-4 shadow-sm hover:shadow-md transition-all flex gap-3.5"
            >
              <Link
                href={
                  book.workId.startsWith('ws:')
                    ? book.readUrl || `/ebooks/read?title=${encodeURIComponent(book.title)}`
                    : `/ebooks/${encodeURIComponent(book.workId)}`
                }
                className="w-20 h-28 rounded-xl overflow-hidden bg-gray-100 shrink-0"
              >
                <img
                  src={book.coverUrl || '/images/demo/book-placeholder.jpg'}
                  alt={book.title}
                  className="w-full h-full object-cover"
                />
              </Link>
              <div className="min-w-0 flex-1 flex flex-col">
                <Link
                  href={
                    book.workId.startsWith('ws:')
                      ? book.readUrl || `/ebooks/read?title=${encodeURIComponent(book.title)}`
                      : `/ebooks/${encodeURIComponent(book.workId)}`
                  }
                  className="text-sm font-bold text-gray-900 line-clamp-2 hover:text-[#0d6efd]"
                >
                  {book.title}
                </Link>
                <p className="text-xs text-gray-500 truncate mt-1">
                  {book.authors?.join(', ') || (isBn ? 'অজানা লেখক' : 'Unknown Author')}
                </p>

                <div className="mt-auto pt-3 flex items-center gap-2">
                  <Link
                    href={
                      book.workId.startsWith('ws:')
                        ? book.readUrl || `/ebooks/read?title=${encodeURIComponent(book.title)}`
                        : `/ebooks/${encodeURIComponent(book.workId)}`
                    }
                    className="px-3 py-1.5 rounded-lg bg-[#0F2C59] text-white text-xs font-semibold hover:opacity-95"
                  >
                    {isBn ? 'পড়ুন' : 'Read'}
                  </Link>
                  {book.pdfUrl && (
                    <a
                      href={book.pdfUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200"
                      title={isBn ? 'PDF ডাউনলোড' : 'Download PDF'}
                    >
                      <Download className="w-3.5 h-3.5" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => setBooks(removeSavedEbook(book.workId))}
                    className="ml-auto p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                    title={isBn ? 'সরান' : 'Remove'}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
