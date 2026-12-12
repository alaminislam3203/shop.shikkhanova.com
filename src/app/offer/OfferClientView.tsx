'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { FiCheck, FiCopy, FiTag, FiGift, FiArrowRight } from 'react-icons/fi';
import type { OfferCardItem } from '../_components/OfferCarouselClient';
import type { PromoCode } from '@/lib/api-services';

export default function OfferClientView({
  offers,
  promocodes,
  isBn,
}: {
  offers: OfferCardItem[];
  promocodes: PromoCode[];
  isBn: boolean;
}) {
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const handleCopy = (code: string) => {
    navigator.clipboard?.writeText(code);
    setCopiedCode(code);
    toast.success(
      isBn ? `প্রোমোকোড "${code}" কপি হয়েছে!` : `Promo code "${code}" copied!`,
    );
    setTimeout(() => setCopiedCode(null), 2000);
  };

  return (
    <div className="min-h-screen bg-[#F4F6F9] py-8 sm:py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-10">
        {/* Header Banner */}
        <div className="rounded-2xl bg-[#0F2C59] text-white p-6 sm:p-8 shadow-md flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-[#facc15] text-[11px] font-extrabold uppercase tracking-wider">
              <FiGift size={13} />
              {isBn ? 'বিশেষ অফার ও প্রোমোকোড' : 'Special Offers & Promo Codes'}
            </span>
            <h1 className="text-2xl sm:text-3xl font-black">
              {isBn
                ? 'চলমান সকল অফার ও ডিসকাউন্ট কুপন'
                : 'All Active Offers & Discount Coupons'}
            </h1>
            <p className="text-xs sm:text-sm text-blue-100/85">
              {isBn
                ? 'চেকআউটের সময় প্রোমোকোড ব্যবহার করে অতিরিক্ত ছাড় উপভোগ করুন।'
                : 'Apply any promo code at checkout to enjoy instant discounts.'}
            </p>
          </div>
          <Link
            href="/products"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#C8102E] hover:bg-[#a50d26] text-white text-xs sm:text-sm font-bold shadow-sm transition shrink-0"
          >
            <span>{isBn ? 'শপিং করুন' : 'Shop Now'}</span>
            <FiArrowRight size={15} />
          </Link>
        </div>

        {/* Section 1: Active Promocodes */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg sm:text-xl font-extrabold text-[#0A1E3C] flex items-center gap-2">
              <FiTag className="text-[#C8102E]" />
              <span>{isBn ? 'অ্যাক্টিভ প্রোমোকোডসমূহ' : 'Active Promo Codes'}</span>
            </h2>
          </div>

          {promocodes.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
              {isBn
                ? 'বর্তমানে কোনো সক্রিয় প্রোমোকোড নেই। শীঘ্রই নতুন কুপন আসছে!'
                : 'No active promo codes available right now.'}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {promocodes.map((promo) => {
                const isCopied = copiedCode === promo.code;
                const discountLabel =
                  promo.discountType === 'percentage'
                    ? `${promo.discountValue}% ${isBn ? 'ছাড়' : 'OFF'}`
                    : `৳${promo.discountValue} ${isBn ? 'ছাড়' : 'OFF'}`;

                return (
                  <div
                    key={promo.id}
                    className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs hover:shadow-md transition flex flex-col justify-between gap-4 relative overflow-hidden"
                  >
                    <div className="absolute top-0 left-0 right-0 h-1 bg-[#C8102E]" />
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-red-50 text-[#C8102E] text-xs font-extrabold">
                          {discountLabel}
                        </span>
                        {promo.expiresAt && (
                          <span className="text-[11px] text-slate-500">
                            {isBn ? 'মেয়াদ:' : 'Valid till:'}{' '}
                            {new Date(promo.expiresAt).toLocaleDateString(
                              isBn ? 'bn-BD' : 'en-US',
                            )}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center justify-between gap-2 rounded-xl border-2 border-dashed border-[#0F2C59]/30 bg-slate-50 px-3.5 py-2.5">
                        <span className="font-mono text-base font-black tracking-wider text-[#0F2C59]">
                          {promo.code}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopy(promo.code)}
                          className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                            isCopied
                              ? 'bg-emerald-600 text-white'
                              : 'bg-[#0F2C59] hover:bg-[#C8102E] text-white'
                          }`}
                        >
                          {isCopied ? (
                            <>
                              <FiCheck size={13} />
                              <span>{isBn ? 'কপি হয়েছে' : 'Copied'}</span>
                            </>
                          ) : (
                            <>
                              <FiCopy size={13} />
                              <span>{isBn ? 'কপি করুন' : 'Copy'}</span>
                            </>
                          )}
                        </button>
                      </div>

                      {promo.minOrderAmount ? (
                        <p className="text-xs text-slate-500">
                          {isBn
                            ? `সর্বনিম্ন অর্ডার: ৳${promo.minOrderAmount}`
                            : `Min order: ৳${promo.minOrderAmount}`}
                        </p>
                      ) : null}
                    </div>

                    <Link
                      href={`/checkout?promo=${encodeURIComponent(promo.code)}`}
                      className="text-xs font-bold text-[#C8102E] hover:underline inline-flex items-center gap-1"
                    >
                      <span>{isBn ? 'এই কোড দিয়ে অর্ডার করুন' : 'Use at checkout'}</span>
                      <FiArrowRight size={13} />
                    </Link>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Section 2: All Offer Cards */}
        <section className="space-y-4">
          <h2 className="text-lg sm:text-xl font-extrabold text-[#0A1E3C] flex items-center gap-2">
            <FiGift className="text-[#0d6efd]" />
            <span>{isBn ? 'সকল অফার ও সুবিধাসমূহ' : 'All Offers & Benefits'}</span>
          </h2>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {offers.map((offer, idx) => {
              const hasImage = Boolean(offer.imageUrl && offer.imageUrl.trim());
              return (
                <Link
                  key={offer.id || idx}
                  href={offer.buttonLink || '/products'}
                  className="rounded-2xl overflow-hidden shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-200 relative flex flex-col justify-between aspect-[9/16] text-white"
                  style={{ backgroundColor: offer.bgColor || '#0F2C59' }}
                >
                  {hasImage ? (
                    <img
                      src={offer.imageUrl}
                      alt={offer.title || 'Offer'}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="p-5 flex-1 flex flex-col justify-between">
                      <div className="space-y-2 text-center my-auto relative z-10">
                        <h3 className="text-lg font-black leading-snug text-[#facc15]">
                          {offer.title}
                        </h3>
                        {offer.subtitle && (
                          <p className="text-xs font-semibold text-white/90 leading-relaxed">
                            {offer.subtitle}
                          </p>
                        )}
                      </div>
                      <span className="mx-auto mt-2 inline-block px-3.5 py-1 rounded-full bg-white/15 border border-white/25 text-xs font-bold">
                        {offer.buttonText ||
                          (isBn ? 'বিস্তারিত দেখুন' : 'View Details')}
                      </span>
                    </div>
                  )}
                </Link>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
