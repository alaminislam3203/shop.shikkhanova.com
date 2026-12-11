import StorefrontShell from '@/components/StorefrontShell';
import BottomNav from '@/components/BottomNav';
import Footer from '@/components/Footer';
import Header from '@/components/Header';
import { AuthProvider } from '@/context/AuthContext';
import { CartProvider } from '@/context/CartContext';
import { LanguageProvider } from '@/context/LanguageContext';
import { theme } from '@/theme/antd';
import { hindSiliguriFonts } from '@/app/fonts';
import { AntdRegistry } from '@ant-design/nextjs-registry';
import { ConfigProvider } from 'antd';
import type { Metadata } from 'next';
import { Toaster } from 'react-hot-toast';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: 'Shikkha Nova Shop - Books, Educational Supplies & Online Shopping',
    template: '%s | Shikkha Nova Shop',
  },
  description:
    'Shikkha Nova Shop - Your trusted online store for books, educational supplies, stationery, gadgets, fashion, and everyday essentials across Bangladesh.',
  keywords: [
    'Shikkha Nova Shop',
    'Shikkha Nova',
    'books',
    'educational supplies',
    'stationery',
    'online shopping',
    'ecommerce',
    'Bangladesh',
  ],
  authors: [{ name: 'Shikkha Nova Shop' }],
  creator: 'Shikkha Nova Shop',
  openGraph: {
    title: 'Shikkha Nova Shop - Books, Educational Supplies & Online Shopping',
    description:
      'Shikkha Nova Shop - Shop books, educational supplies, stationery, gadgets, fashion, and everyday essentials online.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Shikkha Nova Shop - Books, Educational Supplies & Online Shopping',
    description:
      'Shikkha Nova Shop - Shop books, educational supplies, stationery, gadgets, fashion, and everyday essentials online.',
  },
  robots: {
    index: true,
    follow: true,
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
        </head>
        <body
          className={`${hindSiliguriFonts.variable} font-hindSiliguri antialiased bg-[#F4F6F9] text-[#1A202C] selection:bg-[#0F2C59] selection:text-white`}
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

