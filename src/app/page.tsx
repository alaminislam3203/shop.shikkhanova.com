export const dynamic = 'force-dynamic';

import Category from './_components/Category';
import ForYou from './_components/ForYou';
import HeroCarousel from './_components/HeroCarousel';
import { Suspense } from 'react';
import FlashSale from './_components/Flash Sale/FlashSale';
import TopProduct from './_components/Top Products/TopProduct';
import TrendingProducts from './_components/TrendingProducts';
import OfferCarousel from './_components/OfferCarousel';
import EbookLibrarySection from './_components/EbookLibrarySection';
import PopularCategoriesSection from '@/components/PopularCategoriesSection';
import PopularAuthorsSection from '@/components/PopularAuthorsSection';
import ScrollAnimation from '../components/shared/ScrollAnimation';
import FlashSaleBanner from '@/components/FlashSaleBanner';

const Skeleton = ({ height = 'h-48' }: { height?: string }) => (
  <div className={`${height} bg-gray-100 animate-pulse rounded-2xl mx-5`} />
);

export default function Home() {
  return (
    <main className="space-y-8 overflow-hidden">
      <h1 className="sr-only">
        Shikkha Nova Shop (শিক্ষানোভা শপ) — অনলাইন বই, গাইড, ই-বুক, স্টেশনারি ও স্টুডেন্ট শপ বাংলাদেশ
      </h1>
      <Suspense fallback={<Skeleton height="h-64" />}>
        <HeroCarousel />
      </Suspense>

      <ScrollAnimation delay={0.05}>
        <Suspense fallback={<Skeleton height="h-32" />}>
          <Category />
        </Suspense>
      </ScrollAnimation>

      <ScrollAnimation delay={0.07}>
        <Suspense fallback={<Skeleton height="h-20" />}>
          <FlashSaleBanner />
        </Suspense>
      </ScrollAnimation>

      <ScrollAnimation delay={0.08}>
        <Suspense fallback={<Skeleton />}>
          <TrendingProducts />
        </Suspense>
      </ScrollAnimation>

      <ScrollAnimation delay={0.09}>
        <Suspense fallback={<Skeleton height="h-64" />}>
          <OfferCarousel />
        </Suspense>
      </ScrollAnimation>

      <ScrollAnimation delay={0.095}>
        <EbookLibrarySection />
      </ScrollAnimation>

      <ScrollAnimation delay={0.097}>
        <PopularCategoriesSection />
      </ScrollAnimation>

      <ScrollAnimation delay={0.099}>
        <PopularAuthorsSection />
      </ScrollAnimation>

      <ScrollAnimation delay={0.1}>
        <Suspense fallback={<Skeleton />}>
          <TopProduct />
        </Suspense>
      </ScrollAnimation>

      <ScrollAnimation delay={0.12}>
        <Suspense fallback={<Skeleton />}>
          <FlashSale />
        </Suspense>
      </ScrollAnimation>

      <ScrollAnimation delay={0.15}>
        <Suspense fallback={<Skeleton />}>
          <ForYou />
        </Suspense>
      </ScrollAnimation>
    </main>
  );
}

