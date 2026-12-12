'use client';

import Link from 'next/link';
import { useLanguage } from '@/context/LanguageContext';

export const POPULAR_CATEGORIES = [
  { bn: 'ছোট গল্প', en: 'Short Stories', query: 'Bengali short stories' },
  { bn: 'রহস্য রোমাঞ্চ', en: 'Mystery & Suspense', query: 'Mystery' },
  { bn: 'শিশু সাহিত্য', en: 'Children Literature', query: 'Children' },
  { bn: 'উপন্যাস', en: 'Novels', query: 'Bengali fiction' },
  { bn: 'বিজ্ঞান কল্প কাহিনী', en: 'Science Fiction', query: 'Science fiction' },
  { bn: 'অনুবাদ', en: 'Translations', query: 'Translated fiction' },
  { bn: 'দর্শন', en: 'Philosophy', query: 'Philosophy' },
  { bn: 'সভ্যতা ও সংস্কৃতি', en: 'Civilization & Culture', query: 'Culture history' },
  { bn: 'কিশোর সাহিত্য', en: 'Young Adult', query: 'Juvenile fiction' },
  { bn: 'জীবনী, স্মৃতিচারণ', en: 'Biography & Memoir', query: 'Biography' },
  { bn: 'এডভেঞ্চার', en: 'Adventure', query: 'Adventure' },
  { bn: 'গোয়েন্দা', en: 'Detective', query: 'Detective' },
  { bn: 'থ্রিলার', en: 'Thriller', query: 'Thriller' },
  { bn: 'ভৌতিক', en: 'Horror & Ghost', query: 'Ghost stories' },
  { bn: 'ইতিহাস ও ঐতিহ্য', en: 'History & Heritage', query: 'Bengal history' },
  { bn: 'রাজনীতি', en: 'Politics', query: 'Politics' },
  { bn: 'ভ্রমণ কাহিনী', en: 'Travelogue', query: 'Travel' },
  { bn: 'মুক্তিযুদ্ধ', en: 'Liberation War', query: 'Bangladesh liberation war' },
  { bn: 'আত্ম উন্নয়ন', en: 'Self Development', query: 'Self-help' },
  { bn: 'প্রবন্ধ', en: 'Essays', query: 'Essays' },
  { bn: 'মিসির আলি সিরিজ', en: 'Misir Ali Series', query: 'Misir Ali' },
  { bn: 'হিমু সিরিজ', en: 'Himu Series', query: 'Himu Humayun Ahmed' },
  { bn: 'কাব্য নাটক', en: 'Poetic Drama', query: 'Bengali drama' },
  { bn: 'কাব্য গ্রন্থ', en: 'Poetry Collection', query: 'Bengali poetry' },
  { bn: 'কবিতা', en: 'Poetry', query: 'Poetry' },
  { bn: 'গল্প', en: 'Stories', query: 'Stories' },
  { bn: 'রম্য রচনা', en: 'Humor & Satire', query: 'Humor' },
  { bn: 'নাটক', en: 'Drama', query: 'Drama' },
  { bn: 'বিজ্ঞান ও প্রযুক্তি', en: 'Science & Tech', query: 'Science technology' },
  { bn: 'কমিক্স', en: 'Comics', query: 'Comics' },
  { bn: 'ইসলামিক', en: 'Islamic', query: 'Islam' },
  { bn: 'অর্থনীতি', en: 'Economics', query: 'Economics' },
];

export default function PopularCategoriesSection({
  onSelectCategory,
}: {
  onSelectCategory?: (query: string) => void;
}) {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';

  return (
    <section className="max-w-7xl mx-auto px-5 py-4">
      <div className="rounded-3xl bg-white border border-slate-200 p-5 sm:p-7 shadow-sm">
        <div className="flex items-center justify-between gap-4 mb-5">
          <h2 className="text-lg sm:text-xl font-bold text-[#0F2C59] flex items-center gap-2.5">
            <span className="w-1 h-6 rounded-full bg-[#C8102E] inline-block" />
            {isBn ? 'জনপ্রিয় ক্যাটাগরি' : 'Popular Book Categories'}
          </h2>
          <Link
            href="/ebooks/categories"
            className="text-xs sm:text-sm font-bold text-[#0d6efd] hover:underline"
          >
            {isBn ? 'সব দেখুন' : 'View All'}
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
          {POPULAR_CATEGORIES.map((cat) => {
            const label = isBn ? cat.bn : cat.en;
            if (onSelectCategory) {
              return (
                <button
                  key={cat.bn}
                  type="button"
                  onClick={() => onSelectCategory(cat.query)}
                  className="px-3 py-3.5 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-[#0F2C59] hover:text-white hover:border-[#0F2C59] text-slate-800 text-xs sm:text-sm font-semibold text-center transition-all shadow-2xs"
                >
                  {label}
                </button>
              );
            }
            return (
              <Link
                key={cat.bn}
                href={`/ebooks?q=${encodeURIComponent(cat.query)}`}
                className="px-3 py-3.5 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-[#0F2C59] hover:text-white hover:border-[#0F2C59] text-slate-800 text-xs sm:text-sm font-semibold text-center transition-all shadow-2xs flex items-center justify-center"
              >
                {label}
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
