'use client';
import { useAuth } from '../../context/AuthContext';
import React, { useState, useEffect, useCallback } from 'react';
import Image, { StaticImageData } from 'next/image';
import Man_Avatar from '../../../public/images/avatar/man.png';
import { FaRegUser } from 'react-icons/fa6';
import {
  IoCartOutline,
  IoLocationOutline,
  IoLogInOutline,
  IoHeartOutline,
  IoSettingsOutline,
} from 'react-icons/io5';
import { MdOutlineManageAccounts, MdOutlineReviews } from 'react-icons/md';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import { getApiUrl, getApiHeaders, API_CONFIG } from '../../lib/api-config';
import { Drawer } from 'antd';
import { useLanguage } from '@/context/LanguageContext';
import LanguageSwitcher from '../shared/LanguageSwitcher';

interface ProfileDropDownProps {
  onMenuAction?: () => void;
  /** Mobile BottomNav থেকে drawer খোলার জন্য */
  externalOpen?: boolean;
  onExternalClose?: () => void;
  /** Avatar button hide করতে (শুধু drawer দেখাতে চাইলে) */
  hideAvatar?: boolean;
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

const ProfileDropDown: React.FC<ProfileDropDownProps> = ({
  onMenuAction,
  externalOpen,
  onExternalClose,
  hideAvatar = false,
}) => {
  const { userSession, logout } = useAuth();
  const { lang, dict } = useLanguage();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  // Sync with external open state (from BottomNav)
  const isOpen = externalOpen !== undefined ? externalOpen : open;
  const handleClose = () => {
    if (externalOpen !== undefined) {
      onExternalClose?.();
    } else {
      setOpen(false);
    }
  };
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const [avatar, setAvatar] = useState<StaticImageData | string>(Man_Avatar);

  const isAuthenticated = Boolean(userSession?.accessToken);
  const userName = userSession?.user?.name || userSession?.name || (lang === 'bn' ? 'গেস্ট ইউজার' : 'Guest user');
  const userEmail = userSession?.user?.email || userSession?.email;

  const fetchUserProfile = useCallback(async () => {
    if (!userSession?.accessToken) return;
    try {
      const response = await axios.get(getApiUrl('/users/me'), {
        headers: getApiHeaders(userSession?.accessToken),
      });
      const userData = response.data.data || response.data;
      const userPhoto =
        userData.avatar ||
        userData.image ||
        userData.photo ||
        userData.profileImage;
      if (userPhoto) {
        setAvatar(formatAvatarUrl(userPhoto));
      }
    } catch (error) {
      console.error('Error fetching profile in dropdown:', error);
    }
  }, [userSession?.accessToken]);

  useEffect(() => {
    if (isAuthenticated) {
      const sessionPhoto =
        (userSession?.user as any)?.avatar ||
        (userSession?.user as any)?.image ||
        (userSession?.user as any)?.photo ||
        (userSession as any)?.avatar ||
        (userSession as any)?.image;

      if (sessionPhoto) {
        setAvatar(formatAvatarUrl(sessionPhoto));
      }
      fetchUserProfile();
    } else {
      setAvatar(Man_Avatar);
    }
  }, [isAuthenticated, userSession, fetchUserProfile]);

  const navigate = (path: string) => {
    router.push(path);
    setOpen(false);
    onMenuAction?.();
  };

  const handleLogout = () => {
    setOpen(false);
    setLogoutModalOpen(true);
  };

  const handleConfirmLogout = () => {
    logout();
    setLogoutModalOpen(false);
    onMenuAction?.();
  };

  return (
    <>
      <div className="relative">
        {!hideAvatar && (
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="group flex items-center gap-1.5 p-1 transition-all duration-200"
          >
            <div className="relative h-8 w-8 md:h-9 md:w-9 lg:h-10 lg:w-10 rounded-full overflow-hidden shrink-0 bg-gray-100 flex items-center justify-center border border-gray-200">
              <Image
                src={avatar}
                className="rounded-full object-cover w-full h-full"
                alt="User Avatar"
                width={40}
                height={40}
                unoptimized={typeof avatar === 'string'}
                onError={() => setAvatar(Man_Avatar)}
              />
            </div>
          </button>
        )}

        <Drawer
          title={isAuthenticated ? dict.dashboard?.myAccount || 'My Account' : dict.header?.login || 'Login'}
          placement="right"
          onClose={handleClose}
          open={isOpen}
          width={280}
        >
          <div className="flex flex-col gap-2">
            {isAuthenticated ? (
              <>
                {/* User info */}
                <div className="flex items-center gap-3 py-2">
                  <div className="relative h-12 w-12 shrink-0 rounded-full overflow-hidden bg-gray-100 flex items-center justify-center ring-2 ring-gray-100">
                    <Image
                      src={avatar}
                      className="rounded-full object-cover w-full h-full"
                      alt="User Avatar"
                      width={48}
                      height={48}
                      unoptimized={typeof avatar === 'string'}
                      onError={() => setAvatar(Man_Avatar)}
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[14px] font-semibold text-gray-900 truncate leading-tight">
                      {userName}
                    </p>
                    {userEmail && (
                      <p className="text-[12px] text-gray-400 truncate leading-tight mt-0.5">
                        {userEmail}
                      </p>
                    )}
                  </div>
                </div>

                <div className="my-2 h-px bg-gray-100" />

                {[
                  {
                    icon: <MdOutlineManageAccounts size={18} />,
                    label: dict.menu?.dashboard || dict.profile?.manageAccount || 'Dashboard',
                    path: '/my-account/dashboard',
                  },
                  {
                    icon: <IoSettingsOutline size={18} />,
                    label: dict.menu?.accountSettings || dict.accountSettings?.title || 'Account Settings',
                    path: '/my-account/settings',
                  },
                  {
                    icon: <IoCartOutline size={18} />,
                    label: dict.menu?.myOrders || dict.profile?.myOrders || 'My Orders',
                    path: '/my-account/orders',
                  },
                  {
                    icon: <IoLocationOutline size={18} />,
                    label: dict.menu?.savedAddress || dict.profile?.address || 'Address',
                    path: '/my-account/address',
                  },
                  {
                    icon: <MdOutlineReviews size={18} />,
                    label: dict.menu?.reviews || 'Reviews',
                    path: '/my-account/reviews',
                  },
                  {
                    icon: <IoHeartOutline size={18} />,
                    label: dict.profile?.wishlist || 'Wishlist',
                    path: '/my-account/wishlist',
                    badge: 'Soon',
                  },
                ].map(item => (
                  <button
                    key={item.path}
                    type="button"
                    onClick={() => navigate(item.path)}
                    className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-[14px] font-medium text-gray-700 hover:bg-gray-50 transition-colors"
                  >
                    <span className="flex w-[20px] items-center justify-center text-gray-400">
                      {item.icon}
                    </span>
                    <span className="flex-1 text-left">{item.label}</span>
                    {'badge' in item && item.badge && (
                      <span className="text-[9px] font-bold bg-amber-100 text-amber-700 border border-amber-200 px-1.5 py-0.5 rounded-full leading-tight tracking-wide">
                        {item.badge}
                      </span>
                    )}
                  </button>
                ))}

                <div className="my-2 h-px bg-gray-100" />

                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-[14px] font-medium text-red-500 hover:bg-red-50 hover:text-red-600 transition-colors group"
                >
                  <span className="flex w-[20px] items-center justify-center text-red-400 group-hover:text-red-500">
                    <IoLogInOutline size={18} />
                  </span>
                  {dict.profile?.logout || 'Log out'}
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => navigate('/login')}
                  className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-[14px] font-medium text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  <span className="flex w-[20px] items-center justify-center text-gray-400">
                    <IoLogInOutline size={18} />
                  </span>
                  {dict.header?.login || 'Login'}
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/register')}
                  className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-[14px] font-medium text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  <span className="flex w-[20px] items-center justify-center text-gray-400">
                    <FaRegUser size={16} />
                  </span>
                  {dict.header?.register || 'Register'}
                </button>
              </>
            )}
            <div className="my-2 h-px bg-gray-100" />
            <div className="px-3 pb-2 flex items-center justify-between">
              <span className="text-[14px] font-medium text-gray-700">
                {dict.header?.language || 'Language'}
              </span>
              <LanguageSwitcher textColor="text-gray-900" />
            </div>
          </div>
        </Drawer>
      </div>

      {/* Logout Modal */}
      {logoutModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm mx-4 p-6">
            <h3 className="text-[15px] font-semibold text-gray-900 mb-2 mt-10">
              {dict.header?.logoutTitle || 'Log Out'}
            </h3>
            <p className="text-[13px] text-gray-500 mb-6">
              {dict.header?.logoutConfirm || 'Are you sure you want to log out of your account?'}
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setLogoutModalOpen(false)}
                className="rounded-lg border border-gray-200 px-4 py-2 text-[13px] font-medium text-gray-600 hover:border-gray-300 hover:text-gray-800 transition-colors"
              >
                {dict.header?.cancel || 'Cancel'}
              </button>
              <button
                type="button"
                onClick={handleConfirmLogout}
                className="rounded-lg bg-red-500 px-4 py-2 text-[13px] font-medium text-white hover:bg-red-600 transition-colors"
              >
                {dict.header?.confirmLogout || 'Yes, Log Out'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default ProfileDropDown;

