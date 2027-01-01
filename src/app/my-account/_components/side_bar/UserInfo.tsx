'use client';
import Man_Avatar from '../../../../../public/images/avatar/man.png';
import Image, { StaticImageData } from 'next/image';
import { useState, useEffect, useCallback } from 'react';
import { RiImageEditLine, RiLoader4Line } from 'react-icons/ri';
import { useAuth } from '../../../../context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import axios from 'axios';
import { getApiUrl, getApiHeaders, API_CONFIG } from '../../../../lib/api-config';

// Helper to format avatar URL (handles relative backend paths & fallbacks)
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

const UserInfo = () => {
  const { userSession, logout } = useAuth();
  const { dict } = useLanguage();
  const ui = dict?.userInfo;
  const [avatar, setAvatar] = useState<StaticImageData | string>(Man_Avatar);
  const [userName, setUserName] = useState<string>('');
  const [userEmail, setUserEmail] = useState<string>('');
  const [isUploading, setIsUploading] = useState<boolean>(false);

  const fetchUserProfile = useCallback(async () => {
    try {
      const response = await axios.get(getApiUrl('/users/me'), {
        headers: getApiHeaders(userSession?.accessToken),
      });
      const userData = response.data.data || response.data;
      setUserName(userData.name || '');
      setUserEmail(userData.email || '');
      const userPhoto =
        userData.avatar ||
        userData.image ||
        userData.photo ||
        userData.profileImage;
      if (userPhoto) {
        setAvatar(formatAvatarUrl(userPhoto));
      }
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        logout();
        return;
      }
      console.error('Error fetching user profile:', error);
      if (userSession?.name) setUserName(userSession.name);
      if (userSession?.email) setUserEmail(userSession.email);
    }
  }, [userSession?.accessToken, userSession?.name, userSession?.email, logout]);

  useEffect(() => {
    // Hydrate immediately from cached userSession so sidebar never flashes "লোড হচ্ছে..."
    if (userSession) {
      const cachedUser = userSession.user as Record<string, any> | undefined;
      if (cachedUser?.name || userSession.name) {
        setUserName(String(cachedUser?.name || userSession.name));
      }
      if (cachedUser?.email || userSession.email) {
        setUserEmail(String(cachedUser?.email || userSession.email));
      }
      const cachedPhoto =
        cachedUser?.avatar ||
        cachedUser?.image ||
        cachedUser?.photo ||
        cachedUser?.profileImage;
      if (cachedPhoto) {
        setAvatar(formatAvatarUrl(cachedPhoto));
      }
    }
    if (userSession?.accessToken) {
      fetchUserProfile();
    }
  }, [userSession, fetchUserProfile]);

// Helper to convert file to base64
const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = (error) => reject(error);
  });
};

  const handleImageChange = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // 1. Instant local preview (আপলোড করার সাথে সাথেই ইউজার প্রিভিউ দেখতে পাবে)
    const previewUrl = URL.createObjectURL(file);
    setAvatar(previewUrl);

    if (!userSession?.accessToken) {
      console.error('User not authenticated');
      return;
    }

    try {
      setIsUploading(true);

      // Step 1: Upload to Cloudinary via Next.js API route (/api/upload)
      const uploadFormData = new FormData();
      uploadFormData.append('file', file);

      const uploadRes = await axios.post('/api/upload', uploadFormData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      const cloudinaryUrl = uploadRes.data?.url;

      if (cloudinaryUrl) {
        // Update avatar state to Cloudinary URL
        setAvatar(cloudinaryUrl);

        // Step 2: Save Cloudinary URL to Backend User Profile (/users/me)
        try {
          const response = await axios.patch(
            getApiUrl('/users/me'),
            { avatar: cloudinaryUrl, image: cloudinaryUrl, photo: cloudinaryUrl },
            { headers: getApiHeaders(userSession.accessToken) }
          );

          const updatedUser = response.data?.data || response.data;
          const savedUrl =
            updatedUser?.avatar ||
            updatedUser?.image ||
            updatedUser?.photo ||
            updatedUser?.profileImage;

          if (savedUrl && typeof savedUrl === 'string') {
            setAvatar(formatAvatarUrl(savedUrl));
          }
        } catch (dbErr) {
          console.warn('Saved to Cloudinary, but database sync returned warning:', dbErr);
        }
      }
    } catch (error) {
      console.error('Cloudinary image upload failed:', error);
      // Fallback: Keep local previewUrl in state so user interface displays uploaded image
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="flex gap-2 items-center">
      <div className="relative w-12 h-12">
        <label
          className={`cursor-pointer ${
            isUploading ? 'pointer-events-none opacity-80' : ''
          }`}
        >
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleImageChange}
            disabled={isUploading}
          />
          <div className="relative w-12 h-12 rounded-full overflow-hidden bg-gray-100 flex items-center justify-center">
            <Image
              src={avatar}
              className="rounded-full object-cover w-full h-full"
              alt="User Avatar"
              width={48}
              height={48}
              unoptimized={typeof avatar === 'string'}
              onError={() => {
                // Image broken/404 হলে ডিফল্ট আভাটার দেখাবে
                setAvatar(Man_Avatar);
              }}
            />
            <div className="absolute inset-0 bg-black bg-opacity-40 rounded-full flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity">
              {isUploading ? (
                <RiLoader4Line className="w-5 h-5 text-white animate-spin" />
              ) : (
                <RiImageEditLine className="w-5 h-5 text-white" />
              )}
            </div>
            {isUploading && (
              <div className="absolute inset-0 bg-black bg-opacity-50 rounded-full flex items-center justify-center">
                <RiLoader4Line className="w-5 h-5 text-white animate-spin" />
              </div>
            )}
          </div>
        </label>
      </div>
      <div>
        <h3 className="font-medium">{userName || ui?.defaultName || 'User'}</h3>
        <p className="text-sm line-clamp-1 text-gray-700">
          {userEmail || ui?.loadingEmail || 'Loading...'}
        </p>
      </div>
    </div>
  );
};

export default UserInfo;


