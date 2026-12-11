"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { FaRegUser } from "react-icons/fa6";
import { GoHome } from "react-icons/go";
import { TbCategoryPlus } from "react-icons/tb";
import { IoFlash } from "react-icons/io5";
import { MdOutlineLocalShipping } from "react-icons/md";
import { useLanguage } from "@/context/LanguageContext";
import ProfileDropDown from "./drop down/PrfofileDropDown";

const BottomNav = () => {
  const pathname = usePathname();
  const { dict } = useLanguage();
  const d = dict.bottomNav;
  const [accountDrawerOpen, setAccountDrawerOpen] = useState(false);

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(href + "/");

  const premiumLabel = "text-[10px] leading-none font-medium tracking-wide";
  const itemBase =
    "py-2 flex flex-col items-center justify-center gap-1 transition-all duration-150 ease-linear cursor-pointer";
  const iconBase = "text-2xl";

  return (
    <>
      <div className="md:hidden block sticky left-0 right-0 bottom-0 border-t border-slate-200 bg-white/95 backdrop-blur-md shadow-[0_-4px_20px_-6px_rgba(15,44,89,0.08)] z-40">
        <div className="w-full grid grid-cols-5 gap-1 items-center px-2">
          {/* Home */}
          <Link
            href="/"
            className={`${itemBase} ${
              isActive("/") ? "text-[#0d6efd] font-semibold" : "text-slate-600 hover:text-[#C8102E]"
            }`}
          >
            <span className={iconBase}>
              <GoHome />
            </span>
            <span className={premiumLabel}>{d?.home || "হোম"}</span>
          </Link>

          {/* Flash Sale */}
          <Link
            href="/flashSell"
            className={`${itemBase} ${
              isActive("/flashSell")
                ? "text-[#C8102E] font-semibold"
                : "text-slate-600 hover:text-[#C8102E]"
            }`}
          >
            <span className={iconBase}>
              <IoFlash />
            </span>
            <span className={premiumLabel}>{d?.flashSale || "ফ্ল্যাশ সেল"}</span>
          </Link>

          {/* Products */}
          <Link
            href="/products"
            className={`${itemBase} ${
              isActive("/products")
                ? "text-[#0d6efd] font-semibold"
                : "text-slate-600 hover:text-[#C8102E]"
            }`}
          >
            <span className={iconBase}>
              <TbCategoryPlus />
            </span>
            <span className={premiumLabel}>{d?.products || "পণ্যসমূহ"}</span>
          </Link>

          {/* Order Tracking */}
          <Link
            href="/order-tracking"
            className={`${itemBase} ${
              isActive("/order-tracking")
                ? "text-[#0d6efd] font-semibold"
                : "text-slate-600 hover:text-[#C8102E]"
            }`}
          >
            <span className={iconBase}>
              <MdOutlineLocalShipping />
            </span>
            <span className={premiumLabel}>{d?.orderTracking || "অর্ডার ট্র্যাকিং"}</span>
          </Link>

          {/* Account Button (Triggers Side Menu Drawer) */}
          <button
            type="button"
            onClick={() => setAccountDrawerOpen(true)}
            className={`${itemBase} ${
              isActive("/my-account")
                ? "text-[#0d6efd] font-bold"
                : "text-slate-600 hover:text-[#C8102E]"
            }`}
          >
            <span className={iconBase}>
              <FaRegUser />
            </span>
            <span className={premiumLabel}>{d?.account || "অ্যাকাউন্ট"}</span>
          </button>
        </div>
      </div>

      {/* Profile Side Menu Drawer (Exact same drawer as Header profile) */}
      <ProfileDropDown
        hideAvatar={true}
        externalOpen={accountDrawerOpen}
        onExternalClose={() => setAccountDrawerOpen(false)}
      />
    </>
  );
};

export default BottomNav;

