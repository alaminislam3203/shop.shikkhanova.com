"use client";
import Image from "next/image";
import Link from "next/link";
import { Suspense, useState, useEffect, useMemo, useRef } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { CiSearch } from "react-icons/ci";
import { FaRegUser, FaXmark } from "react-icons/fa6";
import { IoLogInOutline, IoClose, IoHeartOutline } from "react-icons/io5";
import { FiLogIn, FiUserPlus } from "react-icons/fi";
import { cn } from "../utils/cn";
import ProfileDropDown from "./drop down/PrfofileDropDown";
import CartDrawer from "./shopping cart/CartDrawer";
import { useAuth } from "../context/AuthContext";
import { API_CONFIG } from "../lib/api-config";
import {
  getSystemUserByCompanyId,
  getTrendingProducts,
} from "../lib/api-services";
import LanguageSwitcher from "./shared/LanguageSwitcher";
import { useLanguage } from "@/context/LanguageContext";

const logoCache: Record<string, string> = {};
const DEFAULT_LOGO = "/logo.svg";
const FALLBACK_LOGO = "/images/logo.png";

const HeaderContent = () => {
  const pathname = usePathname();
  const { userSession, logout, loading: authLoading } = useAuth();
  const { lang, dict } = useLanguage();
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const [toggle, setToggle] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [logoSrc, setLogoSrc] = useState<string>(DEFAULT_LOGO);
  const [imageLoaded, setImageLoaded] = useState(false);

  useEffect(() => {
    setImageLoaded(false);
  }, [logoSrc]);

  // Trending categories placeholder state
  const [trendingCategories, setTrendingCategories] = useState<string[]>([]);
  const [placeholderIndex, setPlaceholderIndex] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const router = useRouter();
  const searchParams = useSearchParams();
  const isAuthenticated = Boolean(userSession?.accessToken);
  const fetchedRef = useRef(false);

  // Sync searchTerm with URL
  useEffect(() => {
    const search = searchParams.get("search");
    if (search) {
      setSearchTerm(search);
    } else {
      setSearchTerm("");
    }
  }, [searchParams]);

  const companyId = useMemo(
    () => userSession?.companyId || API_CONFIG.companyId,
    [userSession?.companyId],
  );

  useEffect(() => {
    if (!companyId || fetchedRef.current) return;

    if (logoCache[companyId]) {
      setLogoSrc(logoCache[companyId]);
      return;
    }

    fetchedRef.current = true;
    getSystemUserByCompanyId(companyId)
      .then((user) => {
        if (user?.companyLogo) {
          logoCache[companyId] = user.companyLogo;
          setLogoSrc(user.companyLogo);
        } else {
          setLogoSrc(DEFAULT_LOGO);
        }
      })
      .catch(() => {
        setLogoSrc(DEFAULT_LOGO);
      });
  }, [companyId]);

  // Fetch trending products to extract unique category names
  useEffect(() => {
    if (!companyId) return;
    getTrendingProducts(15, 10, companyId)
      .then((products) => {
        if (products && products.length > 0) {
          const categories = products
            .map((p) => {
              const catName =
                lang === "bn"
                  ? p.category?.name_bn ||
                    p.category?.name_en ||
                    p.category?.name
                  : p.category?.name_en || p.category?.name;
              return catName;
            })
            .filter(Boolean) as string[];

          const uniqueCategories = Array.from(new Set(categories));
          setTrendingCategories(uniqueCategories);
        }
      })
      .catch(() => {});
  }, [companyId, lang]);

  // Daraz-style rotating search placeholder
  useEffect(() => {
    if (trendingCategories.length <= 1) return;

    const interval = setInterval(() => {
      setIsAnimating(true);

      // Wait for exit animation
      setTimeout(() => {
        setPlaceholderIndex((prev) => (prev + 1) % trendingCategories.length);
        setIsAnimating(false);
      }, 300);
    }, 3000);

    return () => clearInterval(interval);
  }, [trendingCategories]);

  const activePlaceholder =
    trendingCategories.length > 0
      ? `${dict.header.searchPlaceholder} "${trendingCategories[placeholderIndex]}"...`
      : dict.header.searchPlaceholder;

  const handleSearch = () => {
    let query = searchTerm.trim();
    if (!query && trendingCategories.length > 0) {
      query = trendingCategories[placeholderIndex];
    }
    if (!query) return;
    router.push(`/products?search=${encodeURIComponent(query)}`);
  };

  const navItems = [
    { href: "/products", label: dict.nav.products },
    { href: "/ebooks", label: lang === "bn" ? "ফ্রি ই-বুক" : "Free E-Books" },
    { href: "/flashSell", label: dict.nav.flashSale },
    { href: "/contact-us", label: dict.nav.contactUs },
    { href: "/order-tracking", label: dict.nav.orderTracking },
  ];

  const [showTopBar, setShowTopBar] = useState(true);

  useEffect(() => {
    let ticking = false;

    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const currentScrollY = window.scrollY;
          // Hysteresis threshold to prevent scroll jitter/flicker
          if (currentScrollY <= 30) {
            setShowTopBar(true);
          } else if (currentScrollY > 60) {
            setShowTopBar(false);
          }
          ticking = false;
        });
        ticking = true;
      }
    };

    handleScroll();

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  const isNavActive = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);

  return (
    <nav className="bg-white/95 shadow-sm backdrop-blur-md sticky top-0 z-40 border-b border-slate-200">
      {/* Top Row: Centered Navigation Links + Language Switcher (hides smoothly on scroll) */}
      <div
        className={`hidden md:grid bg-[#0d6efd] text-white transition-all duration-500 ease-in-out ${
          showTopBar
            ? "grid-rows-[1fr] opacity-100 translate-y-0"
            : "grid-rows-[0fr] opacity-0 -translate-y-1 pointer-events-none"
        }`}
      >
        <div
          className={`min-h-0 transition-all duration-500 ${showTopBar ? "overflow-visible" : "overflow-hidden"}`}
        >
          <div className="max-w-7xl mx-auto px-5 py-1.5">
            <div className="flex items-center justify-center text-xs font-medium relative">
              {/* Centered Nav Links */}
              <ul className="hidden md:flex items-center gap-8 text-white">
                {navItems.map((item) => {
                  const active = isNavActive(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={cn(
                        "transition-colors font-semibold tracking-wide uppercase text-[12px]",
                        active
                          ? "underline underline-offset-4 text-white"
                          : "text-white/90 hover:text-white",
                      )}
                    >
                      {item.label}
                    </Link>
                  );
                })}
              </ul>

              {/* Right Language Switcher (Hidden on Mobile Header) */}
              <div className="absolute right-0 hidden md:flex items-center gap-3">
                <LanguageSwitcher />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Main Bar: Logo + Search Box + Cart Icon + Account Dropdown (Responsive sizes for Mobile vs Desktop) */}
      <div className="max-w-7xl px-3 sm:px-5 mx-auto flex items-center justify-between md:justify-center gap-2.5 sm:gap-4 md:gap-7 pt-1 pb-2 md:pt-1 md:pb-2.5">
        {/* Logo */}
        <Link href="/" className="shrink-0 flex items-center">
          {/* Logo container with fixed height matching original aspect ratio */}
          <div className="relative flex items-center h-12 sm:h-13 md:h-14 lg:h-16">
            {!imageLoaded && (
              <Image
                src={FALLBACK_LOGO}
                alt="Shikkha Nova Shop"
                width={170}
                height={65}
                unoptimized
                className="w-auto h-12 sm:h-13 md:h-14 lg:h-16 pointer-events-none object-contain"
                priority
              />
            )}
            {logoSrc && (
              <Image
                src={logoSrc}
                alt="Shikkha Nova Shop"
                width={170}
                height={65}
                unoptimized
                className={`transition-opacity duration-200 w-auto h-12 sm:h-13 md:h-14 lg:h-16 object-contain ${imageLoaded ? "opacity-100" : "absolute inset-0 opacity-0"}`}
                onLoad={() => setImageLoaded(true)}
                onError={() => {
                  if (logoSrc !== DEFAULT_LOGO && logoSrc !== FALLBACK_LOGO) {
                    setLogoSrc(DEFAULT_LOGO);
                  } else if (logoSrc === DEFAULT_LOGO) {
                    setLogoSrc(FALLBACK_LOGO);
                  }
                }}
              />
            )}
          </div>
        </Link>

        {/* Search Box */}
        <div className="flex-1 min-w-0 max-w-2xl lg:max-w-3xl bg-white rounded-md border border-slate-300 focus-within:border-[#0F2C59] flex items-center shadow-xs overflow-hidden h-11 sm:h-11 md:h-12 lg:h-[50px]">
          <div className="relative w-full h-full flex items-center px-2.5 sm:px-4 overflow-hidden">
            <input
              type="text"
              className="w-full h-full border-none outline-none bg-transparent text-xs sm:text-sm md:text-base text-[#1A202C] relative z-10"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleSearch();
                }
              }}
            />
            {!searchTerm && (
              <span
                key={placeholderIndex}
                className={cn(
                  "absolute left-2.5 sm:left-4",
                  "text-xs sm:text-sm md:text-base",
                  "text-slate-400 pointer-events-none",
                  "whitespace-nowrap",
                  "transition-all duration-300 ease-out",
                  isAnimating
                    ? "opacity-0 -translate-y-3"
                    : "opacity-100 translate-y-0 animate-placeholder-in",
                )}
              >
                {activePlaceholder}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={handleSearch}
            className="h-full bg-[#0F2C59] hover:bg-[#0A1E3C] text-white px-3 sm:px-4 md:px-6 flex items-center justify-center cursor-pointer transition-colors shrink-0"
            aria-label="Search"
          >
            <CiSearch className="text-lg sm:text-xl md:text-2xl" />
          </button>
        </div>

        {/* Right Actions: Cart & Account Dropdown Side-by-Side */}
        <div className="flex items-center gap-3 shrink-0">
          {/* Wishlist with Upcoming badge */}
          <Link
            href="/my-account/wishlist"
            className="relative hidden sm:flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#F4F6F9] hover:bg-brand-50 border border-slate-200 transition-colors text-[#0F2C59]"
            aria-label="Wishlist"
          >
            <IoHeartOutline size={22} />
            <span className="absolute -top-1.5 -right-1.5 text-[8px] font-bold bg-[#C8102E] text-white px-1.5 py-[1px] rounded-full leading-tight tracking-wide whitespace-nowrap shadow-sm">
              Soon
            </span>
          </Link>

          <CartDrawer />

          {!authLoading &&
            (isAuthenticated ? (
              <div className="hidden md:block">
                <ProfileDropDown />
              </div>
            ) : (
              <div className="hidden sm:flex items-center gap-2">
                <Link
                  href="/login"
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-[#0F2C59] hover:border-[#0d6efd] hover:text-[#0d6efd] transition-colors"
                >
                  <IoLogInOutline size={16} /> {dict.header.login}
                </Link>
                <Link
                  href="/register"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#C8102E] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#A50D26] transition-colors"
                >
                  <FaRegUser size={14} /> {dict.header.register}
                </Link>
              </div>
            ))}
        </div>
      </div>

      {/* Mobile Drawer */}
      <div
        className={`bg-white shadow-2xl fixed inset-y-0 left-0 w-72 z-50 transform transition-transform duration-300 ease-in-out border-r border-slate-200 ${
          toggle ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between p-4 border-b border-slate-100 bg-brand-gradient text-white">
          <span className="font-bold">Shikkha Nova Shop</span>
          <button
            onClick={() => setToggle(false)}
            className="p-1 text-white/80 hover:text-white"
          >
            <FaXmark size={20} />
          </button>
        </div>
        <ul className="flex flex-col gap-1 p-3">
          {navItems.map((item) => {
            const active = isNavActive(item.href);
            return (
              <Link
                key={item.href}
                onClick={() => setToggle(false)}
                href={item.href}
                className={cn(
                  "text-sm font-medium px-4 py-2.5 rounded-xl transition-colors",
                  active
                    ? "bg-[#0d6efd] text-white font-semibold"
                    : "text-slate-800 hover:bg-red-50 hover:text-[#C8102E]",
                )}
              >
                {item.label}
              </Link>
            );
          })}
          <li className="px-4 py-2 mt-2">
            <LanguageSwitcher />
          </li>
          {!isAuthenticated && (
            <div className="mt-2 pt-2 border-t border-gray-100 flex flex-col gap-2">
              <Link
                href="/login"
                onClick={() => setToggle(false)}
                className="flex items-center gap-2 text-sm font-medium px-4 py-2.5 rounded-xl hover:bg-gray-100 transition-colors text-gray-700"
              >
                <FiLogIn size={18} /> {dict.header.login}
              </Link>
              <Link
                href="/register"
                onClick={() => setToggle(false)}
                className="flex items-center gap-2 text-sm font-medium px-4 py-2.5 rounded-xl hover:bg-gray-100 transition-colors text-gray-700"
              >
                <FiUserPlus size={18} /> {dict.header.register}
              </Link>
            </div>
          )}
          {isAuthenticated && (
            <div className="px-4 py-2 mt-2">
              <ProfileDropDown onMenuAction={() => setToggle(false)} />
            </div>
          )}
        </ul>
      </div>

      {/* Overlay */}
      {toggle && (
        <div
          className="fixed inset-0 bg-black/50 z-40 transition-opacity backdrop-blur-sm"
          onClick={() => setToggle(false)}
        />
      )}

      {/* Logout Modal */}
      {logoutModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm mx-4 p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-[15px] font-semibold text-gray-900">
                {dict.header.logoutTitle || "Log Out"}
              </h3>
              <button
                type="button"
                onClick={() => setLogoutModalOpen(false)}
                className="rounded-lg p-1 text-gray-400 hover:bg-gray-100"
              >
                <IoClose size={20} />
              </button>
            </div>
            <p className="text-[13px] text-gray-500 mb-6">
              {dict.header.logoutConfirm}
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setLogoutModalOpen(false)}
                className="rounded-lg border border-gray-200 px-4 py-2 text-[13px] font-medium text-gray-600 hover:border-gray-300 transition-colors"
              >
                {dict.header.cancel}
              </button>
              <button
                type="button"
                onClick={() => {
                  logout();
                  setLogoutModalOpen(false);
                }}
                className="rounded-lg bg-[#C8102E] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#A50D26] transition-colors"
              >
                {dict.header.confirmLogout}
              </button>
            </div>
          </div>
        </div>
      )}
    </nav>
  );
};
const Header = () => {
  return (
    <Suspense fallback={null}>
      <HeaderContent />
    </Suspense>
  );
};

export default Header;
