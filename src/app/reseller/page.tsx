'use client';

import { API_CONFIG } from '@/lib/api-config';
import { getSystemUserByCompanyId } from '@/lib/api-services';
import type { SystemUser } from '@/types/system-user';
import { useLanguage } from '@/context/LanguageContext';
import { useRouter } from 'next/navigation';
import React, { useEffect, useState } from 'react';

export default function ResellerRegisterForm() {
  const router = useRouter();
  const { dict } = useLanguage();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    companyName: '',
    phone: '',
    resellerCommissionRate: '',
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [company, setCompany] = useState<SystemUser | null>(null);

  useEffect(() => {
    const loadCompany = async () => {
      try {
        const data = await getSystemUserByCompanyId(API_CONFIG.companyId);
        setCompany(data);
      } catch (error) {
        console.error('Failed to load company info for reseller page', error);
      }
    };
    loadCompany();
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    try {
      const res = await fetch(`${API_CONFIG.baseURL}/systemuser`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name,
          email: form.email,
          password: form.password,
          companyName: company?.companyName,
          companyId: API_CONFIG.companyId,
          phone: form.phone || undefined,
          role: 'RESELLER',
          isActive: false,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setMessage(data?.message || 'Failed to register reseller');
      } else {
        setForm({
          name: '',
          email: '',
          password: '',
          companyName: '',
          phone: '',
          resellerCommissionRate: '',
        });
        router.push('/reseller/success');
      }
    } catch (err) {
      setMessage(dict?.resellerPage?.networkError ?? 'Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const r = dict?.resellerPage;

  return (
    <div className="min-h-[80vh] bg-gray-100/70 px-4 sm:px-5 py-6 sm:py-8">
      <div className="w-full max-w-7xl mx-auto">
        <div className="grid gap-8 lg:gap-10 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] items-start">

          {/* Left: marketing / info */}
          <div className="space-y-6">
            <div>
              <p className="inline-flex items-center rounded-full bg-slate-900 text-white px-3 py-1 text-xs font-semibold tracking-wide shadow-sm">
                {company?.companyName || r?.programBadge}
              </p>
              <h1 className="mt-4 text-3xl sm:text-4xl font-semibold tracking-tight text-gray-900">
                {r?.heading}{' '}
                <span className="bg-gradient-to-r from-slate-900 to-slate-500 bg-clip-text text-transparent">
                  {company?.companyName || 'Shikkha Nova Shop'}
                </span>
              </h1>
              <p className="mt-3 text-sm sm:text-base text-gray-600 max-w-xl">
                {r?.description}
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-3 text-sm">
              <div className="rounded-xl border border-primary/20 bg-white p-4 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                  {r?.step1Label}
                </p>
                <p className="mt-1 font-medium text-gray-900">{r?.step1Title}</p>
                <p className="mt-1 text-xs text-gray-500">{r?.step1Desc}</p>
              </div>
              <div className="rounded-xl border border-primary/20 bg-white p-4 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                  {r?.step2Label}
                </p>
                <p className="mt-1 font-medium text-gray-900">{r?.step2Title}</p>
                <p className="mt-1 text-xs text-gray-500">{r?.step2Desc}</p>
              </div>
              <div className="rounded-xl border border-primary/20 bg-white p-4 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                  {r?.step3Label}
                </p>
                <p className="mt-1 font-medium text-gray-900">{r?.step3Title}</p>
                <p className="mt-1 text-xs text-gray-500">{r?.step3Desc}</p>
              </div>
            </div>
          </div>

          {/* Right: form */}
          <div className="rounded-2xl bg-white border border-gray-100 shadow-lg p-6 sm:p-8">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {r?.nameLabel}
                  </label>
                  <input
                    name="name"
                    value={form.name}
                    onChange={handleChange}
                    required
                    placeholder={r?.namePlaceholder}
                    className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/10"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {r?.emailLabel}
                  </label>
                  <input
                    type="email"
                    name="email"
                    value={form.email}
                    onChange={handleChange}
                    required
                    placeholder="you@company.com"
                    className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/10"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {r?.passwordLabel}
                  </label>
                  <input
                    type="password"
                    name="password"
                    value={form.password}
                    onChange={handleChange}
                    required
                    placeholder={r?.passwordPlaceholder}
                    className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/10"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {r?.phoneLabel}{' '}
                    <span className="text-slate-400 text-xs">{r?.phoneOptional}</span>
                  </label>
                  <input
                    name="phone"
                    value={form.phone}
                    onChange={handleChange}
                    placeholder={r?.phonePlaceholder}
                    className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/10"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="mt-2 inline-flex w-full items-center justify-center rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? r?.submitting : r?.submitBtn}
              </button>

              {message && (
                <p
                  className={`text-sm mt-3 ${
                    message.toLowerCase().includes('created')
                      ? 'text-gray-700'
                      : 'text-gray-600'
                  }`}
                >
                  {message}
                </p>
              )}
            </form>

            <p className="mt-4 text-[11px] text-slate-400 text-center">
              {r?.consentNote}
            </p>
          </div>

        </div>
      </div>
    </div>
  );
}
