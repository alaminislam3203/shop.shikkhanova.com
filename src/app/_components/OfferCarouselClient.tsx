'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { FaChevronLeft, FaChevronRight, FaCaretRight } from 'react-icons/fa6';

export interface OfferCardItem {
  id: number | string;
  title?: string;
  subtitle?: string;
  imageUrl?: string;
  buttonText?: string;
  buttonLink?: string;
  bgColor?: string;
}

export default function OfferCarouselClient({
  offers,
  isBn,
}: {
  offers: OfferCardItem[];
  isBn: boolean;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [isPaused, setIsPaused] = useState(false);

  const slideBy = (direction: 'left' | 'right') => {
    const el = scrollRef.current;
    if (!el) return;
    const step = Math.max(el.clientWidth * 0.65, 220);
    if (
      direction === 'right' &&
      el.scrollLeft + el.clientWidth >= el.scrollWidth - 8
    ) {
      el.scrollTo({ left: 0, behavior: 'smooth' });
      return;
    }
    el.scrollBy({
      left: direction === 'left' ? -step : step,
      behavior: 'smooth',
    });
  };

  useEffect(() => {
    if (isPaused || offers.length <= 1) return;
    const timer = setInterval(() => {
      const el = scrollRef.current;
      if (!el) return;
      if (el.scrollLeft + el.clientWidth >= el.scrollWidth - 8) {
        el.scrollTo({ left: 0, behavior: 'smooth' });
      } else {
        const firstCard = el.firstElementChild as HTMLElement | null;
        const step = firstCard ? firstCard.offsetWidth + 16 : 210;
        el.scrollBy({ left: step, behavior: 'smooth' });
      }
    }, 3600);
    return () => clearInterval(timer);
  }, [isPaused, offers.length]);

  return (
    <section className="max-w-7xl mx-auto px-5 pt-4 md:pt-6">
      {/* Top Row: "আরো দেখুন" Crimson Button on right (matching screenshot) */}
      <div className="flex items-center justify-end mb-3">
        <Link
          href="/offer"
          className="inline-flex items-center gap-1 bg-[#C8102E] hover:bg-[#a50d26] text-white text-xs sm:text-sm font-bold px-3.5 py-1.5 rounded-sm shadow-xs transition-colors"
        >
          <span>{isBn ? 'আরো দেখুন' : 'View More'}</span>
          <FaCaretRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Carousel Wrapper with Left/Right Circular Crimson Arrows */}
      <div
        className="relative group"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        onTouchStart={() => setIsPaused(true)}
        onTouchEnd={() => setIsPaused(false)}
      >
        <button
          type="button"
          onClick={() => slideBy('left')}
          aria-label="Previous offer"
          className="hidden sm:flex absolute left-2 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-[#C8102E] hover:bg-[#a50d26] text-white items-center justify-center shadow-md transition cursor-pointer"
        >
          <FaChevronLeft className="w-3.5 h-3.5" />
        </button>

        <div
          ref={scrollRef}
          className="flex gap-3.5 sm:gap-4 overflow-x-auto pb-2 snap-x snap-mandatory [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]"
        >
          {offers.map((offer, idx) => {
            const bg = offer.bgColor || '#0F2C59';
            const href = offer.buttonLink || '/offer';
            const hasImage = Boolean(offer.imageUrl && offer.imageUrl.trim());
            return (
              <Link
                key={offer.id || idx}
                href={href}
                className="shrink-0 w-[46%] min-[480px]:w-[31%] sm:w-[23.5%] md:w-[19%] lg:w-[calc((100%-80px)/6)] snap-start rounded-xl overflow-hidden shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-200 relative flex flex-col justify-between aspect-[9/16] text-white"
                style={{ backgroundColor: bg }}
              >
                {hasImage ? (
                  <img
                    src={offer.imageUrl}
                    alt={offer.title || 'Offer'}
                    loading="lazy"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <>
                    {/* Subtle Grid Texture */}
                    <div
                      className="pointer-events-none absolute inset-0 opacity-10"
                      style={{
                        backgroundImage:
                          'linear-gradient(to right, rgba(255,255,255,0.4) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.4) 1px, transparent 1px)',
                        backgroundSize: '20px 20px',
                      }}
                    />

                    <div className="relative z-10 space-y-1.5 text-center my-auto p-3 sm:p-3.5">
                      <h3 className="text-sm sm:text-base font-black leading-snug text-[#facc15] drop-shadow-xs">
                        {offer.title}
                      </h3>
                      {offer.subtitle && (
                        <p className="text-[11px] sm:text-xs font-bold text-white/95 leading-snug">
                          {offer.subtitle}
                        </p>
                      )}
                    </div>

                    <div className="relative z-10 flex justify-center pb-4">
                      <span className="inline-block px-3 py-1 rounded-full bg-white/15 border border-white/25 text-[11px] font-bold text-white">
                        {offer.buttonText ||
                          (isBn ? 'অফার দেখুন' : 'View Offer')}
                      </span>
                    </div>
                  </>
                )}
              </Link>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => slideBy('right')}
          aria-label="Next offer"
          className="hidden sm:flex absolute right-2 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-[#C8102E] hover:bg-[#a50d26] text-white items-center justify-center shadow-md transition cursor-pointer"
        >
          <FaChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </section>
  );
}
