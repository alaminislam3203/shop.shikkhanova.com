import { cookies } from 'next/headers';
import { LANGUAGE_COOKIE } from '@/lib/language';
import { getServerOfferCards } from '@/server/storefront-queries';
import { API_CONFIG } from '@/lib/api-config';
import OfferCarouselClient, { OfferCardItem } from './OfferCarouselClient';

const getDefaultOfferCards = (isBn: boolean): OfferCardItem[] =>
  isBn
    ? [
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
          buttonLink: '/offer',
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
          buttonText: 'অফার দেখুন',
          buttonLink: '/offer',
          bgColor: '#059669',
        },
      ]
    : [
        {
          id: 'default-1',
          title: 'Cash on Delivery Nationwide!',
          subtitle: 'Pay when you receive your books',
          buttonText: 'Order Now',
          buttonLink: '/products',
          bgColor: '#0d6efd',
        },
        {
          id: 'default-2',
          title: 'Lowest Delivery Charge in BD',
          subtitle: 'Fast & secure home delivery',
          buttonText: 'Details',
          buttonLink: '/offer',
          bgColor: '#C8102E',
        },
        {
          id: 'default-3',
          title: 'Free Delivery on Orders ৳1499+',
          subtitle: 'Limited time special offer',
          buttonText: 'Shop Now',
          buttonLink: '/products',
          bgColor: '#b45309',
        },
        {
          id: 'default-4',
          title: 'Easy Return on Damaged Books',
          subtitle: '7-day hassle-free replacement',
          buttonText: 'View Policy',
          buttonLink: '/refund-and-return-policy',
          bgColor: '#0F2C59',
        },
        {
          id: 'default-5',
          title: 'Guaranteed Gift Every Order!',
          subtitle: 'Free bookmark & stickers',
          buttonText: 'See Offers',
          buttonLink: '/offer',
          bgColor: '#059669',
        },
      ];

export default async function OfferCarousel() {
  const cookieStore = await cookies();
  const isBn = cookieStore.get(LANGUAGE_COOKIE)?.value === 'bn';

  const dbOffers = await getServerOfferCards(API_CONFIG.companyId).catch(
    () => [],
  );
  const offers: OfferCardItem[] =
    dbOffers && dbOffers.length > 0 ? dbOffers : getDefaultOfferCards(isBn);

  return <OfferCarouselClient offers={offers} isBn={isBn} />;
}
