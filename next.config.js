const path = require('path');

/** @type {import('next').NextConfig} */
const nextConfig = {
  distDir: process.env.NODE_ENV === 'development' ? '.next-dev' : '.next',
  reactStrictMode: false,
  typescript: {
    ignoreBuildErrors: true,
  },
  experimental: {
    optimizePackageImports: [
      'antd',
      '@ant-design/icons',
      'lucide-react',
      'react-icons',
      'recharts',
      'framer-motion',
      'date-fns',
    ],
  },
  serverExternalPackages: [
    'typeorm',
    'reflect-metadata',
    'pg',
    'nodemailer',
    'bcryptjs',
    'jsonwebtoken',
    'cloudinary',
  ],

  // Backend is now built-in (src/app/api/backend/[...path]/route.ts).
  // Uploaded files are stored in ./uploads and served through the backend route.
  async rewrites() {
    return [
      {
        source: '/uploads/:path*',
        destination: '/api/backend/uploads/:path*',
      },
    ];
  },

  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'i5.walmartimages.com',
      },
      {
        protocol: 'https',
        hostname: '**.googleapis.com',
      },
      {
        protocol: 'https',
        hostname: '**.googleusercontent.com',
      },
      { protocol: 'https', hostname: 'plus.unsplash.com' },
      { protocol: 'https', hostname: 'images.unsplash.com' },
      { protocol: 'https', hostname: 'res.cloudinary.com' },
      { protocol: 'https', hostname: 'i.ibb.co' },
      { protocol: 'https', hostname: 'covers.openlibrary.org' },
      { protocol: 'https', hostname: 'archive.org' },
      { protocol: 'https', hostname: 'upload.wikimedia.org' },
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