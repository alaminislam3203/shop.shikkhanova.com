import type { MetadataRoute } from 'next';
import { SHOP_SITE_URL } from '@/lib/seoConfig';

export default function robots(): MetadataRoute.Robots {
  const baseUrl = SHOP_SITE_URL.replace(/\/$/, '');

  return {
    rules: [
      {
        userAgent: '*',
        allow: [
          '/',
          '/products',
          '/products/',
          '/offer',
          '/categories',
          '/about',
          '/contact',
          '/privacy-policy',
          '/terms-conditions',
          '/refund-policy',
          '/track-order',
        ],
        disallow: [
          '/admin',
          '/admin/',
          '/api',
          '/api/',
          '/checkout',
          '/my-account',
          '/login',
          '/register',
          '/forgot-password',
          '/reseller',
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
    host: baseUrl,
  };
}
