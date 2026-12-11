import React from 'react';
import { useTranslation } from 'react-i18next';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';

// components
import SubmitButton from '@/admin/components/buttons/SubmitButton';
import TextField from '@/admin/components/input/TextField';
import AuthPage from '..';

// hooks and function
import { useForgotPasswordMutation } from '@/admin/features/auth/authApiSlice';

// icons
import { letter } from '@/admin/assets/icons/svgIcons';

const ForgotPasswordRequestPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const { handleSubmit, register } = useForm();
  const [forgotPassword, { isLoading }] = useForgotPasswordMutation();

  const onSubmit = async data => {
    const res = await forgotPassword(data);
    if (res && res?.data?.success) {
      toast.success(res?.data?.message || t('authPages.resetLinkSent', 'Reset Link sent successfully!'));
      navigate('/forgot-password/check-email');
    } else {
      toast.error(res?.error?.data?.message || t('authPages.resetLinkFailed', 'Failed to send reset link!'));
    }
  };

  return (
    <AuthPage title={t('authPages.forgotPasswordTitle', 'Forgot Password')} subtitle="">
      <>
        <p className="text-sm text-center text-black/40 dark:text-white/50">
          {t('authPages.recoveryEmail', 'Recovery Email Address')}
        </p>

        <form
          onSubmit={handleSubmit(onSubmit)}
          className="flex flex-col gap-5 mt-8"
        >
          <TextField
            placeholder={t('authPages.emailPlaceholder', 'Your Email Address')}
            type="email"
            register={register}
            name="email"
            icon={letter}
            disabled={isLoading}
          />

          <SubmitButton isLoading={isLoading} disabled={isLoading}>
            {isLoading ? t('authPages.sendingEmail', 'Sending Email...') : t('authPages.sendResetLink', 'Send Reset Link')}
          </SubmitButton>
        </form>
        <p className="mt-8 text-sm text-center text-black/50 dark:text-white/50">
          {t('authPages.rememberedPassword', 'Just Remembered Password? Go back to')}{' '}
          <Link to="/login" className="text-primary">
            {t('authPages.signIn', 'Sign In')}
          </Link>
        </p>
      </>
    </AuthPage>
  );
};

export default ForgotPasswordRequestPage;
