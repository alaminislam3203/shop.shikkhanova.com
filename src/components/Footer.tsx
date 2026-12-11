'use client';

import PaymentGateway from '../../public/images/payment-gateway.webp';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { API_CONFIG } from '../lib/api-config';
import { getCategories, getSystemUserByCompanyId } from '../lib/api-services';
import { Category } from '../types/category';
import { SystemUser } from '../types/system-user';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import {
  FaFacebookF,
  FaInstagram,
  FaPinterest,
  FaTiktok,
  FaWhatsapp,
  FaXTwitter,
  FaYoutube,
} from 'react-icons/fa6';
import { MdOutlineEmail } from 'react-icons/md';

const Footer = () => {
  const { userSession } = useAuth();
  const { dict } = useLanguage();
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
    return () => { mounted = false; };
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
    return () => { mounted = false; };
  }, [companyId]);

  const companyName = companyInfo?.companyName || 'Shikkha Nova Shop';
  const branchLocation = companyInfo?.branchLocation || 'Bangladesh';
  const phone = companyInfo?.phone || '';
  const email = companyInfo?.email || 'shikkhanova@gmail.com';

  const fallbackCategories = [
    { name: 'Books & Guides', slug: 'books-and-guides' },
    { name: 'Stationery', slug: 'stationery' },
    { name: 'Study Essentials', slug: 'study-essentials' },
    { name: 'Notebooks & Pens', slug: 'notebooks-and-pens' },
    { name: 'Electronics & Gadgets', slug: 'electronics-and-gadgets' },
    { name: 'Fashion & Lifestyle', slug: 'fashion-and-lifestyle' },
    { name: 'Home & Living', slug: 'home-and-living' },
    { name: 'Gift Items', slug: 'gift-items' },
    { name: 'Accessories', slug: 'accessories' },
    { name: 'Daily Essentials', slug: 'daily-essentials' },
  ];

  const isLoading = isCompanyLoading || isCategoriesLoading;
  const visibleCategories = categories.length ? categories : fallbackCategories;

  // Build copyright string
  const copyrightText = (f?.copyright ?? 'Copyright © {year} {company} All rights reserved.')
    .replace('{year}', String(new Date().getFullYear()))
    .replace('{company}', companyName);

  if (isLoading) {
    return (
      <footer className="bg-black">
        <div className="max-w-7xl mx-auto py-16 px-5 flex items-center justify-center">
          <div
            className="w-7 h-7 border-2 border-gray-500/30 border-t-white rounded-full animate-spin"
            role="status"
            aria-label="Loading"
          />
        </div>
      </footer>
    );
  }

  return (
    <footer className="bg-black mt-10">
      <div className="max-w-7xl mx-auto py-16 px-5 flex min-[910px]:flex-row flex-col gap-5">

        {/* Brand column */}
        <div className="flex flex-col gap-3 min-[910px]:flex-[0_0_30%]">
          <p className="text-[#ffffffe6]">
            <strong>{companyName}</strong>
            {companyName ? ' – ' : ''}
            {f?.tagline}
          </p>
          <p className="text-[#ffffffe6]">{branchLocation}</p>
          <p className="text-[#ffffffe6]">{phone}</p>
          <div className="flex gap-2 text-white">
            <Link
              href={`mailto:${email}`}
              className="border border-gray-500 rounded-lg p-2 text-lg hover:border-white hover:text-white transition-all duration-200 ease-linear cursor-pointer"
            >
              <MdOutlineEmail />
            </Link>
            <Link
              href="https://www.facebook.com"
              target="_blank"
              rel="noopener noreferrer"
              className="border border-gray-500 rounded-lg p-2 text-lg hover:border-white hover:text-white transition-all duration-200 ease-linear cursor-pointer"
            >
              <FaFacebookF />
            </Link>
            <Link
              href="https://www.youtube.com"
              target="_blank"
              rel="noopener noreferrer"
              className="border border-gray-500 rounded-lg p-2 text-lg hover:border-white hover:text-white transition-all duration-200 ease-linear cursor-pointer"
            >
              <FaYoutube />
            </Link>
            <Link
              href="https://api.whatsapp.com/send/?phone=8801313334279&text&type=phone_number&app_absent=0"
              target="_blank"
              rel="noopener noreferrer"
              className="border border-gray-500 rounded-lg p-2 text-lg hover:border-white hover:text-white transition-all duration-200 ease-linear cursor-pointer"
            >
              <FaWhatsapp />
            </Link>
            <Link
              href="https://x.com"
              target="_blank"
              rel="noopener noreferrer"
              className="border border-gray-500 rounded-lg p-2 text-lg hover:border-white hover:text-white transition-all duration-200 ease-linear cursor-pointer"
            >
              <FaXTwitter />
            </Link>
          </div>
        </div>

        {/* Links grid */}
        <div className="grid grid-cols-[repeat(auto-fit,_minmax(140px,_1fr))] w-full gap-2">

          {/* Categories */}
          <div className="flex flex-col gap-8">
            <h2 className="text-white font-medium text-lg">{f?.categoriesTitle}</h2>
            <ul className="text-[#ffffffe6] flex flex-col gap-1">
              {visibleCategories.slice(0, 6).map(category => (
                <Link
                  key={category.slug || category.name}
                  href={`/products?categories=${encodeURIComponent(category.name)}`}
                  className="transition-all ease-linear duration-150 hover:text-white"
                >
                  {category.name}
                </Link>
              ))}
            </ul>
          </div>

          {/* Useful Links */}
          <div className="flex flex-col gap-8">
            <h2 className="text-white font-medium text-lg">{f?.usefulLinksTitle}</h2>
            <ul className="text-[#ffffffe6] flex flex-col gap-1">
              <Link href="/" className="transition-all ease-linear duration-150 hover:text-white">
                {f?.home}
              </Link>
              <Link href="/products" className="transition-all ease-linear duration-150 hover:text-white">
                {f?.collection}
              </Link>
              <Link href="/flashSell" className="transition-all ease-linear duration-150 hover:text-white">
                {f?.offer}
              </Link>
              <Link href="/products" className="transition-all ease-linear duration-150 hover:text-white">
                {f?.search}
              </Link>
            </ul>
          </div>

          {/* Help Center */}
          <div className="flex flex-col gap-8">
            <h2 className="text-white font-medium text-lg">{f?.helpCenterTitle}</h2>
            <ul className="text-[#ffffffe6] flex flex-col gap-1">
              <Link href="/my-account/dashboard" className="transition-all ease-linear duration-150 hover:text-white">
                {f?.myAccount}
              </Link>
              <Link href="/my-account/orders" className="transition-all ease-linear duration-150 hover:text-white">
                {f?.myOrders}
              </Link>
              <Link href="/contact-us" className="transition-all ease-linear duration-150 hover:text-white">
                {f?.contactUs}
              </Link>
              <Link href="/reseller" className="transition-all ease-linear duration-150 hover:text-white">
                {f?.reseller || "Reseller"}
              </Link>
            </ul>
          </div>

          {/* Legal */}
          <div className="flex flex-col gap-8">
            <h2 className="text-white font-medium text-lg">{f?.legalTitle}</h2>
            <ul className="text-[#ffffffe6] flex flex-col gap-1">
              <Link href="/terms" className="transition-all ease-linear duration-150 hover:text-white">
                {f?.terms}
              </Link>
              <Link href="/privacy-policy" className="transition-all ease-linear duration-150 hover:text-white">
                {f?.privacyPolicy}
              </Link>
              <Link href="/refund-and-return-policy" className="transition-all ease-linear duration-150 hover:text-white">
                {f?.refundPolicy}
              </Link>
            </ul>
          </div>

        </div>
      </div>

      {/* Bottom bar */}
      <div className="border-t border-gray-700">
        <div className="max-w-7xl mx-auto px-5 sm:py-4 py-3 flex items-center justify-between gap-2 min-[700px]:flex-row flex-col">
          <p className="text-[#ffffffe6] text-[15px]">{copyrightText}</p>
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

