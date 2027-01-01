"use client";

import { FaEdit } from "react-icons/fa";
import {
  FiMail,
  FiUser,
  FiPhone,
  FiMapPin,
  FiMap,
  FiLock,
  FiCheckCircle,
  FiGlobe,
  FiSettings,
} from "react-icons/fi";
import { RiLoader4Line } from "react-icons/ri";
import { useAuth } from "../../../context/AuthContext";
import { useEffect, useState, useCallback, useRef } from "react";
import { useSession } from "next-auth/react";
import axios from "axios";
import { getApiUrl, getApiHeaders, API_CONFIG } from "../../../lib/api-config";
import Link from "next/link";
import { useLanguage } from "@/context/LanguageContext";
import LanguageSwitcher from "../../../components/shared/LanguageSwitcher";
import Image from "next/image";
import BdLocationSelector from "@/components/BdLocationSelector";
import { formatBdLocationSummary } from "@/lib/bd-locations";

interface UserProfile {
  id: number;
  name: string;
  email: string;
  phone?: string;
  division?: string;
  district?: string;
  upazila?: string;
  thana?: string;
  postcode?: string;
  dhakaArea?: string;
  address?: string;
  avatar?: string;
  image?: string;
  photo?: string;
  profileImage?: string;
}

export default function AccountSettingsPage() {
  const { userSession, logout } = useAuth();
  const { data: nextAuthSession } = useSession();
  const { dict, lang } = useLanguage();
  const d = dict.dashboard;
  const s = dict.accountSettings;

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const lastAutoSummaryRef = useRef<string>("");
  const [editData, setEditData] = useState({
    name: "",
    phone: "",
    division: "",
    district: "",
    upazila: "",
    thana: "",
    postcode: "",
    dhakaArea: "",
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
        division: userData.division || "",
        district: userData.district || "",
        upazila: userData.upazila || "",
        thana: userData.thana || "",
        postcode: userData.postcode || "",
        dhakaArea: userData.dhakaArea || "",
        address: userData.address || "",
      });
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        logout();
        window.location.href = "/login?callbackUrl=/my-account/settings";
        return;
      }
      console.error("Error fetching profile:", error);
    } finally {
      setLoading(false);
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
        division: u.division,
        district: u.district,
        upazila: u.upazila,
        thana: u.thana,
        postcode: u.postcode,
        dhakaArea: u.dhakaArea,
        address: u.address,
        avatar: u.avatar,
      });
      setEditData({
        name: u.name || userSession.name || "",
        phone: u.phone || "",
        division: u.division || "",
        district: u.district || "",
        upazila: u.upazila || "",
        thana: u.thana || "",
        postcode: u.postcode || "",
        dhakaArea: u.dhakaArea || "",
        address: u.address || "",
      });
      setLoading(false);
    }
    if (userSession?.accessToken) {
      fetchProfile();
    }
  }, [userSession, fetchProfile]);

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

  const formatAvatarUrl = (url: any): string | null => {
    if (!url || typeof url !== "string" || url.trim() === "") return null;
    if (
      url.startsWith("http://") ||
      url.startsWith("https://") ||
      url.startsWith("blob:") ||
      url.startsWith("data:")
    ) {
      return url;
    }
    const base = API_CONFIG.baseURL ? API_CONFIG.baseURL.replace(/\/$/, "") : "";
    const path = url.startsWith("/") ? url : `/${url}`;
    return `${base}${path}`;
  };

  const handleImageChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const previewUrl = URL.createObjectURL(file);
    setProfile((prev) => (prev ? { ...prev, avatar: previewUrl } : null));

    if (!userSession?.accessToken) return;

    try {
      setIsUploadingAvatar(true);
      const uploadFormData = new FormData();
      uploadFormData.append("file", file);

      const uploadRes = await axios.post("/api/upload", uploadFormData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      const cloudinaryUrl = uploadRes.data?.url;

      if (cloudinaryUrl) {
        setAvatarFailed(false);
        setProfile((prev) => (prev ? { ...prev, avatar: cloudinaryUrl } : null));

        const response = await axios.patch(
          getApiUrl("/users/me"),
          { avatar: cloudinaryUrl, image: cloudinaryUrl, photo: cloudinaryUrl },
          { headers: getApiHeaders(userSession.accessToken) }
        );
        const updatedUser = response.data?.data || response.data;
        const savedUrl =
          updatedUser?.avatar ||
          updatedUser?.image ||
          updatedUser?.photo ||
          updatedUser?.profileImage;

        if (savedUrl) {
          setProfile((prev) => (prev ? { ...prev, avatar: savedUrl } : null));
        }
      }
    } catch (error) {
      console.error("Image upload failed:", error);
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  if (loading) {
    return (
      <section className="w-full flex justify-center items-center min-h-[320px]">
        <div className="max-w-md w-full text-center space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full bg-gray-100 px-4 py-1 border border-gray-200">
            <span className="h-2 w-2 rounded-full bg-black animate-pulse" />
            <span className="text-[11px] font-medium text-gray-700">
              {d?.loadingTitle || "Loading settings..."}
            </span>
          </div>
        </div>
      </section>
    );
  }

  if (!profile) {
    return (
      <section className="w-full flex justify-center items-center min-h-[320px]">
        <div className="max-w-md w-full text-center space-y-3 rounded-2xl border border-gray-200 bg-gray-50 px-6 py-6">
          <p className="text-sm font-semibold text-gray-800">
            {d?.profileLoadError || "Failed to load settings"}
          </p>
          <p className="text-xs md:text-sm text-gray-700">
            {d?.profileLoadErrorDesc || "Please refresh the page or try again later."}
          </p>
        </div>
      </section>
    );
  }

  const avatarUrl = formatAvatarUrl(
    profile.avatar ||
      profile.image ||
      profile.photo ||
      profile.profileImage ||
      (userSession?.user?.avatar as string | undefined) ||
      (userSession?.user?.image as string | undefined) ||
      nextAuthSession?.user?.image
  );

  return (
    <div className="w-full flex flex-col gap-6">
      {/* Header Banner */}
      <div className="rounded-2xl bg-black text-white shadow-md px-4 py-4 sm:px-5 sm:py-5 md:px-6 md:py-6">
        <div className="flex items-center gap-3">
          <span className="h-10 w-10 rounded-2xl bg-white/10 text-white flex items-center justify-center border border-white/20 shrink-0">
            <FiSettings size={22} />
          </span>
          <div>
            <h1 className="text-xl md:text-2xl font-bold">
              {s?.title || "Account Settings"}
            </h1>
            <p className="text-xs sm:text-sm text-white/90">
              {s?.desc || "Manage your profile, login security, and language preferences."}
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-6">


        {/* Account Information Card */}
        <div className="rounded-2xl border border-gray-100 bg-white/90 shadow-sm px-4 py-4 sm:px-5 sm:py-5 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <label
                className={`relative shrink-0 flex items-center justify-center h-10 w-10 rounded-full bg-gray-100 text-gray-700 cursor-pointer overflow-hidden border border-gray-200 group ${
                  isUploadingAvatar ? "pointer-events-none opacity-80" : ""
                }`}
                title="Change profile picture"
              >
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleImageChange}
                  disabled={isUploadingAvatar}
                />
                {avatarUrl && !avatarFailed ? (
                  <Image
                    src={avatarUrl}
                    alt="User profile"
                    className="h-full w-full object-cover transition-opacity duration-300 group-hover:opacity-75"
                    width={40}
                    height={40}
                    unoptimized
                    onError={() => setAvatarFailed(true)}
                  />
                ) : (
                  <FiUser size={20} className="transition-opacity duration-300 group-hover:opacity-75" />
                )}
                {isUploadingAvatar && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/40">
                    <RiLoader4Line className="animate-spin text-white" size={16} />
                  </div>
                )}
              </label>
              <div>
                <h2 className="text-base md:text-lg font-semibold text-gray-900">
                  {d?.accountInfo || "Account Information"}
                </h2>
                <p className="text-xs text-gray-500">
                  {d?.accountInfoDesc || "Update your profile for faster checkout."}
                </p>
              </div>
            </div>
            {!isEditing && (
              <button
                onClick={() => {
                  setSaveError(null);
                  setIsEditing(true);
                }}
                className="inline-flex items-center gap-1 rounded-full border border-gray-300 bg-gray-100 px-3.5 py-1.5 text-xs md:text-sm font-medium text-gray-700 hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-gray-300 transition-colors cursor-pointer"
              >
                <FaEdit className="text-[11px]" />
                {d?.editProfile || "Edit Profile"}
              </button>
            )}
          </div>

          {isEditing ? (
            <form
              className="flex flex-col gap-4"
              onSubmit={(e) => {
                e.preventDefault();
                handleUpdateProfile();
              }}
            >
              {saveError && (
                <div className="rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-700">
                  {saveError}
                </div>
              )}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-gray-600">
                    {d?.fullName || "Full Name"}
                  </label>
                  <div className="flex items-center gap-2 rounded-lg border border-gray-200 bg-gray-50/60 px-3 py-2 focus-within:ring-2 focus-within:ring-gray-300">
                    <FiUser className="text-gray-400" size={16} />
                    <input
                      type="text"
                      value={editData.name}
                      onChange={(e) =>
                        setEditData({ ...editData, name: e.target.value })
                      }
                      placeholder={d?.fullNamePlaceholder || "Your full name"}
                      className="w-full bg-transparent text-sm outline-none"
                      autoComplete="name"
                      disabled={saving}
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-gray-600">
                    {d?.phone || "Phone Number"}
                  </label>
                  <div className="flex items-center gap-2 rounded-lg border border-gray-200 bg-gray-50/60 px-3 py-2 focus-within:ring-2 focus-within:ring-gray-300">
                    <FiPhone className="text-gray-400" size={16} />
                    <input
                      type="tel"
                      value={editData.phone}
                      onChange={(e) =>
                        setEditData({ ...editData, phone: e.target.value })
                      }
                      placeholder="01XXXXXXXXX"
                      className="w-full bg-transparent text-sm outline-none"
                      autoComplete="tel"
                      disabled={saving}
                    />
                  </div>
                </div>
              </div>
              <BdLocationSelector
                divisionValue={editData.division}
                districtValue={editData.district}
                upazilaValue={editData.upazila}
                thanaValue={editData.thana}
                postcodeValue={editData.postcode}
                dhakaAreaValue={editData.dhakaArea}
                onDistrictChange={(districtName) =>
                  setEditData((prev) => ({ ...prev, district: districtName }))
                }
                onLocationChange={(loc) => {
                  const summary = formatBdLocationSummary(
                    loc,
                    lang === "en" ? "en" : "bn",
                  );
                  setEditData((prev) => {
                    const current = prev.address.trim();
                    const nextAddress =
                      summary &&
                      (!current || current === lastAutoSummaryRef.current)
                        ? summary
                        : prev.address;
                    if (summary && nextAddress === summary) {
                      lastAutoSummaryRef.current = summary;
                    }
                    return {
                      ...prev,
                      division: loc.divisionName || "",
                      district: loc.districtName || "",
                      upazila: loc.upazilaName || "",
                      thana: loc.thanaName || "",
                      postcode: loc.postcode || "",
                      dhakaArea: loc.dhakaArea || "",
                      address: nextAddress,
                    };
                  });
                }}
                lang={lang === "en" ? "en" : "bn"}
              />
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-gray-600">
                  {d?.fullAddress || "Full Address"}
                </label>
                <div className="flex items-start gap-2 rounded-lg border border-gray-200 bg-gray-50/60 px-3 py-2 focus-within:ring-2 focus-within:ring-gray-300">
                  <FiMapPin className="mt-0.5 text-gray-400" size={16} />
                  <textarea
                    rows={3}
                    value={editData.address}
                    onChange={(e) =>
                      setEditData({ ...editData, address: e.target.value })
                    }
                    placeholder={d?.addressPlaceholder || "House / Road / Area"}
                    className="w-full bg-transparent text-sm outline-none resize-none"
                    autoComplete="street-address"
                    disabled={saving}
                  />
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex flex-1 sm:flex-none items-center justify-center gap-2 rounded-full bg-primary px-5 py-2 text-sm font-semibold text-white hover:bg-primary/90 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
                >
                  {saving ? (d?.saving || "Saving...") : (d?.saveChanges || "Save Changes")}
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => {
                    setIsEditing(false);
                    setSaveError(null);
                    setEditData({
                      name: profile.name || "",
                      phone: profile.phone || "",
                      division: profile.division || "",
                      district: profile.district || "",
                      upazila: profile.upazila || "",
                      thana: profile.thana || "",
                      postcode: profile.postcode || "",
                      dhakaArea: profile.dhakaArea || "",
                      address: profile.address || "",
                    });
                  }}
                  className="inline-flex flex-1 sm:flex-none items-center justify-center gap-2 rounded-full bg-gray-100 px-5 py-2 text-sm font-medium text-gray-700 hover:bg-gray-200 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
                >
                  {d?.cancel || "Cancel"}
                </button>
              </div>
            </form>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex items-start gap-3">
                <span className="mt-1 h-8 w-8 rounded-full bg-gray-100 text-gray-700 flex items-center justify-center shrink-0">
                  <FiUser size={16} />
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-xs uppercase tracking-wide text-gray-500">
                    {d?.fullName || "Full Name"}
                  </p>
                  <p className="text-sm font-medium text-gray-900 truncate">
                    {profile.name || (d?.notProvided || "Not provided")}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <span className="mt-1 h-8 w-8 rounded-full bg-gray-100 text-gray-700 flex items-center justify-center shrink-0">
                  <FiPhone size={16} />
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-xs uppercase tracking-wide text-gray-500">
                    {d?.phone || "Phone Number"}
                  </p>
                  <p className="text-sm font-medium text-gray-900 truncate">
                    {profile.phone || (d?.notProvided || "Not provided")}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3 sm:col-span-2">
                <span className="mt-1 h-8 w-8 rounded-full bg-gray-100 text-gray-700 flex items-center justify-center shrink-0">
                  <FiMapPin size={16} />
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-xs uppercase tracking-wide text-gray-500">
                    {d?.fullAddress || "Full Address"}
                  </p>
                  <p className="text-sm font-medium text-gray-900 break-words">
                    {profile.address || (d?.notProvided || "Not provided")}
                  </p>
                </div>
              </div>
              {(profile.district || profile.upazila || profile.thana || profile.postcode || profile.division) && (
                <div className="flex items-start gap-3 sm:col-span-2">
                  <span className="mt-1 h-8 w-8 rounded-full bg-gray-100 text-gray-700 flex items-center justify-center shrink-0">
                    <FiMap size={16} />
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs uppercase tracking-wide text-gray-500">
                      {d?.district || "District"}
                    </p>
                    <p className="text-sm font-medium text-gray-900">
                      {[
                        profile.dhakaArea,
                        profile.thana,
                        profile.upazila,
                        profile.district,
                        profile.division,
                        profile.postcode,
                      ]
                        .filter(Boolean)
                        .join(", ")}
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Login & Security Card */}
        <div className="rounded-2xl border border-gray-100 bg-white/90 shadow-sm px-4 py-4 sm:px-5 sm:py-5 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="h-9 w-9 rounded-full bg-gray-100 text-gray-700 flex items-center justify-center">
                <FiLock size={18} />
              </span>
              <div>
                <h2 className="text-base md:text-lg font-semibold text-gray-900">
                  {d?.loginSecurity || "Login & Security"}
                </h2>
                <p className="text-xs text-gray-500">
                  {d?.loginSecurityDesc || "Email and password related information"}
                </p>
              </div>
            </div>
            <Link
              href="/forgot-password"
              className="inline-flex items-center justify-center gap-1 rounded-full border border-gray-300 bg-gray-100 px-3.5 py-1.5 text-xs md:text-sm font-medium text-gray-700 hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-gray-300 transition-colors"
            >
              <FaEdit className="text-[11px]" />
              {d?.resetPassword || "Reset Password"}
            </Link>
          </div>

          <div className="space-y-4">
            <div className="space-y-1">
              <p className="text-xs uppercase tracking-wide text-gray-500">
                {d?.email || "Email"}
              </p>
              <div className="flex items-center gap-2 rounded-lg border border-gray-100 bg-gray-50/70 px-3 py-2">
                <FiMail className="text-gray-400" size={16} />
                <p className="text-sm font-medium text-gray-900 break-all">
                  {profile.email}
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="space-y-1">
                <p className="text-xs uppercase tracking-wide text-gray-500">
                  {d?.password || "Password"}
                </p>
                <div className="flex items-center gap-1">
                  {Array(6)
                    .fill(0)
                    .map((_, i) => (
                      <span
                        key={i}
                        className="h-2 w-2 bg-gray-500 rounded-full inline-block"
                      />
                    ))}
                </div>
              </div>
              <div className="inline-flex items-center gap-2 rounded-full bg-gray-100 px-4 py-2 text-xs font-medium text-gray-700">
                <FiCheckCircle />
                {d?.signedIn || "Signed in"}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
