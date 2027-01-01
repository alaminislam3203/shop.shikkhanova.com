"use client";

import { FaEdit } from "react-icons/fa";
import {
  FiMail,
  FiUser,
  FiPhone,
  FiMapPin,
  FiTruck,
  FiPackage,
  FiMap,
  FiStar,
  FiShoppingBag,
  FiLock,
  FiCheckCircle,
  FiXCircle,
  FiClock,
  FiBookOpen,
  FiTrash2,
} from "react-icons/fi";
import {
  getSavedEbooks,
  removeSavedEbook,
  SAVED_EBOOKS_EVENT,
  type SavedEbookItem,
} from "@/lib/savedEbooks";
import Image, { StaticImageData } from "next/image";
import Man_Avatar from "../../../../public/images/avatar/man.png";
import CopyButton from "../../../components/shared/CopyButton";
import { useAuth } from "../../../context/AuthContext";
import { useEffect, useState, useCallback } from "react";
import axios from "axios";
import { getApiUrl, getApiHeaders, API_CONFIG } from "../../../lib/api-config";
import Link from "next/link";
import { useLanguage } from "@/context/LanguageContext";

interface UserProfile {
  id: number;
  name: string;
  email: string;
  phone?: string;
  address?: string;
  district?: string;
  avatar?: string;
  image?: string;
  photo?: string;
  profileImage?: string;
  successfulOrdersCount?: number;
  cancelledOrdersCount?: number;
}

// Helper to format avatar URL
const formatAvatarUrl = (url: any): string | StaticImageData => {
  if (!url || typeof url !== 'string' || url.trim() === '') return Man_Avatar;
  if (
    url.startsWith('http://') ||
    url.startsWith('https://') ||
    url.startsWith('blob:') ||
    url.startsWith('data:')
  ) {
    return url;
  }
  const base = API_CONFIG.baseURL ? API_CONFIG.baseURL.replace(/\/$/, '') : '';
  const path = url.startsWith('/') ? url : `/${url}`;
  return `${base}${path}`;
};

type OrderStats = {
  total: number;
  delivered: number;
  cancelled: number;
  inProgress: number;
};

type MyOrderSummary = {
  id: number;
  status?: string;
  createdAt?: string;
  shippingTrackingId?: string;
};

