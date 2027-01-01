'use client';

import axios from 'axios';
import {
  createContext,
  ReactNode,
  useContext,
  useEffect,
  useState,
} from 'react';
import { SessionProvider, signOut, useSession } from 'next-auth/react';
import { getApiUrl, API_CONFIG } from '../lib/api-config';

// Define user session type
export interface UserSession {
  accessToken: string;
  userId: number;
  email: string;
  name?: string;
  companyId: string;
  permissions?: string[];
  user?: {
    id: number;
    email: string;
    name?: string;
    companyId: string;
    companyName?: string;
    [key: string]: unknown;
  };
}

// Define the AuthContext type
interface AuthContextType {
  userSession: UserSession | null;
  loading: boolean;
  login: (
    email: string,
    password: string,
  ) => Promise<{ success: boolean; error?: string }>;
  register: (payload: {
    name: string;
    email: string;
    password: string;
    phone?: string;
  }) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
}

// Create context
const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Storage keys
const TOKEN_KEY = 'auth_token';
const USER_KEY = 'auth_user';

// Helper functions for localStorage
const getStoredToken = (): string | null => {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(TOKEN_KEY);
};

const getStoredUser = (): UserSession | null => {
  if (typeof window === 'undefined') return null;
  const userStr = localStorage.getItem(USER_KEY);
  return userStr ? JSON.parse(userStr) : null;
};

const setStoredAuth = (token: string, user: UserSession) => {
  if (typeof window === 'undefined') return;
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
  // also set cookie for middleware protection
  document.cookie = `auth_token=${token}; path=/; max-age=${60 * 60 * 24 * 7}`;
};

const isJwtExpired = (token: string): boolean => {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return true;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const payload = JSON.parse(atob(base64));
    if (typeof payload?.exp === 'number') {
      return payload.exp * 1000 <= Date.now();
    }
    return false;
  } catch {
    return true;
  }
};

const clearStoredAuth = () => {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  document.cookie = 'auth_token=; path=/; max-age=0';
};

// Provider inner component synced with both localStorage JWT and NextAuth Google session
const AuthProviderInner = ({ children }: { children: ReactNode }) => {
  const { data: nextAuthSession, status: nextAuthStatus } = useSession();
  const [userSession, setUserSession] = useState<UserSession | null>(null);
  const [storageChecked, setStorageChecked] = useState(false);

  // Load session from storage on mount
  useEffect(() => {
    const token = getStoredToken();
    const user = getStoredUser();

    if (token && user && !isJwtExpired(token)) {
      setUserSession(user);
      // refresh auth cookie if missing
      document.cookie = `auth_token=${token}; path=/; max-age=${60 * 60 * 24 * 7}`;
    } else if (token || user) {
      // Clear expired or malformed stored session so protected API calls don't fail with 401
      clearStoredAuth();
    }
    setStorageChecked(true);
  }, []);

  // Sync NextAuth Google session into AuthContext + localStorage + auth_token cookie
  useEffect(() => {
    if (nextAuthStatus !== 'authenticated') return;
    const accessToken = (nextAuthSession as any)?.accessToken as string | undefined;
    const backendUser = (nextAuthSession as any)?.backendUser as UserSession['user'] | undefined;
    if (!accessToken || !backendUser) return;

    const session: UserSession = {
      accessToken,
      userId: Number(backendUser.id),
      email: String(backendUser.email || ''),
      name: backendUser.name ? String(backendUser.name) : undefined,
      companyId: String(backendUser.companyId || API_CONFIG.companyId),
      permissions: Array.isArray((backendUser as any).permissions)
        ? ((backendUser as any).permissions as string[])
        : undefined,
      user: backendUser,
    };

    setStoredAuth(accessToken, session);
    setUserSession(session);
  }, [nextAuthStatus, nextAuthSession]);

  const loading = !storageChecked || (!userSession && nextAuthStatus === 'loading');

  const login = async (
    email: string,
    password: string,
  ): Promise<{ success: boolean; error?: string }> => {
    try {
      const response = await axios.post(getApiUrl('/users/login'), {
        email,
        password,
        companyId: API_CONFIG.companyId,
      });

      const { accessToken, user } = response.data;

      if (accessToken && user) {
        const session: UserSession = {
          accessToken,
          userId: user.id,
          email: user.email,
          name: user.name,
          companyId: user.companyId,
          permissions: user.permissions,
          user,
        };

        setStoredAuth(accessToken, session);
        setUserSession(session);
        document.cookie = `auth_token=${accessToken}; path=/; max-age=${60 * 60 * 24 * 7}`;
        return { success: true };
      }

      return { success: false, error: 'Invalid response from server' };
    } catch (error: unknown) {
      console.error('Login error:', error);
      const axiosError = error as {
        response?: { data?: { message?: string } };
        message?: string;
      };
      const errorMessage =
        axiosError.response?.data?.message ||
        axiosError.message ||
        'Invalid credentials';
      return { success: false, error: errorMessage };
    }
  };

  const register = async (payload: {
    name: string;
    email: string;
    password: string;
    phone?: string;
  }): Promise<{ success: boolean; error?: string }> => {
    try {
      const response = await axios.post(getApiUrl('/users'), {
        name: payload.name,
        email: payload.email,
        password: payload.password,
        phone: payload.phone,
        companyId: API_CONFIG.companyId,
      });

      // Auto-login on successful registration if tokens provided
      const { accessToken, user } = response.data || {};
      if (accessToken && user) {
        const session: UserSession = {
          accessToken,
          userId: user.id,
          email: user.email,
          name: user.name,
          companyId: user.companyId,
          permissions: user.permissions,
          user,
        };
        setStoredAuth(accessToken, session);
        setUserSession(session);
        document.cookie = `auth_token=${accessToken}; path=/; max-age=${60 * 60 * 24 * 7}`;
      }

      return { success: true };
    } catch (error: unknown) {
      console.error('Register error:', error);
      const axiosError = error as {
        response?: {
          data?: { message?: string; error?: string } | string[];
        };
        message?: string;
      };
      const apiMessage =
        typeof axiosError.response?.data === 'object' &&
        axiosError.response.data &&
        'message' in axiosError.response.data
          ? (axiosError.response.data as { message?: string }).message
          : typeof axiosError.response?.data === 'object' &&
              axiosError.response.data &&
              'error' in axiosError.response.data
            ? (axiosError.response.data as { error?: string }).error
            : Array.isArray(axiosError.response?.data)
              ? axiosError.response.data.join(', ')
              : undefined;
      const errorMessage =
        apiMessage || axiosError.message || 'Registration failed';
      return { success: false, error: errorMessage };
    }
  };

  const logout = () => {
    clearStoredAuth();
    setUserSession(null);
    if (nextAuthStatus === 'authenticated') {
      void signOut({ redirect: false });
    }
  };

  return (
    <AuthContext.Provider
      value={{ userSession, loading, login, register, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const AuthProvider = ({ children }: { children: ReactNode }) => (
  <SessionProvider>
    <AuthProviderInner>{children}</AuthProviderInner>
  </SessionProvider>
);

// Custom hook
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};

