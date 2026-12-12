'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';
import Image, { StaticImageData } from 'next/image';
import Man_Avatar from '../../../public/images/avatar/man.png';
import { FaRegUser } from 'react-icons/fa6';
import {
  IoBookmarkOutline,
  IoLocationOutline,
  IoLogInOutline,
  IoHeartOutline,
} from 'react-icons/io5';
import { MdOutlineFeed, MdOutlineLocationOn, MdOutlineReviews, MdLogout } from 'react-icons/md';
import { RiHome5Line } from 'react-icons/ri';
import { useRouter, usePathname } from 'next/navigation';
import axios from 'axios';
import { getApiUrl, getApiHeaders, API_CONFIG } from '@/lib/api-config';
import { Drawer, Button, Modal } from 'antd';
import { useLanguage } from '@/context/LanguageContext';
import { cn } from '@/utils/cn';

interface AccountDrawerProps {
  open: boolean;
  onClose: () => void;
}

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

const AccountDrawer: React.FC<AccountDrawerProps> = ({ open, onClose }) => {
  const { userSession, logout } = useAuth();
  const { lang, dict } = useLanguage();
  const router = useRouter();
  const pathname = usePathname();
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const [avatar, setAvatar] = useState<StaticImageData | string>(Man_Avatar);

  const isAuthenticated = Boolean(userSession?.accessToken);
  const userName =
    userSession?.user?.name ||
    userSession?.name ||
    (lang === 'bn' ? 'গেস্ট ইউজার' : 'Guest user');
  const userEmail = userSession?.user?.email || userSession?.email;

  const m = dict.menu;
  const mt = dict.mobileTabs;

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
      console.error('Error fetching profile in AccountDrawer:', error);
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
    onClose();
  };

  const handleLogoutClick = () => {
    onClose();
    setLogoutModalOpen(true);
  };

  const handleConfirmLogout = () => {
    logout();
    setLogoutModalOpen(false);
    router.push('/');
  };

  const menuItems = [
    {
      id: 1,
      name: m?.dashboard || 'Dashboard',
      icon: <RiHome5Line size={20} />,
      link: '/my-account/dashboard',
      badge: null as string | null,
    },
    {
      id: 2,
      name: m?.myOrders || 'My Orders',
      icon: <MdOutlineFeed size={20} />,
      link: '/my-account/orders',
      badge: null as string | null,
    },
    {
      id: 3,
      name: m?.savedAddress || 'Saved Address',
      icon: <MdOutlineLocationOn size={20} />,
      link: '/my-account/address',
      badge: null as string | null,
    },
    {
      id: 4,
      name: m?.reviews || 'Reviews',
      icon: <MdOutlineReviews size={20} />,
      link: '/my-account/reviews',
      badge: null as string | null,
    },
    {
      id: 4.5,
      name: lang === 'bn' ? 'সংরক্ষিত ই-বুক' : 'Saved E-Books',
      icon: <IoBookmarkOutline size={20} />,
      link: '/my-account/saved-ebooks',
      badge: null as string | null,
    },
    {
      id: 5,
      name: m?.wishlist || dict.profile?.wishlist || 'Wishlist',
      icon: <IoHeartOutline size={20} />,
      link: '/my-account/wishlist',
      badge: 'Soon' as string | null,
    },
  ];

  return (
    <>
      <Drawer
        title={
          isAuthenticated
            ? dict.dashboard?.myAccount || 'My Account'
            : dict.header?.login || 'Login'
        }
        placement="right"
        onClose={onClose}
        open={open}
        width={300}
      >
        <div className="flex flex-col gap-2">
          {isAuthenticated ? (
            <>
              {/* User profile banner */}
              <div className="flex items-center gap-3 py-2 px-1 bg-gray-50 rounded-xl p-3 border border-gray-100 mb-1">
                <div className="relative h-12 w-12 shrink-0 rounded-full overflow-hidden bg-white flex items-center justify-center border border-gray-200 shadow-sm">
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
                <div className="min-w-0 flex-1">
                  <p className="text-[15px] font-bold text-gray-900 truncate leading-tight">
                    {userName}
                  </p>
                  {userEmail && (
                    <p className="text-[12px] text-gray-500 truncate leading-tight mt-0.5">
                      {userEmail}
                    </p>
                  )}
                </div>
              </div>

              <div className="my-1 h-px bg-gray-100" />

              {/* Menu items */}
              <div className="flex flex-col gap-1.5">
                {menuItems.map((item) => {
                  const isActive = pathname === item.link;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => navigate(item.link)}
                      className={cn(
                        'flex w-full items-center gap-3.5 rounded-xl px-3.5 py-3 text-sm font-semibold transition-all duration-200 cursor-pointer',
                        isActive
                          ? 'bg-black text-white shadow-md'
                          : 'bg-gray-50/80 text-gray-700 hover:bg-gray-100 hover:text-black border border-gray-100/80'
                      )}
                    >
                      <span className="flex w-[22px] items-center justify-center shrink-0">
                        {item.icon}
                      </span>
                      <span className="flex-1 text-left truncate">{item.name}</span>
                      {item.badge && (
                        <span
                          className={cn(
                            'text-[10px] font-bold px-2 py-0.5 rounded-full leading-tight tracking-wide shrink-0',
                            isActive
                              ? 'bg-amber-400 text-amber-950'
                              : 'bg-amber-100 text-amber-800 border border-amber-200'
                          )}
                        >
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="my-2 h-px bg-gray-100" />

              {/* Logout button */}
              <button
                type="button"
                onClick={handleLogoutClick}
                className="flex w-full items-center gap-3.5 rounded-xl px-3.5 py-3 text-sm font-semibold bg-red-50 text-red-600 hover:bg-red-100 transition-all border border-red-100 cursor-pointer"
              >
                <span className="flex w-[22px] items-center justify-center shrink-0">
                  <MdLogout size={20} />
                </span>
                <span className="flex-1 text-left">{mt?.logout || 'Logout'}</span>
              </button>
            </>
          ) : (
            <div className="flex flex-col gap-3 py-4">
              <button
                type="button"
                onClick={() => navigate('/login')}
                className="flex w-full items-center justify-center gap-2.5 rounded-xl px-4 py-3 text-sm font-semibold bg-primary text-white hover:bg-primaryDark transition-all shadow-md cursor-pointer"
              >
                <IoLogInOutline size={20} />
                {dict.header?.login || 'Login'}
              </button>
              <button
                type="button"
                onClick={() => navigate('/register')}
                className="flex w-full items-center justify-center gap-2.5 rounded-xl px-4 py-3 text-sm font-semibold border border-gray-300 bg-white text-gray-800 hover:bg-gray-50 transition-all cursor-pointer"
              >
                <FaRegUser size={16} />
                {dict.header?.register || 'Register'}
              </button>
            </div>
          )}
        </div>
      </Drawer>

      {/* Logout Confirmation Modal */}
      <Modal
        title={mt?.confirmLogoutTitle || dict.header?.logoutTitle || 'Logout Confirmation'}
        open={logoutModalOpen}
        onCancel={() => setLogoutModalOpen(false)}
        centered
        footer={
          <div className="flex justify-end gap-2">
            <Button onClick={() => setLogoutModalOpen(false)} className="rounded-full">
              {mt?.cancel || dict.header?.cancel || 'Cancel'}
            </Button>
            <Button
              type="primary"
              danger
              onClick={handleConfirmLogout}
              className="rounded-full bg-red-600"
            >
              {mt?.logout || dict.header?.confirmLogout || 'Yes, Logout'}
            </Button>
          </div>
        }
      >
        <p className="py-4 text-gray-600">
          {mt?.confirmLogoutMsg || dict.header?.logoutConfirm || 'Are you sure you want to logout from your account?'}
        </p>
      </Modal>
    </>
  );
};

export default AccountDrawer;
