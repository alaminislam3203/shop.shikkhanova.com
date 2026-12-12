import { Suspense } from 'react';
import type { Metadata } from 'next';
import { SHOP_SITE_NAME, SHOP_SITE_URL } from '@/lib/seoConfig';
import WikisourceReaderClient from './WikisourceReaderClient';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}): Promise<Metadata> {
  const params = await searchParams;
  const title = typeof params.title === 'string' ? params.title.trim() : '';

  return {
    title: title
      ? `${title} — অনলাইনে পড়ুন (বাংলা টেক্সট রিডার)`
      : 'বাংলা বই, গল্প ও কবিতা পড়ুন — ফ্রি বাংলা টেক্সট লাইব্রেরি',
    description: title
      ? `${title} সম্পূর্ণ বাংলায় অনলাইনে পড়ুন Shikkha Nova Shop ফ্রি বাংলা টেক্সট লাইব্রেরিতে।`
      : 'রবীন্দ্রনাথ ঠাকুর, কাজী নজরুল ইসলাম, শরৎচন্দ্র চট্টোপাধ্যায়, বঙ্কিমচন্দ্র, জীবনানন্দ দাশ ও সুকুমার রায়ের বাংলা বই, গল্প ও কবিতা পড়ুন ব্লগ আকারে।',
    alternates: {
      canonical: `${SHOP_SITE_URL}/ebooks/read`,
    },
    openGraph: {
      title: `${title || 'বাংলা টেক্সট লাইব্রেরি'} | ${SHOP_SITE_NAME}`,
      url: `${SHOP_SITE_URL}/ebooks/read`,
      type: 'article',
    },
  };
}

export default function WikisourceReadPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#fbf6ea]" />}>
      <WikisourceReaderClient />
    </Suspense>
  );
}
