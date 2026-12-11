"use client";

import Link from "next/link";
import {
  IoHeartOutline,
  IoSparklesOutline,
  IoNotificationsOutline,
  IoGiftOutline,
  IoStarOutline,
  IoBagHandleOutline,
} from "react-icons/io5";
import { FiZap, FiTag, FiBell } from "react-icons/fi";
import { useLanguage } from "@/context/LanguageContext";

export default function WishlistPage() {
  const { dict } = useLanguage();
  const w = dict?.wishlistPage;

  const features = [
    {
      icon: <IoHeartOutline size={24} />,
      color: "text-rose-500",
      bg: "bg-rose-50",
      border: "border-rose-100",
      title: w?.f1Title,
      desc: w?.f1Desc,
    },
    {
      icon: <FiBell size={22} />,
      color: "text-amber-500",
      bg: "bg-amber-50",
      border: "border-amber-100",
      title: w?.f2Title,
      desc: w?.f2Desc,
    },
    {
      icon: <IoGiftOutline size={24} />,
      color: "text-violet-500",
      bg: "bg-violet-50",
      border: "border-violet-100",
      title: w?.f3Title,
      desc: w?.f3Desc,
    },
    {
      icon: <IoStarOutline size={24} />,
      color: "text-sky-500",
      bg: "bg-sky-50",
      border: "border-sky-100",
      title: w?.f4Title,
      desc: w?.f4Desc,
    },
    {
      icon: <FiTag size={22} />,
      color: "text-emerald-500",
      bg: "bg-emerald-50",
      border: "border-emerald-100",
      title: w?.f5Title,
      desc: w?.f5Desc,
    },
    {
      icon: <IoBagHandleOutline size={24} />,
      color: "text-orange-500",
      bg: "bg-orange-50",
      border: "border-orange-100",
      title: w?.f6Title,
      desc: w?.f6Desc,
    },
  ];

  const timeline = [
    { label: w?.t1, done: true },
    { label: w?.t2, done: true },
    { label: w?.t3, done: false },
    { label: w?.t4, done: false },
    { label: w?.t5, done: false },
  ];

  return (
    <div className="space-y-10 pb-10">

      {/* Hero banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 via-slate-800 to-primary px-6 py-10 md:px-10 md:py-14 text-white shadow-xl">
        {/* Decorative blobs */}
        <div className="pointer-events-none absolute -top-10 -right-10 w-52 h-52 rounded-full bg-primary/30 blur-3xl" />
        <div className="pointer-events-none absolute bottom-0 left-0 w-40 h-40 rounded-full bg-white/5 blur-2xl" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="space-y-3 max-w-lg">
            {/* Upcoming pill */}
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/20 border border-amber-400/40 text-amber-300 text-xs font-bold px-3 py-1 tracking-widest uppercase">
              <IoSparklesOutline size={13} /> {w?.upcomingBadge}
            </span>

            <h1 className="text-2xl md:text-3xl font-bold leading-snug">
              {w?.heroHeading}{" "}
              <span className="bg-gradient-to-r from-amber-400 to-orange-400 bg-clip-text text-transparent">
                {w?.heroHeadingHighlight}
              </span>
            </h1>
            <p className="text-sm md:text-base text-slate-300 leading-relaxed">
              {w?.heroDesc}
            </p>
          </div>

          {/* Pulsing heart */}
          <div className="flex-shrink-0 flex items-center justify-center">
            <div className="relative w-24 h-24 md:w-32 md:h-32">
              <div className="absolute inset-0 rounded-full bg-rose-500/20 animate-ping" />
              <div className="absolute inset-2 rounded-full bg-rose-500/30 animate-pulse" />
              <div className="relative w-full h-full rounded-full bg-gradient-to-br from-rose-500 to-pink-600 flex items-center justify-center shadow-lg shadow-rose-500/40">
                <IoHeartOutline size={44} className="text-white drop-shadow" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* What's coming */}
      <div className="space-y-4">
        <div>
          <h2 className="text-lg md:text-xl font-semibold text-gray-900">
            {w?.featuresTitle}
          </h2>
          <p className="text-sm text-gray-500 mt-0.5">
            {w?.featuresSubtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {features.map((f, i) => (
            <div
              key={i}
              className={`rounded-2xl border ${f.border} bg-white p-5 flex gap-4 items-start shadow-sm hover:shadow-md transition-shadow`}
            >
              <div className={`w-10 h-10 rounded-xl ${f.bg} ${f.color} flex items-center justify-center shrink-0`}>
                {f.icon}
              </div>
              <div className="space-y-0.5">
                <p className="text-sm font-semibold text-gray-900">{f.title}</p>
                <p className="text-xs text-gray-500 leading-relaxed">{f.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Progress timeline */}
      <div className="space-y-4">
        <h2 className="text-lg md:text-xl font-semibold text-gray-900">
          {w?.timelineTitle}
        </h2>
        <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
          {timeline.map((t, i) => (
            <div key={i} className="flex gap-4 items-start relative">
              {/* Connector line */}
              {i < timeline.length - 1 && (
                <div
                  className={`absolute left-[19px] top-9 w-0.5 h-full ${t.done ? "bg-primary" : "bg-gray-100"}`}
                />
              )}
              {/* Circle */}
              <div
                className={`relative z-10 shrink-0 w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold mt-0.5 ${
                  t.done
                    ? "bg-primary text-white shadow-md shadow-primary/30"
                    : "bg-gray-100 text-gray-400 border-2 border-dashed border-gray-200"
                }`}
              >
                {t.done ? (
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                    <path d="M3 8.5L6.5 12L13 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                ) : (
                  <span>{`0${i + 1}`}</span>
                )}
              </div>

              <div className="pb-6">
                <p className={`text-sm font-medium ${t.done ? "text-gray-900" : "text-gray-400"}`}>
                  {t.label}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Notification CTA */}
      <div className="rounded-2xl border border-primary/20 bg-gradient-to-br from-primary/5 to-primary/10 p-6 md:p-8 flex flex-col md:flex-row items-center justify-between gap-5">
        <div className="space-y-1 text-center md:text-left">
          <div className="flex items-center justify-center md:justify-start gap-2 text-primary">
            <FiZap size={18} />
            <span className="text-sm font-bold tracking-wide uppercase">{w?.ctaBadge}</span>
          </div>
          <p className="text-base md:text-lg font-semibold text-gray-900">
            {w?.ctaHeading}
          </p>
          <p className="text-sm text-gray-500">
            {w?.ctaDesc}
          </p>
        </div>
        <div className="flex flex-wrap gap-3 justify-center">
          <Link
            href="/contact-us"
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white shadow-md hover:bg-primary/90 transition-colors"
          >
            <IoNotificationsOutline size={16} />
            {w?.ctaBtn}
          </Link>
          <Link
            href="/products"
            className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-5 py-2.5 text-sm font-semibold text-gray-700 hover:border-gray-300 hover:bg-gray-50 transition-colors"
          >
            <IoBagHandleOutline size={16} />
            {w?.ctaBrowse}
          </Link>
        </div>
      </div>

    </div>
  );
}

