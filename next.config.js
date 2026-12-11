const path = require('path');

/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },

  async rewrites() {
    let apiBaseUrl = process.env.API_BASE_URL || process.env.NEXT_PUBLIC_API_BASE_URL || 'https://merxo-hub-bakend.onrender.com';
    if (apiBaseUrl.startsWith('/api/backend')) {
      apiBaseUrl = 'https://merxo-hub-bakend.onrender.com';
    }
    if (apiBaseUrl && !apiBaseUrl.startsWith('http://') && !apiBaseUrl.startsWith('https://')) {
      apiBaseUrl = `https://${apiBaseUrl}`;
    }
    apiBaseUrl = apiBaseUrl.replace(/\/+$/, '');

    return [
      {
        source: '/api/backend/:path*',
        destination: `${apiBaseUrl}/:path*`,
      },
    ];
  },

  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'i5.walmartimages.com',
      },
      {
        protocol: 'https',
        hostname: '**.googleapis.com',
      },
      { protocol: 'https', hostname: 'plus.unsplash.com' },
      { protocol: 'https', hostname: 'images.unsplash.com' },
      { protocol: 'https', hostname: 'res.cloudinary.com' },
      { protocol: 'https', hostname: 'i.ibb.co' },
      {
        protocol: 'https',
        hostname: 'g8izugtr3lsr8cfx.public.blob.vercel-storage.com',
        pathname: '/uploads/**',
      },
      {
        protocol: 'https',
        hostname: 'g8izugtr3lsr8cfx.public.blob.vercel-storage.com',
      },
      {
        protocol: 'https',
        hostname: 'e-cdn.vercel.app',
        pathname: '/uploads/**',
      },
      {
        protocol: 'http',
        hostname: 'e-cdn.vercel.app',
        pathname: '/uploads/**',
      },
      {
        protocol: 'https',
        hostname: 'innowavelog-cdn.up.railway.app',
        pathname: '/uploads/**',
      },
      {
        protocol: 'http',
        hostname: 'innowavelog-cdn.up.railway.app',
        pathname: '/uploads/**',
      },
      {
        protocol: 'https',
        hostname: 'innowavecart-backend.up.railway.app',
        pathname: '/uploads/**',
      },
      {
        protocol: 'http',
        hostname: 'innowavecart-backend.up.railway.app',
        pathname: '/uploads/**',
      },
      {
        protocol: 'http',
        hostname: 'localhost',
        port: '8000',
        pathname: '/uploads/**',
      },
    ],
  },

  turbopack: {
    resolveAlias: {
      '@': './src',
    },
  },

  webpack: config => {
    config.resolve.alias = {
      ...(config.resolve.alias || {}),
      '@': path.resolve(__dirname, 'src'),
    };
    return config;
  },
};

module.exports = nextConfig;