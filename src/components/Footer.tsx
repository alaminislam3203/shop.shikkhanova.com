"use client";

import PaymentGateway from "../../public/images/payment-gateway.webp";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { API_CONFIG } from "../lib/api-config";
import { getCategories, getSystemUserByCompanyId } from "../lib/api-services";
import { Category } from "../types/category";
import { SystemUser } from "../types/system-user";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  FaFacebookF,
  FaInstagram,
  FaPinterest,
  FaTiktok,
  FaWhatsapp,
  FaXTwitter,
  FaYoutube,
} from "react-icons/fa6";
import { MdOutlineEmail } from "react-icons/md";

const Footer = () => {
  const { userSession } = useAuth();
  const { dict, lang } = useLanguage();
  const f = dict?.footer;

  const [companyInfo, setCompanyInfo] = useState<SystemUser | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [isCompanyLoading, setIsCompanyLoading] = useState(true);
  const [isCategoriesLoading, setIsCategoriesLoading] = useState(true);

  const companyId = useMemo(
    () => userSession?.companyId || API_CONFIG.companyId,
    [userSession?.companyId],
  );

  useEffect(() => {
    let mounted = true;
    const loadCompanyInfo = async () => {
      if (!companyId) {
        if (mounted) setIsCompanyLoading(false);
        return;
      }
      if (mounted) {
        setIsCompanyLoading(true);
        setCompanyInfo(null);
      }
      try {
        const data = await getSystemUserByCompanyId(companyId);
        if (mounted) setCompanyInfo(data ?? null);
      } finally {
        if (mounted) setIsCompanyLoading(false);
      }
    };
    loadCompanyInfo();
    return () => {
      mounted = false;
    };
  }, [companyId]);

  useEffect(() => {
    let mounted = true;
    const loadCategories = async () => {
      if (!companyId) {
        if (mounted) setIsCategoriesLoading(false);
        return;
      }
      if (mounted) {
        setIsCategoriesLoading(true);
        setCategories([]);
      }
      try {
        const data = await getCategories(companyId);
        if (mounted && Array.isArray(data) && data.length) setCategories(data);
      } finally {
        if (mounted) setIsCategoriesLoading(false);
      }
    };
    loadCategories();
    return () => {
      mounted = false;
    };
  }, [companyId]);

  const companyName = companyInfo?.companyName || "Shikkha Nova Shop";
  const branchLocation =
    companyInfo?.branchLocation ||
    (lang === "bn"
      ? "জুম্মাপাড়া, নীলফামারী সদর, নীলফামারী"
      : "Jummapara, Nilphamari Sadar, Nilphamari");
  const phone = companyInfo?.phone || "01712592519";
  const email = companyInfo?.email || "shikkhanova@gmail.com";

  const fallbackCategories =
    lang === "bn"
      ? [
          { name: "বই ও গাইড", slug: "books-and-guides" },
          { name: "স্টেশনারি", slug: "stationery" },
          { name: "পড়াশোনার সামগ্রী", slug: "study-essentials" },
          { name: "খাতা ও কলম", slug: "notebooks-and-pens" },
          { name: "ইলেকট্রনিক্স ও গ্যাজেট", slug: "electronics-and-gadgets" },
          { name: "ফ্যাশন ও লাইফস্টাইল", slug: "fashion-and-lifestyle" },
          { name: "হোম ও লিভিং", slug: "home-and-living" },
          { name: "গিফট আইটেম", slug: "gift-items" },
          { name: "অ্যাক্সেসরিজ", slug: "accessories" },
          { name: "দৈনন্দিন প্রয়োজনীয়", slug: "daily-essentials" },
        ]
      : [
          { name: "Books & Guides", slug: "books-and-guides" },
          { name: "Stationery", slug: "stationery" },
          { name: "Study Essentials", slug: "study-essentials" },
          { name: "Notebooks & Pens", slug: "notebooks-and-pens" },
          { name: "Electronics & Gadgets", slug: "electronics-and-gadgets" },
          { name: "Fashion & Lifestyle", slug: "fashion-and-lifestyle" },
          { name: "Home & Living", slug: "home-and-living" },
          { name: "Gift Items", slug: "gift-items" },
          { name: "Accessories", slug: "accessories" },
          { name: "Daily Essentials", slug: "daily-essentials" },
        ];

  const isLoading = isCompanyLoading || isCategoriesLoading;
  const visibleCategories = categories.length ? categories : fallbackCategories;

  // Build copyright string
  const copyrightText = (
    f?.copyright ?? "Copyright © {year} {company} All rights reserved."
  )
    .replace("{year}", String(new Date().getFullYear()))
    .replace("{company}", companyName);

  if (isLoading) {
    return (
      <footer className="bg-gradient-to-b from-slate-50 via-white to-slate-50 border-t border-slate-200 mt-10">
        <div className="max-w-7xl mx-auto py-16 px-5 flex items-center justify-center">
          <div
            className="w-7 h-7 border-2 border-slate-300 border-t-[#0F2C59] rounded-full animate-spin"
            role="status"
            aria-label="Loading"
          />
        </div>
      </footer>
    );
  }

  return (
    <footer className="bg-gradient-to-b from-slate-50 via-white to-slate-50 text-slate-700 border-t border-slate-200 mt-12 relative overflow-hidden">
      {/* Subtle Shikkha Nova Dot Grid Overlay */}
      <div
        className="absolute inset-0 opacity-[0.03] pointer-events-none"
        style={{
          backgroundImage: "radial-gradient(#0F2C59 1px, transparent 1px)",
          backgroundSize: "24px 24px",
        }}
      />

      <div className="relative max-w-7xl mx-auto py-14 px-5 flex min-[910px]:flex-row flex-col gap-8">
        {/* Brand column */}
        <div className="flex flex-col gap-3 min-[910px]:flex-[0_0_30%]">
          <p className="text-[#0F2C59] text-base font-medium leading-relaxed">
            <strong className="text-[#0F2C59] font-extrabold text-lg">
              {companyName}
            </strong>
            {companyName ? " – " : ""}
            <span className="text-slate-600 text-sm">{f?.tagline}</span>
          </p>
          <p className="text-slate-600 text-sm">{branchLocation}</p>
          <p className="text-[#0F2C59] font-semibold text-sm">{phone}</p>
          <div className="flex gap-2 mt-1">
            <Link
              href={`mailto:${email}`}
              className="border border-slate-200 bg-white text-slate-600 rounded-lg p-2 text-lg hover:bg-[#0F2C59] hover:text-white hover:border-[#0F2C59] shadow-sm transition-all duration-200 ease-linear cursor-pointer"
            >
              <MdOutlineEmail />
            </Link>
            <Link
              href="https://www.facebook.com/shikkhanova1"
              target="_blank"
              rel="noopener noreferrer"
              className="border border-slate-200 bg-white text-slate-600 rounded-lg p-2 text-lg hover:bg-[#0d6efd] hover:text-white hover:border-[#0d6efd] shadow-sm transition-all duration-200 ease-linear cursor-pointer"
            >
              <FaFacebookF />
            </Link>
            <Link
              href="https://www.youtube.com/@shikkhanova"
              target="_blank"
              rel="noopener noreferrer"
              className="border border-slate-200 bg-white text-slate-600 rounded-lg p-2 text-lg hover:bg-[#C8102E] hover:text-white hover:border-[#C8102E] shadow-sm transition-all duration-200 ease-linear cursor-pointer"
            >
              <FaYoutube />
            </Link>
            <Link
              href={(() => {
                const digits = (phone || "01712592519").replace(/[^\d]/g, "");
                const waNumber = digits.startsWith("88")
                  ? digits
                  : `88${digits}`;
                return `https://api.whatsapp.com/send/?phone=${waNumber}&text&type=phone_number&app_absent=0`;
              })()}
              target="_blank"
              rel="noopener noreferrer"
              className="border border-slate-200 bg-white text-slate-600 rounded-lg p-2 text-lg hover:bg-emerald-600 hover:text-white hover:border-emerald-600 shadow-sm transition-all duration-200 ease-linear cursor-pointer"
            >
              <FaWhatsapp />
            </Link>
            <Link
              href="https://x.com"
              target="_blank"
              rel="noopener noreferrer"
              className="border border-slate-200 bg-white text-slate-600 rounded-lg p-2 text-lg hover:bg-[#0F2C59] hover:text-white hover:border-[#0F2C59] shadow-sm transition-all duration-200 ease-linear cursor-pointer"
            >
              <FaXTwitter />
            </Link>
          </div>
        </div>

        {/* Links grid */}
        <div className="grid grid-cols-[repeat(auto-fit,_minmax(140px,_1fr))] w-full gap-6">
          {/* Categories */}
          <div className="flex flex-col gap-4">
            <h2 className="text-[#0F2C59] font-bold text-base uppercase tracking-wide">
              {f?.categoriesTitle}
            </h2>
            <ul className="text-slate-600 text-sm flex flex-col gap-2">
              {visibleCategories.slice(0, 6).map((category) => (
                <Link
                  key={category.slug || category.name}
                  href={`/products?categories=${encodeURIComponent(category.name)}`}
                  className="transition-all ease-linear duration-150 hover:text-[#C8102E] hover:translate-x-0.5"
                >
                  {category.name}
                </Link>
              ))}
            </ul>
          </div>

          {/* Useful Links */}
          <div className="flex flex-col gap-4">
            <h2 className="text-[#0F2C59] font-bold text-base uppercase tracking-wide">
              {f?.usefulLinksTitle}
            </h2>
            <ul className="text-slate-600 text-sm flex flex-col gap-2">
              <Link
                href="/"
                className="transition-all ease-linear duration-150 hover:text-[#C8102E] hover:translate-x-0.5"
              >
                {f?.home}
              </Link>
              <Link
                href="/products"
                className="transition-all ease-linear duration-150 hover:text-[#C8102E] hover:translate-x-0.5"
              >
                {f?.collection}
              </Link>
              <Link
                href="/flashSell"
                className="transition-all ease-linear duration-150 hover:text-[#C8102E] hover:translate-x-0.5"
              >
                {f?.offer}
              </Link>
              <Link
                href="/products"
                className="transition-all ease-linear duration-150 hover:text-[#C8102E] hover:translate-x-0.5"
              >
                {f?.search}
              </Link>
            </ul>
          </div>

          {/* Help Center */}
          <div className="flex flex-col gap-4">
            <h2 className="text-[#0F2C59] font-bold text-base uppercase tracking-wide">
              {f?.helpCenterTitle}
            </h2>
            <ul className="text-slate-600 text-sm flex flex-col gap-2">
              <Link
                href="/my-account/dashboard"
                className="transition-all ease-linear duration-150 hover:text-[#C8102E] hover:translate-x-0.5"
              >
                {f?.myAccount}
              </Link>
              <Link
                href="/my-account/orders"
                className="transition-all ease-linear duration-150 hover:text-[#C8102E] hover:translate-x-0.5"
              >
                {f?.myOrders}
              </Link>
              <Link
                href="/contact-us"
                className="transition-all ease-linear duration-150 hover:text-[#C8102E] hover:translate-x-0.5"
              >
                {f?.contactUs}
              </Link>
              <Link
                href="/reseller"
                className="transition-all ease-linear duration-150 hover:text-[#C8102E] hover:translate-x-0.5"
              >
                {f?.reseller || "Reseller"}
              </Link>
            </ul>
          </div>

          {/* Legal */}
          <div className="flex flex-col gap-4">
            <h2 className="text-[#0F2C59] font-bold text-base uppercase tracking-wide">
              {f?.legalTitle}
            </h2>
            <ul className="text-slate-600 text-sm flex flex-col gap-2">
              <Link
                href="/terms"
                className="transition-all ease-linear duration-150 hover:text-[#C8102E] hover:translate-x-0.5"
              >
                {f?.terms}
              </Link>
              <Link
                href="/privacy-policy"
                className="transition-all ease-linear duration-150 hover:text-[#C8102E] hover:translate-x-0.5"
              >
                {f?.privacyPolicy}
              </Link>
              <Link
                href="/refund-and-return-policy"
                className="transition-all ease-linear duration-150 hover:text-[#C8102E] hover:translate-x-0.5"
              >
                {f?.refundPolicy}
              </Link>
            </ul>
          </div>
        </div>
      </div>

      {/* Bottom bar */}
      <div className="relative border-t border-slate-200 bg-white/80">
        <div className="max-w-7xl mx-auto px-5 sm:py-4 py-3 flex items-center justify-between gap-2 min-[700px]:flex-row flex-col">
          <p className="text-slate-600 text-sm font-medium">{copyrightText}</p>
          <Image
            src={PaymentGateway}
            alt="PaymentGateway"
            width={450}
            height={100}
          />
        </div>
      </div>
    </footer>
  );
};

export default Footer;
