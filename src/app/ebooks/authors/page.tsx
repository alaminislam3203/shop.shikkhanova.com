'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Search, User } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';

interface AuthorItem {
  id: string;
  nameBn: string;
  nameEn: string;
  imageUrl: string;
  bookCount?: number;
}

const BENGALI_ORDER = [
  'অ', 'আ', 'ই', 'ঈ', 'উ', 'ঊ', 'ঋ', 'এ', 'ঐ', 'ও', 'ঔ',
  'ক', 'খ', 'গ', 'ঘ', 'চ', 'ছ', 'জ', 'ঝ', 'ট', 'ঠ', 'ড', 'ঢ',
  'ত', 'থ', 'দ', 'ধ', 'ন', 'প', 'ফ', 'ব', 'ভ', 'ম', 'য', 'র',
  'ল', 'শ', 'ষ', 'স', 'হ',
];

function toBengaliNumber(n: number): string {
  const digits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  return String(n).replace(/\d/g, (d) => digits[Number(d)] || d);
}

export default function AllAuthorsPage() {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';
  const [authors, setAuthors] = useState<AuthorItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');

  useEffect(() => {
    let active = true;
    fetch('/api/backend/ebooks/authors?all=true')
      .then((res) => res.json())
      .then((data) => {
        if (active && Array.isArray(data?.authors)) {
          setAuthors(data.authors);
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

  const grouped = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = authors.filter(
      (a) =>
        !q ||
        a.nameBn.toLowerCase().includes(q) ||
        a.nameEn.toLowerCase().includes(q),
    );

    const map = new Map<string, AuthorItem[]>();
    for (const item of filtered) {
      const name = isBn ? item.nameBn : item.nameEn;
      const key = isBn ? name.trim().charAt(0) : name.trim().charAt(0).toUpperCase();
      const list = map.get(key) || [];
      list.push(item);
      map.set(key, list);
    }

    const entries = Array.from(map.entries());
    entries.sort(([a], [b]) => {
      if (!isBn) return a.localeCompare(b);
      const ia = BENGALI_ORDER.indexOf(a);
      const ib = BENGALI_ORDER.indexOf(b);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return a.localeCompare(b, 'bn');
    });

    return entries;
  }, [authors, query, isBn]);

  return (
    <div className="min-h-screen bg-[#F4F6F9] py-8 pb-16">
      <div className="max-w-6xl mx-auto px-5 space-y-8">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <Link
            href="/ebooks"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F2C59] hover:underline"
          >
            <ArrowLeft className="w-4 h-4" />
            {isBn ? 'ই-বুক লাইব্রেরিতে ফিরে যান' : 'Back to E-Book Library'}
          </Link>

          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={isBn ? 'লেখক খুঁজুন...' : 'Search authors...'}
              className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2C59]/20"
            />
          </div>
        </div>

        {/* Centered Title */}
        <div className="text-center">
          <h1 className="text-2xl sm:text-3xl font-bold text-[#0F2C59] inline-block pb-2 border-b-[3px] border-[#C8102E]">
            {isBn ? 'লেখকবৃন্দ' : 'All Authors'}
          </h1>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {Array.from({ length: 12 }).map((_, i) => (
              <div
                key={i}
                className="rounded-2xl bg-white border border-slate-200 p-6 flex flex-col items-center gap-3 animate-pulse"
              >
                <div className="w-20 h-20 rounded-full bg-slate-200" />
                <div className="h-4 w-28 bg-slate-200 rounded" />
                <div className="h-3 w-16 bg-slate-100 rounded" />
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-10">
            {grouped.map(([letter, list]) => (
              <div key={letter} className="flex items-start gap-6 sm:gap-8">
                <div className="w-12 sm:w-16 shrink-0 flex items-center justify-center pt-2">
                  <span className="text-4xl sm:text-5xl font-black text-[#0F2C59]/30 select-none">
                    {letter}
                  </span>
                </div>

                <div className="flex-1 border-l border-slate-200 pl-5 sm:pl-8">
                  <div className="grid grid-cols-3 sm:grid-cols-3 md:grid-cols-4 gap-2.5 sm:gap-4">
                    {list.map((author) => {
                      const displayName = isBn ? author.nameBn : author.nameEn;
                      const count = Number(author.bookCount || 0);
                      return (
                        <Link
                          key={author.id}
                          href={`/ebooks?author=${encodeURIComponent(author.nameEn)}&authorBn=${encodeURIComponent(author.nameBn)}`}
                          className="group rounded-2xl bg-white border border-slate-200 hover:border-[#0d6efd] hover:shadow-md p-3 sm:p-5 flex flex-col items-center gap-2 sm:gap-3 transition-all"
                        >
                          <div className="w-14 h-14 sm:w-20 sm:h-20 rounded-full overflow-hidden bg-slate-100 border-2 border-slate-200 group-hover:border-[#0d6efd] transition-colors flex items-center justify-center">
                            {author.imageUrl ? (
                              <img
                                src={author.imageUrl}
                                alt={displayName}
                                loading="lazy"
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                              />
                            ) : (
                              <User className="w-8 h-8 text-slate-400" />
                            )}
                          </div>
                          <div className="text-center">
                            <p className="text-sm font-bold text-slate-900 group-hover:text-[#0F2C59] line-clamp-1">
                              {displayName}
                            </p>
                            {count > 0 && (
                              <p className="text-xs text-slate-500 mt-1">
                                {isBn
                                  ? `মোট বই: ${toBengaliNumber(count)} টি`
                                  : `Total Books: ${count}`}
                              </p>
                            )}
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
