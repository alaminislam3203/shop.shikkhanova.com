"use client";

import { useState, useMemo, useTransition } from "react";
import dynamic from "next/dynamic";
const FiMail = dynamic(() => import("react-icons/fi").then(mod => mod.FiMail), { ssr: false });
import Link from "next/link";
import { usePathname } from "next/navigation";
import { requestPasswordReset } from "../../lib/api-services";
import toast from "react-hot-toast";
import { useLanguage } from "@/context/LanguageContext";

const ForgotPasswordPage = () => {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const pathname = usePathname();
  const { dict } = useLanguage();
  const d = useMemo(() => dict.forgotPassword, [dict]);

  const [isPending, startTransition] = useTransition();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      toast.error(d?.enterEmail || "অনুগ্রহ করে আপনার ইমেইল লিখুন");
      return;
    }
    const validEmail = /\S+@\S+\.\S+/.test(email);
    if (!validEmail) {
      toast.error(d?.validEmail || "অনুগ্রহ করে সঠিক ইমেইল লিখুন");
      return;
    }

    startTransition(() => {
      (async () => {
        try {
          setSubmitting(true);
          const res = await requestPasswordReset(email.trim());
          if (res.success) {
            toast.success(
              res.message ||
                d?.successMsg ||
                "যদি এই ইমেইলটি রেজিস্টার্ড থাকে, তাহলে reset link পাঠানো হয়েছে।"
            );
          } else {
            toast.error(
              res.message ||
                d?.errorMsg ||
                "Password reset link পাঠাতে সমস্যা হয়েছে, আবার চেষ্টা করুন।"
            );
          }
        } finally {
          setSubmitting(false);
        }
      })();
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-white via-primary/5 to-white flex items-center">
      <div className="w-full">
        <div className="max-w-7xl mx-auto px-5 py-10">
          <div className="max-w-md mx-auto rounded-2xl bg-white shadow-xl border border-gray-100 overflow-hidden">
            <div className="px-6 pt-6 text-center">
              <div className="inline-block mb-3">
                <span className="text-xs font-bold tracking-widest text-white px-4 py-2 rounded-full bg-primary">
                  {d?.badge || "পাসওয়ার্ড রিসেট"}
                </span>
              </div>
              <h2 className="text-2xl font-black text-primary">
                {d?.title || "Password ভুলে গেছেন?"}
              </h2>
              <p className="text-sm text-gray-600 mt-2">
                {d?.description || "আপনার একাউন্টের ইমেইল লিখুন। আমরা একটি পাসওয়ার্ড রিসেট লিংক পাঠাবো।"}
              </p>
            </div>

            <div className="p-6 border-t border-gray-100">
              <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">
                    <FiMail />
                  </span>
                  <input
                    type="email"
                    placeholder={d?.emailPlaceholder || "আপনার ইমেইল"}
                    className="w-full rounded-md border border-gray-300 bg-transparent py-2.5 pl-9 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/60 focus:border-primary"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="bg-primary p-2.5 rounded text-white w-full hover:bg-primary/90 disabled:opacity-50 font-semibold text-sm flex items-center justify-center"
                >
                  {submitting ? (
                    <>
                      <svg
                        className="animate-spin h-5 w-5 mr-2 text-white"
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                      >
                        <circle
                          className="opacity-25"
                          cx="12"
                          cy="12"
                          r="10"
                          stroke="currentColor"
                          strokeWidth="4"
                        />
                        <path
                          className="opacity-75"
                          fill="currentColor"
                          d="M4 12a8 8 0 018-8v4l3-3-3-3v4a8 8 0 00-8 8z"
                        />
                      </svg>
                      {d?.submitting || "অনুরোধ পাঠানো হচ্ছে..."}
                    </>
                  ) : (
                    d?.submitBtn || "রিসেট লিংক পাঠান"
                  )}
                </button>
              </form>

              <div className="flex items-center justify-center gap-2 mt-4 text-sm">
                <span>{d?.rememberNow || "মনে পড়ে গেছে?"}</span>
                <Link
                  href={`/login?callbackUrl=${encodeURIComponent(pathname || "/")}`}
                  className="text-primary font-semibold"
                >
                  {d?.backToLogin || "লগইন পেইজে ফিরে যান"}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ForgotPasswordPage;

