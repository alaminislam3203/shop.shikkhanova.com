import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useForm } from 'react-hook-form';
import { useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';

// components
import SubmitButton from '@/admin/components/buttons/SubmitButton';
import TextField from '@/admin/components/input/TextField';
import AuthPage from '@/admin/pages/auth';

// hooks and function
import { superadminLoggedIn } from '@/admin/features/superadminAuth/superadminAuthSlice';
import { userLoggedIn } from '@/admin/features/auth/authSlice';
import { useSuperadminLoginMutation } from '@/admin/features/superadminAuth/superadminAuthApiSlice';
import { useLoginSystemuserMutation } from '@/admin/features/systemuser/systemuserApiSlice';
import { decodeJWT } from '@/admin/utils/jwt-decoder';

// icons
import { letter, password } from '@/admin/assets/icons/svgIcons';

const UnifiedLoginPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { handleSubmit, register } = useForm();
  const [isLoading, setIsLoading] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);

  const [superadminLogin] = useSuperadminLoginMutation();
  const [loginSystemuser] = useLoginSystemuserMutation();

  // Show any logout message set by API (e.g., deactivated account)
  useEffect(() => {
    if (typeof window !== 'undefined' && window?.localStorage) {
      const msg = window.localStorage.getItem('logoutMessage');
      if (msg) {
        toast.error(msg);
        window.localStorage.removeItem('logoutMessage');
      }
    }
  }, []);

  const onSubmit = async data => {
    setIsLoading(true);
    try {
      const loginCredential = data.email || data.name;

      // Try superadmin login first (uses name)
      try {
        const superadminResult = await superadminLogin({
          name: loginCredential,
          password: data.password,
        }).unwrap();

        if (superadminResult && superadminResult.accessToken) {
          // Decode token to check role
          const { payload } = decodeJWT(superadminResult.accessToken);

          if (payload.role === 'SUPER_ADMIN') {
            dispatch(
              superadminLoggedIn({
                accessToken: superadminResult.accessToken,
                refreshToken: superadminResult.refreshToken || null,
                user: superadminResult.user || null,
              }),
            );
            toast.success(t('authPages.superadminLoginSuccess', 'Super Admin Login Successful!'));
            window.location.href = '/admin/superadmin';
            setIsLoading(false);
            return;
          }
        }
      } catch (superadminError) {
        // Superadmin login failed, try systemuser login
        // This is expected if user is not a superadmin
      }

      // Try systemuser login (uses email)
      const systemuserResult = await loginSystemuser({
        email: loginCredential,
        password: data.password,
      });

      if (systemuserResult?.data) {
        const responseData = systemuserResult.data;
        const accessToken =
          responseData?.accessToken || responseData?.data?.accessToken;
        const refreshToken =
          responseData?.refreshToken || responseData?.data?.refreshToken;

        if (!accessToken) {
          toast.error(t('authPages.accessTokenMissing', 'Login failed: Access token is missing.'));
          setIsLoading(false);
          return;
        }

        // Decode token to check role
        const { payload } = decodeJWT(accessToken);
        const userRole = payload.role || responseData?.user?.role;

        // Check if user is SYSTEM_OWNER or EMPLOYEE
        if (userRole === 'SYSTEM_OWNER' || userRole === 'EMPLOYEE') {
          dispatch(
            userLoggedIn({
              accessToken,
              refreshToken,
              rememberMe,
              companyId: payload.companyId, // ← এটা add করুন
            }),
          );
          toast.success(t('authPages.loginSuccess', 'Login Successful!'));
          window.location.href = '/admin';
        } else {
          toast.error(t('authPages.invalidRole', 'Invalid user role. Access denied.'));
        }
      } else if (systemuserResult?.error) {
        toast.error(
          systemuserResult?.error?.data?.message ||
            systemuserResult?.error?.message ||
            t('authPages.invalidEmailOrPassword', 'Invalid email or password!'),
        );
      } else {
        toast.error(t('authPages.loginFailedCheck', 'Login failed. Please check your credentials.'));
      }
    } catch (error) {
      console.error('Login error:', error);
      let errorMessage = t('authPages.invalidCredentials', 'Invalid credentials!');

      if (error?.data?.message) {
        errorMessage = error.data.message;
      } else if (error?.message) {
        errorMessage = error.message;
      } else if (error?.error?.data?.message) {
        errorMessage = error.error.data.message;
      } else if (error?.error?.message) {
        errorMessage = error.error.message;
      }

      toast.error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthPage
      title={t('authPages.loginTitle', 'Login')}
      subtitle={t('authPages.loginSubtitle', 'Enter your credentials to access your dashboard')}
    >
      <>
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="flex flex-col gap-5 mt-8"
        >
          <TextField
            placeholder={t('authPages.emailOrNamePlaceholder', 'Your Email or Name')}
            type="text"
            register={register}
            name="email"
            icon={letter}
            disabled={isLoading}
            required
          />
          <TextField
            placeholder={t('authPages.passwordPlaceholder', 'Type your Password')}
            register={register}
            name="password"
            type="password"
            icon={password}
            disabled={isLoading}
            required
          />

          <SubmitButton
            isLoading={isLoading}
            disabled={isLoading}
            className="mt-4"
          >
            {isLoading ? t('auth.loggingIn', 'Logging In...') : t('authPages.loginTitle', 'Login')}
          </SubmitButton>
        </form>
      </>
    </AuthPage>
  );
};

export default UnifiedLoginPage;
