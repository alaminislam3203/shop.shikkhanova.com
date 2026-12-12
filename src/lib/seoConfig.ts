export const SHOP_SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || 'https://shop.shikkhanova.com';
export const SHOP_SITE_NAME = 'Shikkha Nova Shop (শিক্ষানোভা শপ)';
export const MAIN_PLATFORM_URL = 'https://shikkhanova.com';
export const DEFAULT_SHOP_OG_IMAGE = `${SHOP_SITE_URL}/logo.png`;

export const SHOP_BRAND_KEYWORDS: string[] = [
  'Shikkha Nova Shop',
  'Shikkha Nova',
  'shikkhanova shop',
  'shop.shikkhanova.com',
  'শিক্ষানোভা শপ',
  'শিক্ষা নোভা শপ',
  'শিক্ষানোভা বুক স্টোর',
  'শিক্ষানোভা অনলাইন শপ',
  'shikkhanova book store',
  'shikkha nova ecommerce',
  'shikkhanova.com',
];

export const SHOP_BOOK_KEYWORDS: string[] = [
  // Bangla Book & Academic Keywords
  'অনলাইন বইয়ের দোকান বাংলাদেশ',
  'অনলাইনে বই কিনুন',
  'বাংলাদেশ বই শপ',
  'একাডেমিক বই অনলাইন',
  'পাঠ্যবই ও গাইড বই',
  'এনসিটিবি বই',
  'এসএসসি গাইড বই',
  'এসএসসি টেস্ট পেপার',
  'এইচএসসি গাইড বই',
  'এইচএসসি টেস্ট পেপার',
  'এইচএসসি প্রশ্ন ব্যাংক',
  'এসএসসি প্রশ্ন ব্যাংক',
  'বিশ্ববিদ্যালয় ভর্তি প্রস্তুতি বই',
  'মেডিকেল ভর্তি পরীক্ষার বই',
  'ইঞ্জিনিয়ারিং ভর্তি বই',
  'বিসিএস প্রস্তুতি বই',
  'চাকরির পরীক্ষার বই',
  'প্রাথমিক শিক্ষক নিয়োগ বই',
  'মাদ্রাসা বই',
  'ক্লাস ৬ থেকে ১২ গাইড',
  'ইংরেজি গ্রামার বই',
  'গণিত সমাধান বই',
  'পদার্থবিজ্ঞান বই',
  'রসায়ন বই',
  'জীববিজ্ঞান বই',
  'আইসিটি বই',
  'গল্প ও উপন্যাসের বই',
  'ইসলামিক বই বাংলাদেশ',
  'মোটিভেশনাল বই',
  'ই-বুক বাংলাদেশ',
  'পিডিএফ বই ডাউনলোড ও কেনা',
  // English & Banglish Book Keywords
  'buy books online bangladesh',
  'online book shop bd',
  'academic books bangladesh',
  'ssc guide book bd',
  'hsc guide book bd',
  'hsc test paper 2026',
  'ssc test paper 2026',
  'admission test books bd',
  'bcs preparation books',
  'job preparation books bangladesh',
  'question bank book bd',
  'nctb books bangladesh',
  'islamic books bd',
  'bangla novel books online',
  'ebook store bangladesh',
  'boi kinar website',
  'online boi bazar bd',
  'student books home delivery bd',
];

export const SHOP_STUDENT_PRODUCTS_KEYWORDS: string[] = [
  'স্টেশনারি সামগ্রী অনলাইন',
  'খাতা কলম পেন্সিল বক্স',
  'সায়েন্টিফিক ক্যালকুলেটর দাম বাংলাদেশ',
  'ক্যাসিও সায়েন্টিফিক ক্যালকুলেটর',
  'স্টুডেন্ট ব্যাকপ্যাক ও কলেজ ব্যাগ',
  'এলইডি স্টাডি টেবিল ল্যাম্প',
  'জ্যামিতি বক্স ও ড্রয়িং সামগ্রী',
  'মেকানিক্যাল কিবোর্ড ও মাউস',
  'ওয়্যারলেস হেডফোন ও ইয়ারবাড',
  'স্মার্ট ওয়াচ বাংলাদেশ',
  'ইনসুলেটেড পানির বোতল',
  'অফিস ও স্কুল সাপ্লাই',
  'student gadgets bangladesh',
  'scientific calculator price in bd',
  'study table lamp bd',
  'school backpack bangladesh',
  'stationery items online bd',
  'cash on delivery online shopping bd',
  'fast home delivery all over bangladesh',
  'ecommerce store bangladesh',
  'best student shop bd',
  'নীলফামারী অনলাইন শপ',
];

export const ALL_SHOP_KEYWORDS: string[] = [
  ...SHOP_BRAND_KEYWORDS,
  ...SHOP_BOOK_KEYWORDS,
  ...SHOP_STUDENT_PRODUCTS_KEYWORDS,
];

export function buildShopOrganizationJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Store',
    name: SHOP_SITE_NAME,
    alternateName: ['Shikkha Nova Shop', 'শিক্ষানোভা শপ'],
    url: SHOP_SITE_URL,
    logo: DEFAULT_SHOP_OG_IMAGE,
    image: DEFAULT_SHOP_OG_IMAGE,
    description:
      'Bangladesh’s trusted online bookstore & student essentials shop for academic books, SSC/HSC guides, BCS & admission books, e-books, stationery, and study gadgets with nationwide Cash on Delivery.',
    parentOrganization: {
      '@type': 'EducationalOrganization',
      name: 'Shikkha Nova (শিক্ষানোভা)',
      url: MAIN_PLATFORM_URL,
    },
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Nilphamari',
      addressRegion: 'Rangpur',
      addressCountry: 'BD',
    },
    areaServed: {
      '@type': 'Country',
      name: 'Bangladesh',
    },
    sameAs: [MAIN_PLATFORM_URL, SHOP_SITE_URL],
  };
}

export function buildShopWebsiteSearchJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SHOP_SITE_NAME,
    url: SHOP_SITE_URL,
    inLanguage: ['bn-BD', 'en-US'],
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${SHOP_SITE_URL}/products?search={search_term_string}`,
      },
      'query-input': 'required name=search_term_string',
    },
  };
}
