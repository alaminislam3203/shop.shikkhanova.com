import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { userLoggedIn, userLoggedOut } from '@/admin/features/auth/authSlice';
import { getTokens } from '@/admin/hooks/useToken';
import { getSuperadminTokens } from '@/admin/features/superadminAuth/superadminAuthSlice';
import { decodeJWT } from '@/admin/utils/jwt-decoder';
import { API_BASE_URL, API_CONFIG } from '@/admin/config/api';

const BASE_URL = API_BASE_URL;
const MAX_RETRY_COUNT = API_CONFIG.retryCount;

const baseQuery = fetchBaseQuery({
  baseUrl: BASE_URL,
  prepareHeaders: (headers, { getState }) => {
    const state = getState();

    const isSuperadminAuth = state?.superadminAuth?.isAuthenticated;
    const isUserAuth = state?.auth?.isAuthenticated;

    const superadminTokenFromState = state?.superadminAuth?.accessToken;
    const { accessToken: superadminTokenFromStorage } = getSuperadminTokens();
    const superadminToken =
      superadminTokenFromState || superadminTokenFromStorage;

    const userTokenFromState = state?.auth?.accessToken;
    const { accessToken: userTokenFromStorage } = getTokens();
    const userToken = userTokenFromState || userTokenFromStorage;

    if (isUserAuth && userToken) {
      headers.set('Authorization', `Bearer ${userToken}`);

      // ✅ companyId JWT থেকে বের করে header এ set করো
      try {
        const { payload } = decodeJWT(userToken);
        if (payload?.companyId) {
          headers.set('x-company-id', payload.companyId);
        }
      } catch (e) {
        console.error('Failed to decode JWT for companyId:', e);
      }
    } else if (
      isSuperadminAuth &&
      superadminToken &&
      typeof superadminToken === 'string' &&
      superadminToken.length > 10
    ) {
      headers.set('Authorization', `Bearer ${superadminToken}`);
    } else if (userToken) {
      headers.set('Authorization', `Bearer ${userToken}`);

      try {
        const { payload } = decodeJWT(userToken);
        if (payload?.companyId) {
          headers.set('x-company-id', payload.companyId);
        }
      } catch (e) {
        console.error('Failed to decode JWT for companyId:', e);
      }
    } else if (
      superadminToken &&
      typeof superadminToken === 'string' &&
      superadminToken.length > 10
    ) {
      headers.set('Authorization', `Bearer ${superadminToken}`);
    }

    headers.set('Accept', 'application/json');
    return headers;
  },
});

// 🔹 Wrapper for auto reauth (refresh token logic)
const baseQueryWithReauth = async (args, api, extraOptions) => {
  let result = await baseQuery(args, api, extraOptions);

  // Skip reauth logic entirely for login/refresh endpoints
  const requestUrl = typeof args === 'string' ? args : args?.url;
  if (
    requestUrl === '/auth/login' ||
    requestUrl === '/auth/refresh-token' ||
    requestUrl?.includes('/superadmin-auth')
  ) {
    return result;
  }

  // Check if superadmin is logged in
  const state = api.getState();
  const superadminTokenFromState = state?.superadminAuth?.accessToken;
  const { accessToken: superadminTokenFromStorage } = getSuperadminTokens();
  const superadminToken =
    superadminTokenFromState || superadminTokenFromStorage;
  const isSuperadmin =
    superadminToken &&
    typeof superadminToken === 'string' &&
    superadminToken.length > 10;

  // Get regular user tokens
  const { accessToken, refreshToken, rememberMe } = getTokens();
  let retryCount = 0;

  const setLogoutMessage = message => {
    if (typeof window !== 'undefined' && window?.localStorage) {
      window.localStorage.setItem('logoutMessage', message);
    }
  };

  // Only retry refresh for regular users (superadmin has no refresh endpoint)
  while (
    !isSuperadmin &&
    (!accessToken || (result.error && result.error.status === 401)) &&
    retryCount < MAX_RETRY_COUNT
  ) {
    retryCount++;
    try {
      if (refreshToken) {
        const refreshResult = await baseQuery(
          {
            url: '/auth/refresh-token',
            method: 'POST',
            body: { refreshToken },
            credentials: 'include',
          },
          api,
          extraOptions,
        );

        if (refreshResult.data?.success) {
          const newAccessToken = refreshResult.data.data?.accessToken;
          const newRefreshToken = refreshResult.data.data?.refreshToken;

          if (newAccessToken) {
            api.dispatch(
              userLoggedIn({
                accessToken: newAccessToken,
                refreshToken: newRefreshToken,
                rememberMe,
              }),
            );

            // Retry original request with new token
            result = await baseQuery(args, api, extraOptions);
            break;
          } else {
            console.error('Refresh token response missing accessToken');
            setLogoutMessage('Your session has expired. Please log in again.');
            api.dispatch(userLoggedOut());
            break;
          }
        } else {
          const backendMessage =
            refreshResult.data?.message || refreshResult.error?.data?.message;
          if (backendMessage?.toLowerCase().includes('inactive')) {
            setLogoutMessage(
              'Your account has been deactivated by the admin. Please contact support.',
            );
          } else {
            setLogoutMessage('Your session has expired. Please log in again.');
          }
          api.dispatch(userLoggedOut());
          break;
        }
      } else {
        setLogoutMessage('Your session has expired. Please log in again.');
        api.dispatch(userLoggedOut());
        break;
      }
    } catch (error) {
      console.error('Refresh token failed:', error);
      setLogoutMessage('Your session has expired. Please log in again.');
      api.dispatch(userLoggedOut());
      break;
    }
  }

  return result;
};

// 🔹 Middleware to clear cache when user changes
const customMiddleware = api => next => action => {
  if (action.type === 'auth/userLoggedIn') {
    const currentState = api.getState();
    const existingToken = currentState?.auth?.accessToken;
    const newToken = action.payload?.accessToken;
    if (existingToken && newToken && existingToken !== newToken) {
      api.dispatch(apiSlice.util.resetApiState());
    }
  }
  return next(action);
};

// 🔹 The main API slice
export const apiSlice = createApi({
  reducerPath: 'apiSlice',
  baseQuery: baseQueryWithReauth,
  tagTypes: [
    'auth',
    'my-profile',
    'categories',
    'products',
    'users',
    'orders',
    'ordersitem',
    'fraudchecker',
    'promocode',
    'settings',
    'help',
    'systemuser',
    'activityLog',
    'earnings',
    'overview',
    'dashboard',
    'privacyPolicy',
    'termsConditions',
    'refundPolicy',
    'package',
    'invoice',
    'reviews',
    'saleInvoice',
    'manualInvoice',
    'CreditNote',
    'media',
    'banners',
    'topProducts',
    'reseller-summary',
    'reseller-payouts',
    'admin-resellers',
    'admin-payouts',
    'Notifications',
    'notifications',
  ],

  keepUnusedDataFor: 60,
  refetchOnMountOrArgChange: true,
  refetchOnReconnect: true,

  endpoints: builder => ({}),

  middleware: getDefaultMiddleware =>
    getDefaultMiddleware().concat(customMiddleware),
});

// ✅ Utility to reset cache when needed
export const {
  util: { resetApiState },
} = apiSlice;

// 🔹 Optional: setup store listener to clear cache on logout
export const setupApiSlice = store => {
  store.subscribe(() => {
    const state = store.getState();
    if (!state.auth.isAuthenticated) {
      store.dispatch(resetApiState());
    }
  });
};
