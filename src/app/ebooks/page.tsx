import { Suspense } from 'react';
import type { Metadata } from 'next';
import { SHOP_SITE_NAME, SHOP_SITE_URL } from '@/lib/seoConfig';
import { getServerProducts } from '@/server/storefront-queries';
import { API_CONFIG } from '@/lib/api-config';
import EbookLibraryClient from './EbookLibraryClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'ফ্রি ই-বুক লাইব্রেরি (Open Library) — পড়ুন ও PDF ডাউনলোড করুন',
  description:
    'Shikkha Nova Shop ফ্রি ই-বুক লাইব্রেরি: বিজ্ঞান, গণিত, প্রোগ্রামিং, সাহিত্য, ইতিহাস ও ইসলামিক লক্ষ লক্ষ বই অনলাইনে পড়ুন এবং ফ্রি PDF ডাউনলোড করুন।',
  alternates: {
    canonical: `${SHOP_SITE_URL}/ebooks`,
  },
  openGraph: {
    title: `ফ্রি ই-বুক লাইব্রেরি | ${SHOP_SITE_NAME}`,
    description:
      'Open Library ও Shikkha Nova Shop-এর লক্ষ লক্ষ ফ্রি ই-বুক অনলাইনে পড়ুন এবং PDF ডাউনলোড করুন।',
    url: `${SHOP_SITE_URL}/ebooks`,
    type: 'website',
  },
};

export default async function EbooksPage() {
  const products = await getServerProducts(API_CONFIG.companyId).catch(() => []);
  const storeEbooks = (products || []).filter(
    (p) => p.productType === 'ebook' || p.productType === 'both',
  );

  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F4F6F9]" />}>
      <EbookLibraryClient storeEbooks={storeEbooks} />
    </Suspense>
  );
}
