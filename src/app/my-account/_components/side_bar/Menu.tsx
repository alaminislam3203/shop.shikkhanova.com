"use client";
import { cn } from "../../../../utils/cn";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  MdOutlineFeed,
  MdOutlineLocationOn,
  MdOutlineReviews,
} from "react-icons/md";
import { RiHome5Line } from "react-icons/ri";
import { IoBookmarkOutline, IoHeartOutline, IoSettingsOutline } from "react-icons/io5";
import { useLanguage } from "@/context/LanguageContext";

const Menu = () => {
  const path = usePathname().split("/").pop();
  const { dict, lang } = useLanguage();
  const isBn = lang === "bn";
  const m = dict.menu;

  const menuItems = [
    {
      id: 1,
      name: m?.dashboard || "Dashboard",
      icon: <RiHome5Line size={20} />,
      link: "dashboard",
      badge: null as string | null,
    },
    {
      id: 2,
      name: m?.accountSettings || dict.accountSettings?.title || "Account Settings",
      icon: <IoSettingsOutline size={20} />,
      link: "settings",
      badge: null as string | null,
    },
    {
      id: 3,
      name: m?.myOrders || "My Orders",
      icon: <MdOutlineFeed size={20} />,
      link: "orders",
      badge: null as string | null,
    },
    {
      id: 4,
      name: m?.savedAddress || "Saved Address",
      icon: <MdOutlineLocationOn size={20} />,
      link: "address",
      badge: null as string | null,
    },
    {
      id: 5,
      name: m?.reviews || "Reviews",
      icon: <MdOutlineReviews size={20} />,
      link: "reviews",
      badge: null as string | null,
    },
    {
      id: 5.5,
      name: isBn ? "সংরক্ষিত ই-বুক" : "Saved E-Books",
      icon: <IoBookmarkOutline size={20} />,
      link: "saved-ebooks",
      badge: null as string | null,
    },
    {
      id: 6,
      name: m?.wishlist || dict.profile?.wishlist || "Wishlist",
      icon: <IoHeartOutline size={20} />,
      link: "wishlist",
      badge: "Upcoming" as string | null,
    },
  ];

  return (
    <div className="flex flex-col gap-3">
      {menuItems.map((item) => (
        <Link
          href={`/my-account/${item.link}`}
          key={item.id}
          className={cn(
            "flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium transition-all cursor-pointer hover:bg-brand-50 hover:text-[#0F2C59]",
            path === item.link ? "bg-[#0F2C59] text-white shadow-brand font-semibold hover:bg-[#0F2C59] hover:text-white" : "text-slate-700"
          )}
        >
          <div>{item.icon}</div>
          <div className="flex-1">{item.name}</div>
          {item.badge && (
            <span className="text-[9px] font-bold bg-[#C8102E]/10 text-[#C8102E] border border-[#C8102E]/20 px-1.5 py-0.5 rounded-full leading-tight tracking-wide">
              {item.badge}
            </span>
          )}
        </Link>
      ))}
    </div>
  );
};

export default Menu;

