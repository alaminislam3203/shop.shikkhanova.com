<div align="center">

# 🛒 SHIKKHA NOVA SHOP — FULL-STACK BOOKS, E-BOOKS & E-COMMERCE PLATFORM

### *A Unified Next.js 16 Storefront, Built-in REST API & AI-Powered Admin Panel for Books, NCTB Textbooks, Free Bangla E-Books, Stationery & Study Gear*

[![Next.js](https://img.shields.io/badge/Next.js-16.1.6-black?style=for-the-badge&logo=next.js)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19.0.0-61DAFB?style=for-the-badge&logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9.3-3178C6?style=for-the-badge&logo=typescript)](https://www.typescriptlang.org/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-TypeORM-336791?style=for-the-badge&logo=postgresql)](https://www.postgresql.org/)
[![Deployment](https://img.shields.io/badge/Vercel-Production-000000?style=for-the-badge&logo=vercel)](https://shop.shikkhanova.com)

</div>

---

## 🌟 Overview

**Shikkha Nova Shop** (`shop.shikkhanova.com`) is a full-stack Next.js 16 application combining:
1. **Customer Storefront** (`/`, `/products`, `/ebooks`, `/offer`, `/checkout`, `/my-account/*`)
2. **Built-in Backend REST API** (`/api/backend/*` powered by TypeORM & PostgreSQL)
3. **Full Admin, Reseller & SuperAdmin Panel** (`/admin/*` with Redux Toolkit / RTK Query, Groq AI Insights, Live Leaflet Analytics & Courier Integrations)

---

## ✨ Key Features

### 📚 Books, NCTB Textbooks & Discovery
- **Physical Books & NCTB Catalog**: Rich `bookMeta` support (author, publisher, edition, pages, subject, class level, binding) across academic, SSC/HSC/BCS/admission, and NCTB Class 4–12 textbooks (`scripts/import-demo-books.mjs` & `scripts/seed-demo-shop.mjs`).
- **Trending & Auto-Swipe Showcases**: Synchronized trending products API also consumed by the main **Shikkha Nova** platform (`HomeShopShowcase`).
- **Flash Sales, Offers & Promo Codes**: Dedicated `/offer` page with admin-managed image/offer banners (`/admin/banners-offers`) and active promo codes (`/admin/promocodes`).
- **Advanced Filtering & Dynamic Sorting**: Filter by category, price range, book metadata, and sort by popularity, rating, newest, or price.

### 📖 Free Bangla E-Books & Online Reader (`/ebooks`, `/ebooks/read`)
- **Bangla-First E-Book Library**: Curated Bengali authors & categories, Wikisource Bangla & Open Library integration, 18+ content filtering, and instant search auto-scroll.
- **Themed Web Reader (`WikisourceReaderClient`)**: Clean reading experience matching the Shikkha Nova Shop theme.
- **Saved E-Books**: Bookmark e-books locally and access them from `/my-account/dashboard` sidebar and mobile bottom-nav account drawer.

### 🗺️ Dynamic Bangladesh Location & Thana Support
- Powered by **`bangladesh-geojson`** & **`bangladesh-geo-data`** (`src/components/BdLocationSelector.tsx` & `src/lib/bd-locations.ts`).
- Searchable dropdowns for **Division → District → Upazila → Police Station / Thana → Post Office / Code → Dhaka Area**.
- Full end-to-end persistence in PostgreSQL (`tbl_users.thana`) across `/my-account/settings`, `/my-account/address`, `/checkout`, and `/admin/steadfast`.

### 🔐 Authentication, OTP & Branded Emails
- **NextAuth.js**: Google OAuth (with profile photo sync across header, `/my-account/settings`, and `/admin/statistics`) + Email/Password login.
- **OTP Password Reset (`/forgot-password`)**: Secure email OTP verification flow.
- **Branded Email Templates**: Shikkha Nova styled transactional & notification emails (`src/server/mailer/brandLayout.ts`).

### 👤 Customer Portal (`/my-account/*`)
- **Order Tracking & 1-Hour Cancellation Countdown**: Live countdown timer on `/my-account/orders` once an order enters `Processing` status.
- **Dynamic Checkout Prefill**: Auto-fills customer details, saved addresses, and `thana` from `/users/me` and `localStorage`.

### 🛡️ AI-Powered Admin Panel (`/admin/*`)
- **Real-Time Executive Dashboard (`/admin`)**: Live metrics for Total Products, Total Sales, Total Revenue (`৳`), Total Customers, Sales Overview, and Subscriber charts (Daily/Weekly/Monthly/Yearly).
- **AI Daily Report (`/admin/ai-report`)**: Groq-powered executive insights (`AIDAILYREPORT` / `GROQ_API_KEY`) with **Bangla / English / Minglish** translation, server-side **Bangla & English TTS audio** (`/api/backend/dashboard/tts`), and **A4 PDF Preview & Print/Download**.
- **Live Statistics (`/admin/statistics`)**: Interactive Bangladesh **Leaflet** map (`LiveStatisticsMap`) showing real order distribution across all 8 divisions, Top Performing Cities, and `TopCustomersTable` with real/Google avatars.
- **Order Management & Printable Invoice (`/admin/orders/:id`)**: Clean A4 invoice printing, status updates, and Steadfast/Pathao courier tools (`/admin/steadfast`).
- **Full Bangla Typography (`Li Ador Noirrit`)**: Unified **Li Ador Noirrit** font across both the storefront and the entire `/admin` panel (`--font-liAdorNoirrit`).

### 🚀 High-Impact SEO (`src/lib/seoConfig.ts`)
- Comprehensive metadata, JSON-LD structured data, and 1,500+ targeted keywords covering Bangladeshi books, SSC/HSC/BCS/Admission exams, voice-search queries, comparison keywords, and 64-district/thana local delivery terms.

---

## 🛠️ Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Framework** | Next.js 16.1.6 (App Router, Turbopack), React 19, TypeScript |
| **Database & ORM** | PostgreSQL + TypeORM (`src/server/db/data-source.ts`) |
| **Auth & Media** | NextAuth.js (Google + Credentials), Cloudinary CDN |
| **UI & Styling** | Tailwind CSS, Ant Design, Lucide & React Icons, Framer Motion |
| **Admin State & Charts** | Redux Toolkit + RTK Query, Recharts, ApexCharts, Leaflet |
| **Location & PDF** | `bangladesh-geojson`, `bangladesh-geo-data`, `jsPDF`, `jspdf-autotable` |
| **AI & Mail** | Groq API (`llama-3.1-8b-instant`), Nodemailer |

---

## 📁 Project Structure

```bash
Shikkha-Nova-Shop/
├── src/
│   ├── app/                      # Next.js App Router (Storefront + /api/backend/*)
│   │   ├── _components/          # Homepage sections, banners, book & trending showcases
│   │   ├── checkout/             # Checkout & BdLocationSelector integration
│   │   ├── ebooks/               # Free Bangla E-Books catalog & Wikisource reader
│   │   ├── my-account/           # Dashboard, Orders, Settings, Address, Saved E-Books
│   │   ├── offer/                # Promotional banners & promo codes page
│   │   ├── products/             # Catalog, filters, sorting, book detail view
│   │   └── admin/                # Catch-all mount for Admin SPA
│   ├── admin/                    # Admin Panel (Dashboard, AI Report, Statistics, Orders, Banners, Steadfast)
│   ├── components/               # Shared UI (Header, Footer, BottomNav, BdLocationSelector)
│   ├── lib/                      # API config, bd-locations, seoConfig, savedEbooks
│   └── server/                   # TypeORM entities, data-source, modules (users, products, orders, dashboard, etc.)
├── scripts/                      # Database & media seeders (seed-demo-shop.mjs, import-demo-books.mjs)
└── package.json
```

---

## 🚀 Getting Started

### 1️⃣ Prerequisites
- **Node.js**: `v18.x` or higher (`v22.x` recommended)
- **PostgreSQL**: Local or hosted (e.g., Neon / Supabase / Railway)

### 2️⃣ Installation
```bash
git clone https://github.com/alaminislam3203/shop.shikkhanova.com.git
cd Shikkha-Nova-Shop
npm install
```

### 3️⃣ Environment Variables (`.env`)
```env
DATABASE_URL="postgresql://user:password@host:5432/shikkhanova_shop?sslmode=require"
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="your-nextauth-secret"
GOOGLE_CLIENT_ID="your-google-client-id"
GOOGLE_CLIENT_SECRET="your-google-client-secret"

NEXT_PUBLIC_API_BASE_URL="/api/backend"
NEXT_PUBLIC_COMPANY_ID="COMP-000001"

CLOUDINARY_CLOUD_NAME="your_cloud_name"
CLOUDINARY_API_KEY="your_api_key"
CLOUDINARY_API_SECRET="your_api_secret"

GROQ_API_KEY="your_groq_api_key"
AIDAILYREPORT="your_groq_api_key"
AINESSAGE="your_groq_api_key"
AISALE="your_groq_api_key"
```

### 4️⃣ Run Development & Production
```bash
# Development server
npm run dev

# Seed initial demo products (optional)
npm run seed

# Production build & start
npm run build
npm run start
```
