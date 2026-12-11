import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import AuthPage from '..';
import { CheckCircle } from 'lucide-react';

const CheckResetPasswordEmailPage = () => {
  const { t } = useTranslation();
  return (
    <AuthPage title={t('authPages.checkEmailTitle', 'Check Your Email')}>
      <>
        <p className="text-sm text-center text-black/40 dark:text-white/50">
          {t('authPages.verifyWithEmail', 'Verify with your Email Address')}
        </p>
        <div className="bg-green-50 dark:bg-green-500/10 p-4 rounded-xl mt-5">
          <CheckCircle className="text-green-600" />
          <p className="my-3 dark:text-white/80">
            {t('authPages.verificationLinkSent', 'A verification link has sent to your email. Please Complete your reset password from your Email')}
          </p>
        </div>

        <p className="mt-16 text-sm text-center text-black/40 dark:text-white/50">
          {t('authPages.alreadyHaveAccount', 'Already have an account?')}{' '}
          <Link to="/login" className="text-primary">
            {t('authPages.signIn', 'Sign In')}
          </Link>
        </p>
      </>
    </AuthPage>
  );
};

export default CheckResetPasswordEmailPage;
