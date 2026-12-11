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
    default: 'Merxo Hub - E-commerse',
    template: '%s | MerxoHub',
  },
  description:
    'FreeStyle - Premium T-shirt brand. Shop quality menswear and stylish apparel.',
  keywords: [
    't-shirt',
    'menswear',
    'apparel',
    'FreeStyle',
    'Merxo-Hub',
    'fashion',
    'clothing',
  ],
  authors: [{ name: 'Merxo-Hub' }],
  creator: 'Merxo-Hub',
  openGraph: {
    title: 'Merxo Hub - E-commerse',
    description:
      'Merxo Hub - Premium T-shirt brand. Shop quality menswear and stylish apparel.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Merxo Hub - E-commerse',
    description:
      'Merxo Hub - Premium T-shirt brand. Shop quality menswear and stylish apparel.',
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
          className={`${hindSiliguriFonts.variable} font-hindSiliguri antialiased bg-white text-black`}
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

