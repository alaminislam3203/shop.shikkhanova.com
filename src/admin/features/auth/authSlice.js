import { setAuthCookie, removeAuthCookie } from '@/admin/hooks/useCookie';
import { clearTokens, getTokens, setSessionToken } from '@/admin/hooks/useToken';
import { clearSuperadminTokens } from '@/admin/features/superadminAuth/superadminAuthSlice';
import { createSlice } from '@reduxjs/toolkit';
import { decodeJWT } from '@/admin/utils/jwt-decoder';

const { accessToken } = getTokens();

const initialState = (() => {
  if (!accessToken) {
    return {
      accessToken: null,
      user: null,
      companyId: null,
      isAuthenticated: false,
    };
  }

  let companyId = null;
  try {
    const { payload } = decodeJWT(accessToken);
    companyId = payload?.companyId || null;
  } catch (e) { }

  return {
    accessToken,
    user: null,
    companyId,
    isAuthenticated: true,
  };
})();

export const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    userLoggedIn: (state, action) => {
      const token = action.payload.accessToken;

      if (!token) {
        console.error('userLoggedIn: accessToken is missing from payload');
        return;
      }

      // Clear any leftover superadmin token to avoid headers conflict
      try {
        clearSuperadminTokens();
      } catch (e) {
        console.error('Failed to clear superadmin tokens:', e);
      }

      state.accessToken = token;
      state.isAuthenticated = true;
      state.companyId = action.payload.companyId || null;
      state.user = null;

      if (action.payload.rememberMe) {
        sessionStorage.removeItem('accessToken');
        sessionStorage.removeItem('refreshToken');
        try {
          setAuthCookie(action.payload);
        } catch (error) {
          console.error('Failed to set auth cookie:', error);
        }
      } else {
        localStorage.removeItem('restro_access');
        localStorage.removeItem('restro_refresh');
        localStorage.removeItem('restro_exp');
        setSessionToken(
          action.payload.accessToken,
          action.payload.refreshToken,
        );
      }
    },
    userDetailsFetched: (state, action) => {
      // Merge new details with existing user data
      // This is used when user data is fetched from API
      state.user = { ...state.user, ...action.payload };
    },
    userLoggedOut: state => {
      state.accessToken = null;
      state.user = null;
      state.isAuthenticated = false;
      clearTokens();
    },
  },
});

export const { userLoggedIn, userDetailsFetched, userLoggedOut } =
  authSlice.actions;

export default authSlice.reducer;
