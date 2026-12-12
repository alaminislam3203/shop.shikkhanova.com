"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { cn } from "../../../utils/cn";
import { useAuth } from "../../../context/AuthContext";
import { MdLogout, MdOutlineFeed, MdOutlineLocationOn, MdOutlineReviews } from "react-icons/md";
import { IoBookmarkOutline, IoHeartOutline, IoSettingsOutline } from "react-icons/io5";
import { RiHome5Line } from "react-icons/ri";
import { Button, Modal } from "antd";
import { useLanguage } from "@/context/LanguageContext";

const MobileTabs = () => {
  const path = usePathname().split("/").pop();
  const { logout } = useAuth();
  const router = useRouter();
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const { dict, lang } = useLanguage();
  const isBn = lang === "bn";
  const m = dict.menu;
  const mt = dict.mobileTabs;

  const menuItems = [
    {
      id: 1,
      name: m?.dashboard || "Dashboard",
      icon: <RiHome5Line size={20} />,
      link: "dashboard",
    },
    {
      id: 2,
      name: m?.accountSettings || dict.accountSettings?.title || "Account Settings",
      icon: <IoSettingsOutline size={20} />,
      link: "settings",
    },
    {
      id: 3,
      name: m?.myOrders || "My Orders",
      icon: <MdOutlineFeed size={20} />,
      link: "orders",
    },
    {
      id: 4,
      name: m?.savedAddress || "Saved Address",
      icon: <MdOutlineLocationOn size={20} />,
      link: "address",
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
      badge: "Soon" as string | null,
    },
  ];

  const handleConfirmLogout = () => {
    logout();
    setLogoutModalOpen(false);
    router.push("/");
  };

  return (
    <div className="md:hidden bg-white border border-gray-100 rounded-2xl p-3 shadow-sm mb-6">
      <div className="flex flex-col gap-2">
        {menuItems.map((item) => (
          <Link
            key={item.id}
            href={`/my-account/${item.link}`}
            className={cn(
              "flex items-center gap-3.5 px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-200",
              path === item.link
                ? "bg-black text-white shadow-md"
                : "bg-gray-50/80 text-gray-700 hover:bg-gray-100 hover:text-black border border-gray-100/80"
            )}
          >
            <span className="text-xl shrink-0">{item.icon}</span>
            <span className="flex-1 truncate">{item.name}</span>
            {item.badge && (
              <span
                className={cn(
                  "text-[10px] font-bold px-2 py-0.5 rounded-full leading-tight tracking-wide shrink-0",
                  path === item.link
                    ? "bg-amber-400 text-amber-950"
                    : "bg-amber-100 text-amber-800 border border-amber-200"
                )}
              >
                {item.badge}
              </span>
            )}
          </Link>
        ))}

        <button
          type="button"
          onClick={() => setLogoutModalOpen(true)}
          className="flex items-center gap-3.5 px-4 py-3 rounded-xl text-sm font-semibold bg-red-50 text-red-600 hover:bg-red-100 transition-all border border-red-100 cursor-pointer mt-1"
        >
          <MdLogout size={20} className="shrink-0" />
          <span className="flex-1 text-left">{mt?.logout || "Logout"}</span>
        </button>
      </div>

      <Modal
        title={mt?.logoutTitle || "Logout"}
        open={logoutModalOpen}
        onCancel={() => setLogoutModalOpen(false)}
        centered
        footer={
          <div className="flex justify-end gap-2">
            <Button onClick={() => setLogoutModalOpen(false)} className="rounded-full">
              {mt?.cancel || "Cancel"}
            </Button>
            <Button
              type="primary"
              danger
              onClick={handleConfirmLogout}
              className="rounded-full bg-red-600"
            >
              {mt?.confirmLogout || "Yes, Logout"}
            </Button>
          </div>
        }
      >
        <p className="py-4 text-gray-600">{mt?.logoutConfirm || "Are you sure you want to logout from your account?"}</p>
      </Modal>
    </div>
  );
};

export default MobileTabs;

