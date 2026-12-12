import StorefrontShell from '@/components/StorefrontShell';
import BottomNav from '@/components/BottomNav';
import Footer from '@/components/Footer';
import Header from '@/components/Header';
import { AuthProvider } from '@/context/AuthContext';
import { CartProvider } from '@/context/CartContext';
import { LanguageProvider } from '@/context/LanguageContext';
import { theme } from '@/theme/antd';
import { liAdorNoirritFonts } from '@/app/fonts';
import { AntdRegistry } from '@ant-design/nextjs-registry';
import { ConfigProvider } from 'antd';
import type { Metadata } from 'next';
import { Toaster } from 'react-hot-toast';
import {
  ALL_SHOP_KEYWORDS,
  buildShopFaqJsonLd,
  buildShopOrganizationJsonLd,
  buildShopWebsiteSearchJsonLd,
  DEFAULT_SHOP_OG_IMAGE,
  SHOP_SITE_NAME,
  SHOP_SITE_URL,
} from '@/lib/seoConfig';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(SHOP_SITE_URL),
  title: {
    default:
      'Shikkha Nova Shop (শিক্ষানোভা শপ) - অনলাইন বই, গাইড, স্টেশনারি ও স্টুডেন্ট শপ বাংলাদেশ',
    template: '%s | Shikkha Nova Shop (শিক্ষানোভা শপ)',
  },
  description:
    'Shikkha Nova Shop (শিক্ষানোভা শপ) - বাংলাদেশের বিশ্বস্ত অনলাইন বই ও শিক্ষা উপকরণ শপ। SSC, HSC, BCS ও ভর্তি পরীক্ষার বই, একাডেমিক গাইড, ই-বুক, স্টেশনারি, ক্যালকুলেটর ও স্টাডি গ্যাজেট সারাদেশে ক্যাশ অন ডেলিভারিতে কিনুন।',
  keywords: ALL_SHOP_KEYWORDS,
  authors: [{ name: 'Shikkha Nova Shop', url: SHOP_SITE_URL }],
  creator: 'Shikkha Nova Shop',
  publisher: 'Shikkha Nova',
  alternates: {
    canonical: '/',
  },
  openGraph: {
    title:
      'Shikkha Nova Shop (শিক্ষানোভা শপ) - অনলাইন বই, গাইড ও শিক্ষা উপকরণ শপ',
    description:
      'SSC, HSC, BCS, ভর্তি পরীক্ষার বই, নোটস, ই-বুক, স্টেশনারি ও স্টাডি গ্যাজেট কিনুন সারাদেশে হোম ডেলিভারিতে।',
    url: SHOP_SITE_URL,
    siteName: SHOP_SITE_NAME,
    locale: 'bn_BD',
    type: 'website',
    images: [
      {
        url: DEFAULT_SHOP_OG_IMAGE,
        width: 1200,
        height: 630,
        alt: 'Shikkha Nova Shop - Online Book & Student Store Bangladesh',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title:
      'Shikkha Nova Shop (শিক্ষানোভা শপ) - অনলাইন বই ও শিক্ষা উপকরণ শপ',
    description:
      'বাংলাদেশের শিক্ষার্থীদের জন্য বই, গাইড, টেস্ট পেপার, ই-বুক ও স্টেশনারির বিশ্বস্ত অনলাইন শপ।',
    images: [DEFAULT_SHOP_OG_IMAGE],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
  },
  icons: {
    icon: '/favicon.ico',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ConfigProvider theme={theme}>
      <html lang="en">
        <head>
          <link
            rel="stylesheet"
            href="https://cdnjs.cloudflare.com/ajax/libs/animate.css/4.1.1/animate.min.css"
          />
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify(buildShopOrganizationJsonLd()),
            }}
          />
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify(buildShopWebsiteSearchJsonLd()),
            }}
          />
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify(buildShopFaqJsonLd()),
            }}
          />
        </head>
        <body
          className={`${liAdorNoirritFonts.variable} font-liAdorNoirrit antialiased bg-[#F4F6F9] text-[#1A202C] selection:bg-[#0F2C59] selection:text-white`}
        >
          <LanguageProvider>
            <AuthProvider>
              <CartProvider>
                <AntdRegistry>
                  <StorefrontShell
                    toaster={<Toaster />}
                    header={<Header />}
                    footer={<Footer />}
                    bottomNav={<BottomNav />}
                  >
                    {children}
                  </StorefrontShell>
                </AntdRegistry>
              </CartProvider>
            </AuthProvider>
          </LanguageProvider>
        </body>
      </html>
    </ConfigProvider>
  );
}

