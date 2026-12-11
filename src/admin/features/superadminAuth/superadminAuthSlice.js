import { createSlice } from '@reduxjs/toolkit';
import { triggerStorageSync } from '@/admin/hooks/useStorageSync';
import { clearTokens } from '@/admin/hooks/useToken';

// Helper functions for superadmin token management
const getSuperadminTokens = () => {
  const accessToken = localStorage.getItem('superadmin_accessToken');
  const refreshToken = localStorage.getItem('superadmin_refreshToken');

  return {
    accessToken,
    refreshToken,
  };
};

const setSuperadminTokens = (accessToken, refreshToken) => {
  try {
    if (
      !accessToken ||
      typeof accessToken !== 'string' ||
      accessToken.length < 10
    ) {
      console.error(
        'setSuperadminTokens: Invalid accessToken provided',
        typeof accessToken,
        accessToken?.length,
      );
      return;
    }

    localStorage.setItem('superadmin_accessToken', accessToken);

    if (
      refreshToken &&
      typeof refreshToken === 'string' &&
      refreshToken.length > 10
    ) {
      localStorage.setItem('superadmin_refreshToken', refreshToken);
    }

    // Verify the token was saved
    const savedToken = localStorage.getItem('superadmin_accessToken');
    if (savedToken !== accessToken) {
      console.error('setSuperadminTokens: Token verification failed!');
    }

    triggerStorageSync(false, 'superadmin_auth_change');
  } catch (error) {
    console.error(
      'setSuperadminTokens: Error saving tokens to localStorage:',
      error,
    );
    throw error;
  }
};

const clearSuperadminTokens = () => {
  localStorage.removeItem('superadmin_accessToken');
  localStorage.removeItem('superadmin_refreshToken');
  triggerStorageSync(false, 'superadmin_auth_change');
};

// Check if superadmin is already logged in (from localStorage)
const getSuperAdminAuth = () => {
  try {
    const { accessToken } = getSuperadminTokens();
    return {
      isAuthenticated: !!accessToken,
      accessToken: accessToken || null,
    };
  } catch {
    return { isAuthenticated: false, accessToken: null };
  }
};

const initialState = {
  ...getSuperAdminAuth(),
  user: null, // Will be fetched from API
};

export const superadminAuthSlice = createSlice({
  name: 'superadminAuth',
  initialState,
  reducers: {
    superadminLoggedIn: (state, action) => {
      const { accessToken, refreshToken, user } = action.payload;

      if (!accessToken) {
        console.error(
          'superadminLoggedIn: accessToken is missing from payload',
          action.payload,
        );
        return;
      }

      if (typeof accessToken !== 'string' || accessToken.length < 10) {
        console.error(
          'superadminLoggedIn: Invalid accessToken format',
          typeof accessToken,
          accessToken?.length,
        );
        return;
      }

      state.accessToken = accessToken;
      state.isAuthenticated = true;
      state.user = user || null;

      // Clear normal user token to avoid header conflict
      try {
        clearTokens();
      } catch (e) {
        console.error('Failed to clear user tokens:', e);
      }

      // Save tokens to localStorage
      setSuperadminTokens(accessToken, refreshToken);

      // Trigger storage sync to notify other tabs about superadmin login
      triggerStorageSync(false, 'superadmin_auth_change');
    },
    superadminUserFetched: (state, action) => {
      state.user = { ...state.user, ...action.payload };
    },
    superadminLoggedOut: state => {
      state.accessToken = null;
      state.user = null;
      state.isAuthenticated = false;

      clearSuperadminTokens();

      // Trigger storage sync to notify other tabs about superadmin logout
      triggerStorageSync(false, 'superadmin_auth_change');
    },
  },
});

export const {
  superadminLoggedIn,
  superadminUserFetched,
  superadminLoggedOut,
} = superadminAuthSlice.actions;

// Export token helpers for use in API slice
export { getSuperadminTokens, setSuperadminTokens, clearSuperadminTokens };

export default superadminAuthSlice.reducer;
