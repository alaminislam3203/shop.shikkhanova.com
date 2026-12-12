'use client';
import { useRouter, useSearchParams } from 'next/navigation';
import { BiSort } from 'react-icons/bi';
import FilterDrawer from './FilterDrawer';
import { useLanguage } from '@/context/LanguageContext';

const TopBar = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { dict } = useLanguage();
  const d = dict?.sortOptions;
  const currentSort = searchParams.get('sort') || 'Default';

  const options = [
    { value: 'Default', label: d?.default || 'ডিফল্ট সাজানো' },
    { value: 'Popularity', label: d?.popularity || 'জনপ্রিয়তার ভিত্তিতে' },
    { value: 'Rating', label: d?.rating || 'গড় রেটিং অনুযায়ী' },
    { value: 'Latest', label: d?.latest || 'সর্বশেষ পণ্য আগে' },
    { value: 'Price Low High', label: d?.priceLowHigh || 'দাম কম থেকে বেশি' },
    { value: 'Price High Low', label: d?.priceHighLow || 'দাম বেশি থেকে কম' },
  ];

  const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const params = new URLSearchParams(searchParams.toString());
    if (e.target.value === 'Default' || e.target.value === 'default') {
      params.delete('sort');
    } else {
      params.set('sort', e.target.value);
    }
    router.push(`?${params.toString()}`, { scroll: false });
  };

  return (
    <div className="flex items-center justify-between gap-3 pt-5">
      <div className="min-[950px]:hidden block">
        <FilterDrawer />
      </div>

      <div className="ml-auto flex items-center gap-2">
        <label
          htmlFor="sort-select"
          className="hidden sm:flex items-center gap-1.5 text-sm font-medium text-gray-600"
        >
          <BiSort size={18} className="text-gray-400" />
          {dict?.activeFilter?.sort?.replace(':', '').trim() || 'Sort'}
        </label>

        <div className="relative">
          <select
            id="sort-select"
            value={currentSort}
            onChange={handleChange}
            className="appearance-none w-[190px] sm:w-[220px] rounded-lg border border-gray-200 bg-white pl-3 pr-9 py-2 text-sm font-medium text-gray-700 outline-none cursor-pointer transition-colors hover:border-gray-300 focus:border-primary focus:ring-2 focus:ring-primary/20"
          >
            {options.map(opt => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <svg
            className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </div>
    </div>
  );
};

export default TopBar;