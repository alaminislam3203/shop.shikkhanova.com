'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useMemo, useState } from 'react';
import { FiEye, FiEyeOff, FiLock, FiMail } from 'react-icons/fi';
import styled from 'styled-components';
import { useAuth } from '../../../context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import toast from 'react-hot-toast';
import GoogleAuthButton from '@/components/auth/GoogleAuthButton';

const Input = styled.input`
  padding: 10px;
  border: 1px solid #cbd5e1;
  border-radius: 5px;
  width: 100%;
  background-color: transparent;
  outline: none;
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
  &:focus {
    border-color: #0d6efd;
    box-shadow: 0 0 0 3px rgba(13, 110, 253, 0.14);
  }
`;

function LoginFormInner() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const { login } = useAuth();
  const { dict } = useLanguage();
  const l = dict?.loginPage;

  const searchParams = useSearchParams();
  const callBackURL = searchParams.get('callbackUrl');
  const authError = searchParams.get('error');

  useEffect(() => {
    if (!authError) return;
    if (authError === 'AccountSuspended') {
      toast.error('আপনার অ্যাকাউন্টটি সাময়িকভাবে স্থগিত করা হয়েছে। অ্যাডমিনের সাথে যোগাযোগ করুন');
    } else if (
      authError === 'OAuthAccountNotLinked' ||
      authError === 'OAuthCallback' ||
      authError === 'AccessDenied'
    ) {
      toast.error('Google দিয়ে লগইন সম্পন্ন করা যায়নি। আবার চেষ্টা করুন।');
    }
  }, [authError]);

  const canSubmit = useMemo(() => {
    const validEmail = /\S+@\S+\.\S+/.test(email);
    return validEmail && password.length >= 6 && !loading;
  }, [email, password, loading]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    if (!/\S+@\S+\.\S+/.test(email)) {
      toast.error(l?.errorInvalidEmail ?? 'অনুগ্রহ করে সঠিক ইমেইল লিখুন');
      setLoading(false);
      return;
    }
    if (!password || password.length < 6) {
      toast.error(l?.errorShortPassword ?? 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে');
      setLoading(false);
      return;
    }

    const result = await login(email, password);

    if (!result.success) {
      const errorMessage =
        result.error === 'Invalid credentials'
          ? (l?.errorInvalidCredentials ?? 'ইমেইল বা পাসওয়ার্ড সঠিক নয়')
          : result.error || (l?.errorInvalidCredentials ?? 'ইমেইল বা পাসওয়ার্ড সঠিক নয়');
      toast.error(errorMessage);
      setLoading(false);
    } else {
      const target = callBackURL || '/my-account/dashboard';
      window.location.href = target;
    }
  };

  return (
    <div className="w-full bg-[#F4F6F9]">
      <div className="max-w-7xl mx-auto px-5 py-10">
        <div className="max-w-[500px] mx-auto rounded-2xl bg-white shadow-premium border border-slate-200/80 overflow-hidden">
          <div className="px-6 pt-6 text-center">
            <div className="inline-block mb-3">
              <span className="text-xs font-bold tracking-widest text-white px-4 py-2 rounded-full bg-brand-gradient shadow-sm">
                {l?.welcome}
              </span>
            </div>
            <h2 className="text-3xl font-black text-[#0F2C59]">{l?.heading}</h2>
            {callBackURL && (
              <p className="text-sm text-gray-600 mt-2">
                {l?.redirectNote} {callBackURL}
              </p>
            )}
          </div>

          <div className="p-6 border-t border-gray-100">
            <form onSubmit={handleLogin} className="flex flex-col gap-4">
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">
                  <FiMail />
                </span>
                <Input
                  type="email"
                  placeholder={l?.emailPlaceholder ?? 'ইমেইল'}
                  onChange={e => setEmail(e.target.value)}
                  style={{ paddingLeft: '34px' }}
                />
              </div>

              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">
                  <FiLock />
                </span>
                <Input
                  type={showPassword ? 'text' : 'password'}
                  placeholder={l?.passwordPlaceholder ?? 'পাসওয়ার্ড'}
                  onChange={e => setPassword(e.target.value)}
                  style={{ paddingLeft: '34px', paddingRight: '40px' }}
                />
                <button
                  type="button"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500"
                  onClick={() => setShowPassword(s => !s)}
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <FiEyeOff /> : <FiEye />}
                </button>
              </div>

              <div className="flex items-center justify-between">
                <label className="inline-flex items-center gap-2 text-sm text-gray-700">
                  <input type="checkbox" className="accent-primary" />
                  {l?.rememberMe}
                </label>
                <Link href="/forgot-password" className="text-primary text-sm">
                  {l?.forgotPassword}
                </Link>
              </div>

              <button
                className="bg-[#0F2C59] p-2.5 rounded text-white w-full hover:bg-[#0A1E3C] disabled:opacity-50 font-semibold shadow-brand transition-all"
                type="submit"
                disabled={!canSubmit}
              >
                {loading ? l?.loggingIn : l?.loginBtn}
              </button>
            </form>

            {/* Divider */}
            <div className="flex items-center gap-3 my-4">
              <div className="flex-1 h-px bg-slate-200" />
              <span className="text-xs text-slate-500">অথবা</span>
              <div className="flex-1 h-px bg-slate-200" />
            </div>

            <GoogleAuthButton
              label="Google দিয়ে চালিয়ে যান"
              callbackUrl={callBackURL || '/my-account/dashboard'}
            />

            <div className="flex items-center justify-center gap-2 mt-4 text-sm">
              <p className="text-slate-600">{l?.noAccount}</p>
              <Link href="/register" className="text-[#C8102E] hover:text-[#A50D26] font-semibold">
                {l?.register}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LoginForm() {
  const { dict } = useLanguage();
  return (
    <Suspense fallback={<p>{dict?.loginPage?.loadingFallback ?? 'Loading...'}</p>}>
      <LoginFormInner />
    </Suspense>
  );
}

