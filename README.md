<div align="center">

# 🛒 MERXO HUB - E-COMMERCE CLIENT

### *A Premium, Next-Generation Multi-Vendor & Retail E-Commerce Platform*

[![Next.js](https://img.shields.io/badge/Next.js-16.1.6-black?style=for-the-badge&logo=next.js)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19.0.0-61DAFB?style=for-the-badge&logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9.3-3178C6?style=for-the-badge&logo=typescript)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-38B2AC?style=for-the-badge&logo=tailwind-css)](https://tailwindcss.com/)
[![Deployment](https://img.shields.io/badge/Vercel-Production-000000?style=for-the-badge&logo=vercel)](https://merxohub.pro.bd)

---

</div>

## 🌟 Overview

**Merxo Hub Client** is a state-of-the-art, feature-packed e-commerce web application engineered for extreme performance, fluid responsiveness, and premium user experience. Built with **Next.js 16 (App Router)**, **React 19**, and **Tailwind CSS**, it features full internationalization (Bangla & English), interactive product discovery, flash sales countdowns, order tracking, and a comprehensive user dashboard.

---

## ✨ Key Features

### 🛍️ Shopping & Discovery Experience
- 🔍 **Daraz-Style Animated Search**: Features smooth vertical slide transitions that cycle through trending category placeholders in real time.
- ⚡ **Flash Sales & Deals**: Real-time deals countdown timer and dedicated promotional sections.
- 🗂️ **Interactive Category Carousel**: Smooth auto-playing hero banners & category sliders powered by **Embla Carousel**.
- 🎛️ **Advanced Filtering & Sorting**: Instant product filtering by price range, availability, categories, and dynamic sorting (Price, Ratings, Popularity).

### 🌐 Multi-Language (i18n) & Localization
- 🇧🇩 **Bangla & English Support**: Dynamic language switcher accessible across header, profile dropdowns, and mobile drawers.
- ⚡ **Zero-Reload Switching**: Instant context-driven dictionary updates without full page reloads.

### 👤 User Account Portal
- 📊 **Comprehensive Dashboard**: View recent activity, profile information, and quick links.
- 📦 **Order Tracking & History**: Track order progression status in real time.
- 📍 **Saved Addresses & Wishlist**: Manage multi-address shipping details and saved items.
- 🖼️ **Profile Avatar Customization**: Integrated profile picture upload backed by Cloudinary CDN.

### 🛡️ Merchant & Ecosystem Utilities
- 🔍 **Fraud Checker Tool**: Specialized verification interface for customer trust and risk reduction.
- 💼 **Reseller Portal**: Dedicated onboarding and order management workflow for reseller partners.
- 📱 **Mobile-First UX**: Responsive bottom navigation bar, touch-friendly side drawers, and optimized touch targets.

---

## 🛠️ Tech Stack & Ecosystem

| Technology | Purpose |
| :--- | :--- |
| **[Next.js 16](https://nextjs.org/)** | App Router, Server Components, Turbopack, SSR/SSG |
| **[React 19](https://react.dev/)** | Core UI library & state management |
| **[TypeScript](https://www.typescriptlang.org/)** | Strict type safety and robust API typing |
| **[Tailwind CSS](https://tailwindcss.com/)** | Utility-first styling with modern design tokens |
| **[Ant Design](https://ant.design/)** | High-level UI components (Drawers, Modals, Spinners) |
| **[Axios](https://axios-http.com/)** | HTTP Client with centralized interceptors & extended timeouts |
| **[Embla Carousel](https://www.embla-carousel.com/)** | High-performance touch-enabled carousel sliders |
| **[Socket.io Client](https://socket.io/)** | Real-time websocket events |

---

## 📁 Project Structure

```bash
merxo-hub-e-commerse-client/
├── src/
│   ├── app/                      # Next.js 16 App Router Pages
│   │   ├── _components/          # Homepage Hero & Category components
│   │   ├── checkout/             # Order Checkout & Payment processing
│   │   ├── flashSell/            # Flash sales pages & deals
│   │   ├── fraud-checker/        # Merchant fraud verification tool
│   │   ├── my-account/           # User Portal (Dashboard, Orders, Settings, Address)
│   │   ├── products/             # Product catalog, FilterDrawer, ActiveFilter
│   │   ├── reseller/             # Reseller ecosystem onboarding
│   │   ├── globals.css           # Custom CSS animations & design tokens
│   │   └── layout.tsx            # Global layout wrapper
│   ├── components/               # Shared & Layout components
│   │   ├── drop down/            # ProfileDropDown & Navigation menus
│   │   ├── shared/               # LanguageSwitcher, CopyButton, EmblaCarousel
│   │   ├── BottomNav.tsx         # Mobile bottom navigation bar
│   │   └── Header.tsx            # Sticky Header with rotating search box
│   ├── context/                  # React Context (AuthContext, LanguageContext)
│   ├── i18n/                     # Localization dictionaries (en.json, bn.json)
│   └── lib/                      # API config & Axios service definitions
├── public/                       # Static images, assets, and branding logos
└── package.json                  # Dependencies & scripts
```

---

## 🚀 Getting Started

### 1️⃣ Prerequisites
Ensure you have the following installed on your machine:
- **Node.js**: `v18.x` or higher
- **npm**: `v9.x` or higher (or `pnpm` / `yarn`)

### 2️⃣ Installation

Clone the repository and install project dependencies:

```bash
# Clone the repository
git clone https://github.com/alaminislam3203/merxo-hub.git

# Navigate into the project folder
cd Merxo-Hub-E-Commerse-Client

# Install dependencies
npm install
```

### 3️⃣ Environment Variables Setup

Create a `.env.local` file in the root directory and configure your backend endpoint:

```env
NEXT_PUBLIC_API_BASE_URL=https://your-api-domain.com/api/v1
NEXT_PUBLIC_COMPANY_ID=your_company_id
```

### 4️⃣ Run Development Server

Start the Next.js local development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser to view the application.

---

## 📦 Deployment & Build

To create an optimized production build:

```bash
# Build production bundle
npm run build

# Start production server
npm start
```

### 🌩️ Vercel Deployment
This application is optimized for seamless deployment on **Vercel**:
1. Import the repository into Vercel.
2. Set Environment Variables (`NEXT_PUBLIC_API_BASE_URL`, `NEXT_PUBLIC_COMPANY_ID`).
3. Deploy! 🚀

---

<div align="center">

Designed & Developed with ❤️ by **Al Amin Islam & Merxo Team**

© 2026 **Merxo Hub**. All rights reserved.

</div>
