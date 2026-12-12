import { cookies } from 'next/headers';
import { LANGUAGE_COOKIE } from '@/lib/language';
import {
  getServerOfferCards,
  getServerPublicPromocodes,
} from '@/server/storefront-queries';
import { API_CONFIG } from '@/lib/api-config';
import OfferClientView from './OfferClientView';
import type { OfferCardItem } from '../_components/OfferCarouselClient';

export const dynamic = 'force-dynamic';

const DEFAULT_OFFER_CARDS: OfferCardItem[] = [
  {
    id: 'default-1',
    title: 'বই হাতে পেয়ে টাকা পেমেন্ট!',
    subtitle: 'সারা দেশে ক্যাশ অন ডেলিভারি সুবিধা',
    buttonText: 'অর্ডার করুন',
    buttonLink: '/products',
    bgColor: '#0d6efd',
  },
  {
    id: 'default-2',
    title: 'সারাদেশে সর্বনিম্ন ডেলিভারি চার্জ',
    subtitle: 'দ্রুত ও নিরাপদ হোম ডেলিভারি',
    buttonText: 'বিস্তারিত',
    buttonLink: '/products',
    bgColor: '#C8102E',
  },
  {
    id: 'default-3',
    title: '১৪৯৯৳+ অর্ডারে ফ্রি হোম ডেলিভারি',
    subtitle: 'সীমিত সময়ের বিশেষ অফার',
    buttonText: 'শপিং করুন',
    buttonLink: '/products',
    bgColor: '#b45309',
  },
  {
    id: 'default-4',
    title: 'বইয়ের যেকোনো ত্রুটিতে রিটার্নের সুবিধা',
    subtitle: '৭ দিনের সহজ রিপ্লেসমেন্ট গ্যারান্টি',
    buttonText: 'পলিসি দেখুন',
    buttonLink: '/refund-and-return-policy',
    bgColor: '#0F2C59',
  },
  {
    id: 'default-5',
    title: 'প্রতি অর্ডারে থাকছে নিশ্চিত উপহার!',
    subtitle: 'বুকমার্ক ও স্টিকার ফ্রি',
    buttonText: 'শপিং করুন',
    buttonLink: '/products',
    bgColor: '#059669',
  },
];

export default async function OfferPage() {
  const cookieStore = await cookies();
  const isBn = cookieStore.get(LANGUAGE_COOKIE)?.value === 'bn';
  const companyId = API_CONFIG.companyId;

  const [dbOffers, promocodes] = await Promise.all([
    getServerOfferCards(companyId).catch(() => []),
    getServerPublicPromocodes(companyId).catch(() => []),
  ]);

  const now = new Date();
  const activePromocodes = (promocodes || []).filter((p: any) => {
    if (!p.isActive) return false;
    if (p.startsAt && new Date(p.startsAt) > now) return false;
    if (p.expiresAt && new Date(p.expiresAt) < now) return false;
    return true;
  });

  const offers: OfferCardItem[] =
    dbOffers && dbOffers.length > 0 ? dbOffers : DEFAULT_OFFER_CARDS;

  return (
    <OfferClientView
      offers={offers}
      promocodes={activePromocodes}
      isBn={isBn}
    />
  );
}
