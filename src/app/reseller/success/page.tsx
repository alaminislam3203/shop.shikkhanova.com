'use client';

import Link from 'next/link';
import { useLanguage } from '@/context/LanguageContext';

export default function ResellerSuccessPage() {
  const { dict } = useLanguage();
  const s = dict?.resellerSuccess;

  return (
    <div className="min-h-[80vh] flex items-center justify-center bg-gradient-to-b from-slate-50 to-slate-100 px-4 py-10">
      <div className="w-full max-w-md text-center">
        <div className="rounded-2xl bg-white shadow-lg shadow-slate-200/70 border border-slate-100 p-8">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-gray-100 text-gray-700">
            <span className="text-2xl">✓</span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            {s?.heading}
          </h1>
          <p className="mt-3 text-sm text-slate-600">{s?.body}</p>
          <p className="mt-2 text-xs text-slate-500">{s?.note}</p>

          <div className="mt-6 flex flex-col gap-2">
            <Link
              href="/"
              className="inline-flex w-full items-center justify-center rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-primary/90"
            >
              {s?.goHome}
            </Link>
            <Link
              href="/reseller"
              className="inline-flex w-full items-center justify-center rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:border-slate-300"
            >
              {s?.sendAnother}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

