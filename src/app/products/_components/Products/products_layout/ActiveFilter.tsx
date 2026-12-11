'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { HiMiniXMark } from 'react-icons/hi2';
import { useLanguage } from '@/context/LanguageContext';

const ActiveFilter: React.FC = () => {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { dict } = useLanguage();
  const d = dict?.activeFilter;
  const availDict = dict?.availabilityFilter;
  const sortDict = dict?.sortOptions;

  // Extract filter values from search params
  const sort = searchParams.get('sort');
  const minPrice = searchParams.get('minPrice');
  const maxPrice = searchParams.get('maxPrice');

  // Memoize availability and categories to prevent unnecessary re-renders
  const availability = useMemo(
    () => searchParams.get('availability')?.split(',') || [],
    [searchParams],
  );

  const categories = useMemo(
    () => searchParams.get('categories')?.split(',') || [],
    [searchParams],
  );

  // Store active filter items
  const [filterItems, setFilterItems] = useState<
    { label: string; key: string }[]
  >([]);

  useEffect(() => {
    setFilterItems(prevItems => {
      const filters: { label: string; key: string }[] = [];

      if (sort) {
        const sortLabels: Record<string, string> = {
          'Popularity': sortDict?.popularity || 'Sort by Popularity',
          'Rating': sortDict?.rating || 'Sort by Average Rating',
          'Latest': sortDict?.latest || 'Sort by Latest',
          'Price Low High': sortDict?.priceLowHigh || 'Sort by Price: Low to High',
          'Price High Low': sortDict?.priceHighLow || 'Sort by Price: High to Low',
        };
        const sortLabel = sortLabels[sort] || sort;
        filters.push({ label: `${d?.sort || "Sort: "}${sortLabel}`, key: 'sort' });
      }
      if (minPrice && maxPrice)
        filters.push({
          label: `${d?.price || "Price: ৳"}${minPrice} - ${maxPrice}`,
          key: 'price',
        });

      availability.forEach(item => {
        let label = item;
        if (item === 'in-stock') label = availDict?.inStock || "In Stock";
        else if (item === 'upcoming') label = availDict?.upcoming || "Upcoming";
        else if (item === 'out-of-stock') label = availDict?.outOfStock || "Out of Stock";

        filters.push({
          label: `${label}`,
          key: `availability-${item}`,
        });
      });

      categories.forEach(item =>
        filters.push({
          label: `${item}`,
          key: `categories-${item}`,
        }),
      );

      // Prevent unnecessary re-renders by checking if the state actually changed
      if (JSON.stringify(prevItems) === JSON.stringify(filters)) {
        return prevItems;
      }

      return filters;
    });
  }, [sort, minPrice, maxPrice, availability, categories, d, availDict, sortDict]);

  // Remove a single filter
  const handleRemoveFilter = (key: string) => {
    const params = new URLSearchParams(searchParams.toString());

    if (key === 'sort') params.delete('sort');
    if (key === 'price') {
      params.delete('minPrice');
      params.delete('maxPrice');
    }
    if (key.startsWith('availability-')) {
      const value = key.replace('availability-', '');
      const updatedAvailability = availability.filter(item => item !== value);

      if (updatedAvailability.length > 0) {
        params.set('availability', updatedAvailability.join(','));
      } else {
        params.delete('availability');
      }
    }
    if (key.startsWith('categories-')) {
      const value = key.replace('categories-', '');
      const updatedCategories = categories.filter(item => item !== value);

      if (updatedCategories.length > 0) {
        params.set('categories', updatedCategories.join(','));
      } else {
        params.delete('categories');
      }
    }

    router.push(`?${params.toString()}`, { scroll: false });
  };

  // Clear all filters
  const handleClearAll = () => {
    router.push('?', { scroll: false });
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold tracking-wide text-gray-900">
            {d?.title || "Active Filters"}
          </h2>
          <p className="text-xs text-gray-500">
            {d?.subtitle || "Change the filters below to refine your results."}
          </p>
        </div>
        {filterItems.length > 0 && (
          <button
            onClick={handleClearAll}
            className="text-xs font-medium text-gray-700 hover:text-black hover:underline underline-offset-4"
          >
            {d?.clearAll || "Clear All"}
          </button>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        {filterItems.length === 0 && (
          <div className="rounded-full border border-dashed border-gray-200 bg-gray-50 px-3 py-1 text-xs text-gray-500">
            {d?.noFilters || "No filters applied"}
          </div>
        )}
        {filterItems.map(({ label, key }) => (
          <button
            key={key}
            onClick={() => handleRemoveFilter(key)}
            className="group flex items-center gap-1 rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-700 border border-gray-200 hover:bg-black hover:text-white transition-colors"
          >
            <span className="truncate max-w-[140px]">{label}</span>
            <span className="inline-flex items-center justify-center rounded-full bg-gray-200 text-gray-700 group-hover:bg-white group-hover:text-black h-4 w-4 text-[10px]">
              <HiMiniXMark />
            </span>
          </button>
        ))}
      </div>
    </div>
  );
};

export default ActiveFilter;