export default function Dashboard() {
  const { userSession, logout } = useAuth();
  const { dict, lang } = useLanguage();
  const isBn = lang === "bn";
  const d = dict.dashboard;

  const [savedEbooks, setSavedEbooks] = useState<SavedEbookItem[]>([]);
  useEffect(() => {
    const sync = () => setSavedEbooks(getSavedEbooks());
    sync();
    window.addEventListener(SAVED_EBOOKS_EVENT, sync);
    return () => window.removeEventListener(SAVED_EBOOKS_EVENT, sync);
  }, []);

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [recentOrders, setRecentOrders] = useState<MyOrderSummary[]>([]);
  const [orderStats, setOrderStats] = useState<OrderStats>({
    total: 0,
    delivered: 0,
    cancelled: 0,
    inProgress: 0,
  });
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [editData, setEditData] = useState({
    name: "",
    phone: "",
    address: "",
  });

  const fetchProfile = useCallback(async () => {
    try {
      const response = await axios.get(getApiUrl("/users/me"), {
        headers: getApiHeaders(userSession?.accessToken),
      });
      const userData = response.data.data;
      setProfile(userData);
      setEditData({
        name: userData.name || "",
        phone: userData.phone || "",
        address: userData.address || "",
      });
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        logout();
        window.location.href = "/login?callbackUrl=/my-account/dashboard";
        return;
      }
      console.error("Error fetching profile:", error);
    } finally {
      setLoading(false);
    }
  }, [userSession?.accessToken, logout]);

  const fetchOrdersCount = useCallback(async () => {
    try {
      const response = await axios.get(getApiUrl("/orders/my-orders"), {
        headers: getApiHeaders(userSession?.accessToken),
      });
      const orders: MyOrderSummary[] = response.data.data || [];
      setRecentOrders(
        orders
          .filter((o) => o.shippingTrackingId?.trim())
          .slice(0, 5)
      );
      const delivered = orders.filter(
        (o) => (o.status || "").toLowerCase() === "delivered",
      ).length;
      const cancelled = orders.filter(
        (o) => (o.status || "").toLowerCase() === "cancelled",
      ).length;
      const inProgress = orders.filter((o) => {
        const s = (o.status || "").toLowerCase();
        return (
          s === "pending" ||
          s === "processing" ||
          s === "paid" ||
          s === "shipped"
        );
      }).length;

      setOrderStats({
        total: orders.length || 0,
        delivered,
        cancelled,
        inProgress,
      });
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        logout();
        return;
      }
      console.error("Error fetching orders count:", error);
    }
  }, [userSession?.accessToken, logout]);

  useEffect(() => {
    if (userSession?.user && !profile) {
      const u = userSession.user as unknown as UserProfile;
      setProfile({
        id: Number(u.id || userSession.userId || 0),
        name: u.name || userSession.name || "",
        email: u.email || userSession.email || "",
        phone: u.phone,
        address: u.address,
        district: u.district,
        division: u.division,
        avatar: u.avatar,
      });
      setEditData({
        name: u.name || userSession.name || "",
        phone: u.phone || "",
        address: u.address || "",
      });
      setLoading(false);
    }
    if (userSession?.accessToken) {
      fetchProfile();
      fetchOrdersCount();
    }
  }, [userSession, fetchProfile, fetchOrdersCount]);

  const handleUpdateProfile = async () => {
    try {
      setSaving(true);
      setSaveError(null);
      const response = await axios.patch(getApiUrl("/users/me"), editData, {
        headers: getApiHeaders(userSession?.accessToken),
      });
      setProfile(response.data.data);
      setIsEditing(false);
    } catch (error) {
      console.error("Error updating profile:", error);
      setSaveError("Failed to update profile. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <section className="w-full flex justify-center items-center min-h-[320px]">
        <div className="max-w-md w-full text-center space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full bg-gray-100 px-4 py-1 border border-gray-200">
            <span className="h-2 w-2 rounded-full bg-black animate-pulse" />
            <span className="text-[11px] font-medium text-gray-700">
              {d?.loadingTitle || "Loading your dashboard"}
            </span>
          </div>
          <p className="text-sm text-gray-600">
            {d?.loadingDesc || "Fetching your profile and recent activity. Please wait a moment."}
          </p>
        </div>
      </section>
    );
  }

  if (!profile) {
    return (
      <section className="w-full flex justify-center items-center min-h-[320px]">
        <div className="max-w-md w-full text-center space-y-3 rounded-2xl border border-gray-200 bg-gray-50 px-6 py-6">
          <p className="text-sm font-semibold text-gray-800">
            {d?.profileLoadError || "Failed to load profile"}
          </p>
          <p className="text-xs md:text-sm text-gray-700">
            {d?.profileLoadErrorDesc || "Please refresh the page or try again later."}
          </p>
        </div>
      </section>
    );
  }

  const profileCompletion = {
    name: Boolean(profile.name?.trim()),
    phone: Boolean(profile.phone?.trim()),
    address: Boolean(profile.address?.trim()),
  };
  const completionScore = Object.values(profileCompletion).filter(Boolean).length;

  return (
    <div className="w-full flex flex-col gap-6">
      <div className="rounded-2xl bg-black text-white shadow-md px-4 py-4 sm:px-5 sm:py-5 md:px-6 md:py-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-2">
            <p className="text-[11px] font-semibold tracking-[0.18em] uppercase text-white/80">
              {d?.myAccount || "My Account"}
            </p>
            <h2 className="text-xl md:text-2xl font-semibold">
              {d?.welcome || "Welcome,"} {profile.name || "customer"}
            </h2>
            <p className="text-xs sm:text-sm text-white/90 max-w-md">
              {d?.dashboardDesc || "Manage your orders, addresses, and profile information from one place."}
            </p>
          </div>
          <div className="flex flex-col sm:items-end gap-3 w-full sm:w-auto">
            <div className="flex items-center gap-3 bg-white/10 rounded-2xl px-3 py-2 sm:px-4 sm:py-3 backdrop-blur">
              <div className="relative h-10 w-10 shrink-0 rounded-full overflow-hidden bg-white/20 border border-white/30 flex items-center justify-center">
                <Image
                  src={formatAvatarUrl(
                    profile.avatar ||
                      profile.image ||
                      profile.photo ||
                      profile.profileImage
                  )}
                  className="rounded-full object-cover w-full h-full"
                  alt="User Avatar"
                  width={40}
                  height={40}
                  unoptimized={true}
                />
              </div>
              <div className="flex flex-col">
                <span className="text-xs uppercase tracking-wide text-white/80">
                  {d?.loggedInAs || "Logged in as"}
                </span>
                <span className="text-sm sm:text-base font-medium truncate max-w-[180px] sm:max-w-[220px]">
                  {profile.email}
                </span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:gap-3 w-full sm:w-auto">
              <div className="rounded-xl bg-white/10 px-3 py-2 flex flex-col gap-1">
                <span className="text-[11px] uppercase tracking-wide text-white/80">
                  {d?.profileSetup || "Profile Setup"}
                </span>
                <span className="text-xs sm:text-sm font-medium">
                  {completionScore}/3 {d?.completedOf || "completed of 3"}
                </span>
              </div>
              <div className="rounded-xl bg-white/10 px-3 py-2 flex flex-col gap-1">
                <span className="text-[11px] uppercase tracking-wide text-white/80">
                  {d?.accountStatus || "Account Status"}
                </span>
                <span className="text-xs sm:text-sm font-medium">
                  {d?.activeMember || "Active Member"}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-2xl border border-gray-100 bg-white/90 shadow-sm px-4 py-4 flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] uppercase tracking-wide text-gray-500">
              {d?.totalOrders || "Total Orders"}
            </p>
            <p className="text-xl font-semibold text-gray-900">
              {orderStats.total}
            </p>
            <Link
              href="/my-account/orders"
              className="mt-2 inline-flex text-xs font-medium text-black hover:text-gray-700"
            >
              {d?.viewOrders || "View Orders"}
            </Link>
          </div>
          <span className="h-10 w-10 rounded-2xl bg-gray-100 text-gray-700 flex items-center justify-center">
            <FiPackage size={18} />
          </span>
        </div>
        <div className="rounded-2xl border border-gray-100 bg-white/90 shadow-sm px-4 py-4 flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] uppercase tracking-wide text-gray-500">
              {d?.delivered || "Delivered"}
            </p>
            <p className="text-xl font-semibold text-gray-900">
              {orderStats.delivered}
            </p>
            <p className="mt-2 text-[11px] text-gray-500">
              {d?.successfulDelivery || "Successful deliveries"}
            </p>
          </div>
          <span className="h-10 w-10 rounded-2xl bg-gray-100 text-gray-700 flex items-center justify-center">
            <FiCheckCircle size={18} />
          </span>
        </div>
        <div className="rounded-2xl border border-gray-100 bg-white/90 shadow-sm px-4 py-4 flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] uppercase tracking-wide text-gray-500">
              {d?.inProgress || "In Progress"}
            </p>
            <p className="text-xl font-semibold text-gray-900">
              {orderStats.inProgress}
            </p>
            <p className="mt-2 text-[11px] text-gray-500">
              {d?.pendingShipped || "Pending / Shipped"}
            </p>
          </div>
          <span className="h-10 w-10 rounded-2xl bg-gray-100 text-gray-600 flex items-center justify-center">
            <FiClock size={18} />
          </span>
        </div>
        <div className="rounded-2xl border border-gray-100 bg-white/90 shadow-sm px-4 py-4 flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] uppercase tracking-wide text-gray-500">
              {d?.cancelled || "Cancelled"}
            </p>
            <p className="text-xl font-semibold text-gray-900">
              {orderStats.cancelled}
            </p>
            <p className="mt-2 text-[11px] text-gray-500">{d?.cancelledOrders || "Cancelled orders"}</p>
          </div>
          <span className="h-10 w-10 rounded-2xl bg-gray-200 text-gray-700 flex items-center justify-center">
            <FiXCircle size={18} />
          </span>
        </div>
      </div>

      <div className="grid gap-4 lg:gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-gray-100 bg-white/90 shadow-sm px-4 py-4 sm:px-5 sm:py-5 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="h-9 w-9 rounded-full bg-gray-100 text-gray-700 flex items-center justify-center">
                <FiTruck size={18} />
              </span>
              <div>
                <h2 className="text-base md:text-lg font-semibold text-gray-900">
                  {d?.trackingIds || "Copy Tracking ID"}
                </h2>
                <p className="text-xs text-gray-500">
                  {d?.trackingIdsDesc || "Copy recent order tracking IDs in one click"}
                </p>
              </div>
            </div>
          </div>
          {recentOrders.length > 0 ? (
            <div className="space-y-2">
              {recentOrders.map((order) => (
                <div
                  key={order.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-gray-200 bg-gray-50/40 px-3 py-2"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-xs font-medium text-gray-600 shrink-0">
                      {d?.orderNo || "Order #"}{order.id}
                    </span>
                    <span className="font-mono text-sm font-semibold text-gray-800 truncate">
                      {order.shippingTrackingId}
                    </span>
                  </div>
                  <CopyButton
                    text={order.shippingTrackingId || ""}
                    size={12}
                    className="!px-2 !py-0.5 shrink-0"
                  />
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-gray-500">
              {d?.noTrackingOrders || "No orders with tracking ID. Go to Orders section."}
            </p>
          )}
        </div>

        <div className="rounded-2xl border border-gray-100 bg-white/90 shadow-sm px-4 py-4 sm:px-5 sm:py-5 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="h-9 w-9 rounded-full bg-gray-100 text-gray-700 flex items-center justify-center">
                <FiShoppingBag size={18} />
              </span>
              <div>
                <h2 className="text-base md:text-lg font-semibold text-gray-900">
                  {d?.quickActions || "Quick Actions"}
                </h2>
                <p className="text-xs text-gray-500">
                  {d?.quickActionsDesc || "Jump to what you need in one tap."}
                </p>
              </div>
            </div>
          </div>

          <div className="grid gap-2">
            <Link
              href="/my-account/settings"
              className="group flex items-center justify-between gap-3 rounded-2xl border border-gray-100 bg-white px-4 py-3 hover:bg-gray-50"
            >
              <div className="flex items-center gap-3">
                <span className="h-10 w-10 rounded-2xl bg-emerald-50 text-gray-700 flex items-center justify-center">
                  <FiUser />
                </span>
                <div>
                  <p className="text-sm font-semibold text-gray-900">
                    {dict.menu?.accountSettings || dict.accountSettings?.title || "Account Settings"}
                  </p>
                  <p className="text-xs text-gray-500">
                    {dict.accountSettings?.desc || "Profile, security & language settings"}
                  </p>
                </div>
              </div>
              <span className="text-xs font-semibold text-gray-700">
                {dict.dashboard?.editProfile || "Manage"}
              </span>
            </Link>

            <Link
              href="/my-account/orders"
              className="group flex items-center justify-between gap-3 rounded-2xl border border-gray-100 bg-white px-4 py-3 hover:bg-gray-50"
            >
              <div className="flex items-center gap-3">
                <span className="h-10 w-10 rounded-2xl bg-emerald-50 text-gray-700 flex items-center justify-center">
                  <FiPackage />
                </span>
                <div>
                  <p className="text-sm font-semibold text-gray-900">
                    {d?.myOrders || "My Orders"}
                  </p>
                  <p className="text-xs text-gray-500">
                    {d?.myOrdersDesc || "Track status & manage cancellations"}
                  </p>
                </div>
              </div>
              <span className="text-xs font-semibold text-gray-700">
                {orderStats.total}
              </span>
            </Link>

            <Link
              href="/my-account/address"
              className="group flex items-center justify-between gap-3 rounded-2xl border border-gray-100 bg-white px-4 py-3 hover:bg-gray-50"
            >
              <div className="flex items-center gap-3">
                <span className="h-10 w-10 rounded-2xl bg-emerald-50 text-gray-700 flex items-center justify-center">
                  <FiMapPin />
                </span>
                <div>
                  <p className="text-sm font-semibold text-gray-900">
                    {d?.savedAddress || "Saved Address"}
                  </p>
                  <p className="text-xs text-gray-500">{d?.savedAddressDesc || "Update delivery details"}</p>
                </div>
              </div>
              <span className="text-xs font-semibold text-gray-500">
                {profileCompletion.address ? (d?.addressSet || "Set") : (d?.addressMissing || "Missing")}
              </span>
            </Link>

            <Link
              href="/my-account/reviews"
              className="group flex items-center justify-between gap-3 rounded-2xl border border-gray-100 bg-white px-4 py-3 hover:bg-gray-50"
            >
              <div className="flex items-center gap-3">
                <span className="h-10 w-10 rounded-2xl bg-emerald-50 text-gray-700 flex items-center justify-center">
                  <FiStar />
                </span>
                <div>
                  <p className="text-sm font-semibold text-gray-900">{d?.reviews || "Reviews"}</p>
                  <p className="text-xs text-gray-500">
                    {d?.reviewsDesc || "Rate products you purchased"}
                  </p>
                </div>
              </div>
              <span className="text-gray-400">
                <FiStar />
              </span>
            </Link>

            <Link
              href="/products"
              className="group flex items-center justify-between gap-3 rounded-2xl border border-gray-200 bg-gray-50/60 px-4 py-3 hover:bg-gray-50"
            >
              <div className="flex items-center gap-3">
                <span className="h-10 w-10 rounded-2xl bg-white text-gray-700 flex items-center justify-center border border-gray-200">
                  <FiShoppingBag />
                </span>
                <div>
                  <p className="text-sm font-semibold text-gray-900">
                    {d?.continueShopping || "Continue Shopping"}
                  </p>
                  <p className="text-xs text-gray-600">
                    {d?.continueShoppingDesc || "Explore new products and deals"}
                  </p>
                </div>
              </div>
              <span className="text-xs font-semibold text-gray-700">
                {d?.shop || "Shop"}
              </span>
            </Link>
          </div>
        </div>
      </div>

      {/* Saved E-Books Section */}
      <div className="rounded-3xl bg-white border border-gray-100 shadow-sm p-6">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5">
            <span className="h-10 w-10 rounded-2xl bg-blue-50 text-[#0d6efd] flex items-center justify-center">
              <FiBookOpen size={18} />
            </span>
            <div>
              <h2 className="text-base font-bold text-gray-900">
                {isBn ? "সংরক্ষিত ই-বুক" : "Saved E-Books"} ({savedEbooks.length})
              </h2>
              <p className="text-xs text-gray-500">
                {isBn
                  ? "আপনার বুকমার্ক করা ফ্রি ই-বুকগুলো এখান থেকে পড়ুন বা ডাউনলোড করুন"
                  : "Read or download your bookmarked free e-books"}
              </p>
            </div>
          </div>
          <Link
            href="/ebooks"
            className="text-xs font-bold text-[#0d6efd] hover:underline"
          >
            {isBn ? "লাইব্রেরি দেখুন →" : "Browse Library →"}
          </Link>
        </div>

        {savedEbooks.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-gray-200 bg-gray-50/70 p-6 text-center text-xs text-gray-500">
            {isBn
              ? "এখনো কোনো ই-বুক সংরক্ষণ করা হয়নি। ফ্রি ই-বুক লাইব্রেরি থেকে পছন্দের বই বুকমার্ক করুন।"
              : "No saved e-books yet. Bookmark any book from the Free E-Book Library."}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {savedEbooks.map((book) => (
              <div
                key={book.workId}
                className="flex items-center gap-3 rounded-2xl border border-gray-100 bg-gray-50/60 p-3 hover:bg-white hover:shadow-sm transition-all"
              >
                <img
                  src={book.coverUrl || "/images/demo/book-placeholder.jpg"}
                  alt={book.title}
                  className="w-12 h-16 rounded-lg object-cover bg-gray-200 shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <Link
                    href={
                      book.workId.startsWith("ws:")
                        ? book.readUrl || `/ebooks/read?title=${encodeURIComponent(book.title)}`
                        : `/ebooks/${encodeURIComponent(book.workId)}`
                    }
                    className="text-xs font-bold text-gray-900 line-clamp-2 hover:text-[#0d6efd]"
                  >
                    {book.title}
                  </Link>
                  <p className="text-[11px] text-gray-500 truncate mt-0.5">
                    {book.authors?.join(", ") || (isBn ? "অজানা লেখক" : "Unknown")}
                  </p>
                  <div className="flex items-center gap-2 mt-2">
                    <Link
                      href={
                        book.workId.startsWith("ws:")
                          ? book.readUrl || `/ebooks/read?title=${encodeURIComponent(book.title)}`
                          : `/ebooks/${encodeURIComponent(book.workId)}`
                      }
                      className="text-[11px] font-bold text-white bg-[#0F2C59] px-2.5 py-1 rounded-lg hover:opacity-95"
                    >
                      {isBn ? "পড়ুন" : "Read"}
                    </Link>
                    <button
                      type="button"
                      onClick={() => setSavedEbooks(removeSavedEbook(book.workId))}
                      className="text-[11px] font-semibold text-rose-600 hover:text-rose-700 inline-flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-rose-50"
                    >
                      <FiTrash2 size={12} />
                      {isBn ? "সরান" : "Remove"}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

