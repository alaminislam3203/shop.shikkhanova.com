'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { User } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';

interface AuthorItem {
  id: string;
  nameBn: string;
  nameEn: string;
  imageUrl: string;
}

export default function PopularAuthorsSection({
  onSelectAuthor,
}: {
  onSelectAuthor?: (nameEn: string, nameBn: string) => void;
}) {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';
  const [authors, setAuthors] = useState<AuthorItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch('/api/backend/ebooks/authors')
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

  if (!loading && authors.length === 0) return null;

  return (
    <section className="max-w-7xl mx-auto px-5 py-4">
      <div className="rounded-3xl bg-white border border-slate-200 p-5 sm:p-7 shadow-sm">
        <div className="flex items-center justify-between gap-4 mb-5">
          <h2 className="text-lg sm:text-xl font-bold text-[#0F2C59] flex items-center gap-2.5">
            <span className="w-1 h-6 rounded-full bg-[#C8102E] inline-block" />
            {isBn ? 'জনপ্রিয় লেখক' : 'Popular Bengali Authors'}
          </h2>
          <Link
            href="/ebooks/authors"
            className="text-xs sm:text-sm font-bold text-[#0d6efd] hover:underline"
          >
            {isBn ? 'সব দেখুন' : 'View All'}
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-8 gap-2.5 sm:gap-3">
            {Array.from({ length: 16 }).map((_, i) => (
              <div
                key={i}
                className="rounded-2xl border border-slate-100 bg-slate-50 p-3 sm:p-4 flex flex-col items-center gap-2.5 animate-pulse"
              >
                <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-slate-200" />
                <div className="h-3 w-16 sm:w-20 bg-slate-200 rounded" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-8 gap-2.5 sm:gap-3">
            {authors.map((author) => {
              const displayName = isBn ? author.nameBn : author.nameEn;
              const content = (
                <>
                  <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full overflow-hidden bg-slate-100 border-2 border-slate-200 group-hover:border-[#0d6efd] transition-colors flex items-center justify-center shrink-0">
                    {author.imageUrl ? (
                      <img
                        src={author.imageUrl}
                        alt={displayName}
                        loading="lazy"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <User className="w-6 h-6 sm:w-7 sm:h-7 text-slate-400" />
                    )}
                  </div>
                  <span className="text-[11px] sm:text-xs font-bold text-slate-800 group-hover:text-[#0F2C59] text-center line-clamp-1 w-full">
                    {displayName}
                  </span>
                </>
              );

              if (onSelectAuthor) {
                return (
                  <button
                    key={author.id}
                    type="button"
                    onClick={() => onSelectAuthor(author.nameEn, author.nameBn)}
                    className="group rounded-2xl border border-slate-200 bg-slate-50/70 hover:bg-blue-50/60 hover:border-[#0d6efd] p-2.5 sm:p-3.5 flex flex-col items-center gap-2 sm:gap-2.5 transition-all shadow-2xs"
                  >
                    {content}
                  </button>
                );
              }

              return (
                <Link
                  key={author.id}
                  href={`/ebooks?author=${encodeURIComponent(author.nameEn)}&authorBn=${encodeURIComponent(author.nameBn)}`}
                  className="group rounded-2xl border border-slate-200 bg-slate-50/70 hover:bg-blue-50/60 hover:border-[#0d6efd] p-2.5 sm:p-3.5 flex flex-col items-center gap-2 sm:gap-2.5 transition-all shadow-2xs"
                >
                  {content}
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
