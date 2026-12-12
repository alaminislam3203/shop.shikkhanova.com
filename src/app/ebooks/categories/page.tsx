'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Search } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { POPULAR_CATEGORIES } from '@/components/PopularCategoriesSection';

const BENGALI_ORDER = [
  'অ', 'আ', 'ই', 'ঈ', 'উ', 'ঊ', 'ঋ', 'এ', 'ঐ', 'ও', 'ঔ',
  'ক', 'খ', 'গ', 'ঘ', 'চ', 'ছ', 'জ', 'ঝ', 'ট', 'ঠ', 'ড', 'ঢ',
  'ত', 'থ', 'দ', 'ধ', 'ন', 'প', 'ফ', 'ব', 'ভ', 'ম', 'য', 'র',
  'ল', 'শ', 'ষ', 'স', 'হ',
];

function getGroupKey(name: string, isBn: boolean): string {
  const first = name.trim().charAt(0);
  if (!isBn) return first.toUpperCase() || '#';
  return first || '#';
}

export default function AllCategoriesPage() {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';
  const [query, setQuery] = useState('');

  const grouped = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = POPULAR_CATEGORIES.filter(
      (c) =>
        !q ||
        c.bn.toLowerCase().includes(q) ||
        c.en.toLowerCase().includes(q),
    );

    const map = new Map<string, typeof POPULAR_CATEGORIES>();
    for (const item of filtered) {
      const key = getGroupKey(isBn ? item.bn : item.en, isBn);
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
  }, [query, isBn]);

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
              placeholder={isBn ? 'বিষয় খুঁজুন...' : 'Search categories...'}
              className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2C59]/20"
            />
          </div>
        </div>

        {/* Centered Title matching reference */}
        <div className="text-center">
          <h1 className="text-2xl sm:text-3xl font-bold text-[#0F2C59] inline-block pb-2 border-b-[3px] border-[#C8102E]">
            {isBn ? 'বিষয়সমূহ' : 'All Book Subjects'}
          </h1>
        </div>

        {/* Alphabetically Grouped Rows */}
        <div className="space-y-8">
          {grouped.map(([letter, items]) => (
            <div
              key={letter}
              className="flex items-start gap-6 sm:gap-8"
            >
              <div className="w-12 sm:w-16 shrink-0 flex items-center justify-center pt-1">
                <span className="text-4xl sm:text-5xl font-black text-[#0F2C59]/30 select-none">
                  {letter}
                </span>
              </div>

              <div className="flex-1 border-l border-slate-200 pl-5 sm:pl-8">
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                  {items.map((cat) => (
                    <Link
                      key={cat.bn}
                      href={`/ebooks?q=${encodeURIComponent(cat.query)}`}
                      className="px-4 py-3.5 rounded-xl bg-white border border-slate-200 hover:bg-[#0F2C59] hover:text-white hover:border-[#0F2C59] text-slate-800 text-xs sm:text-sm font-semibold shadow-2xs transition-all flex items-center justify-center text-center"
                    >
                      {isBn ? cat.bn : cat.en}
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
