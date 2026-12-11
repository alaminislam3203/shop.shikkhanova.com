'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useLanguage } from '@/context/LanguageContext';

const DEFAULT_MIN_PRICE = 0;
const DEFAULT_MAX_PRICE = 1000;

const PriceFilter: React.FC = () => {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { dict } = useLanguage();
  const d = dict?.priceFilter;

  const minPrice = searchParams.get('minPrice');
  const maxPrice = searchParams.get('maxPrice');

  const [min, setMin] = useState(
    minPrice ? Number(minPrice) : DEFAULT_MIN_PRICE,
  );
  const [max, setMax] = useState(
    maxPrice ? Number(maxPrice) : DEFAULT_MAX_PRICE,
  );

  useEffect(() => {
    setMin(minPrice ? Number(minPrice) : DEFAULT_MIN_PRICE);
    setMax(maxPrice ? Number(maxPrice) : DEFAULT_MAX_PRICE);
  }, [minPrice, maxPrice]);

  const applyFilter = (newMin: number, newMax: number) => {
    const currentSearch =
      typeof window !== 'undefined' ? window.location.search : '';
    const params = new URLSearchParams(
      currentSearch.startsWith('?') ? currentSearch.slice(1) : currentSearch,
    );

    if (newMin === DEFAULT_MIN_PRICE && newMax === DEFAULT_MAX_PRICE) {
      params.delete('minPrice');
      params.delete('maxPrice');
    } else {
      params.set('minPrice', newMin.toString());
      params.set('maxPrice', newMax.toString());
    }

    router.push(`?${params.toString()}`, { scroll: false });
  };

  const handleMin = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = Math.min(Number(e.target.value), max - 10);
    setMin(val);
    applyFilter(val, max);
  };

  const handleMax = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = Math.max(Number(e.target.value), min + 10);
    setMax(val);
    applyFilter(min, val);
  };

  const minPercent =
    ((min - DEFAULT_MIN_PRICE) / (DEFAULT_MAX_PRICE - DEFAULT_MIN_PRICE)) * 100;
  const maxPercent =
    ((max - DEFAULT_MIN_PRICE) / (DEFAULT_MAX_PRICE - DEFAULT_MIN_PRICE)) * 100;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-gray-900">{d?.title || 'দাম সীমা'}</h2>
        <span className="text-xs text-gray-500">
          ৳{min} - ৳{max}
        </span>
      </div>

      <div className="relative h-5 flex items-center">
        {/* Track */}
        <div className="absolute w-full h-1.5 bg-gray-200 rounded-full" />
        {/* Active range */}
        <div
          className="absolute h-1.5 bg-primary rounded-full"
          style={{
            left: `${minPercent}%`,
            width: `${maxPercent - minPercent}%`,
          }}
        />
        {/* Min input */}
        <input
          type="range"
          min={DEFAULT_MIN_PRICE}
          max={DEFAULT_MAX_PRICE}
          step={10}
          value={min}
          onChange={handleMin}
          className="absolute w-full appearance-none bg-transparent pointer-events-none [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-primary [&::-webkit-slider-thumb]:shadow-sm [&::-webkit-slider-thumb]:cursor-pointer"
        />
        {/* Max input */}
        <input
          type="range"
          min={DEFAULT_MIN_PRICE}
          max={DEFAULT_MAX_PRICE}
          step={10}
          value={max}
          onChange={handleMax}
          className="absolute w-full appearance-none bg-transparent pointer-events-none [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-primary [&::-webkit-slider-thumb]:shadow-sm [&::-webkit-slider-thumb]:cursor-pointer"
        />
      </div>

      <div className="flex justify-between text-xs text-gray-400">
        <span>৳{DEFAULT_MIN_PRICE}</span>
        <span>৳{DEFAULT_MAX_PRICE}</span>
      </div>
    </div>
  );
};

export default PriceFilter;

