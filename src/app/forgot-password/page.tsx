"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import {
  FiAlertCircle,
  FiArrowLeft,
  FiArrowRight,
  FiCheckCircle,
  FiEdit3,
  FiEye,
  FiEyeOff,
  FiKey,
  FiLock,
  FiMail,
  FiRotateCw,
  FiShield,
  FiZap,
} from "react-icons/fi";
import {
  requestPasswordReset,
  resetPasswordWithOtp,
  verifyResetOtp,
} from "@/lib/api-services";

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [email, setEmail] = useState("");
  const [digits, setDigits] = useState<string[]>(["", "", "", "", "", ""]);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [resendCooldown, setResendCooldown] = useState(0);
  const inputsRef = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const interval = setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [resendCooldown]);

  useEffect(() => {
    if (step === 2) {
      setTimeout(() => inputsRef.current[0]?.focus(), 50);
    }
  }, [step]);

  const fullCode = digits.join("");

  const handleSendCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccessMessage("");

    const cleanEmail = email.trim();
    if (!cleanEmail || !/\S+@\S+\.\S+/.test(cleanEmail)) {
      const msg = "অনুগ্রহ করে একটি সঠিক ইমেইল ঠিকানা প্রদান করুন।";
      setError(msg);
      toast.error(msg);
      return;
    }

    setLoading(true);
    try {
      const res = await requestPasswordReset(cleanEmail);
      if (!res.success) {
        throw new Error(res.message || "ভেরিফিকেশন কোড পাঠাতে সমস্যা হয়েছে।");
      }
      const okMsg =
        res.message ||
        "আপনার ইমেইলে ৬ ডিজিটের ভেরিফিকেশন কোড (OTP) পাঠানো হয়েছে।";
      setSuccessMessage(okMsg);
      toast.success(okMsg);
      setDigits(["", "", "", "", "", ""]);
      setResendCooldown(120);
      setStep(2);
    } catch (err: unknown) {
      const errMsg =
        err instanceof Error
          ? err.message
          : "কিছু একটা সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।";
      setError(errMsg);
      toast.error(errMsg);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (codeOverride?: string) => {
    const code = codeOverride || fullCode;
    if (code.length !== 6) {
      const msg = "অনুগ্রহ করে ৬ ডিজিটের সম্পূর্ণ ভেরিফিকেশন কোডটি লিখুন।";
      setError(msg);
      toast.error(msg);
      return;
    }

    setError("");
    setSuccessMessage("");
    setLoading(true);
    try {
      const res = await verifyResetOtp(email.trim(), code.trim());
      if (!res.success) {
        throw new Error(res.message || "কোড যাচাই করা যায়নি।");
      }
      toast.success(res.message || "কোড যাচাই সফল হয়েছে!");
      setSuccessMessage("কোড যাচাই সফল হয়েছে! এখন নতুন পাসওয়ার্ড সেট করুন।");
      setStep(3);
    } catch (err: unknown) {
      const errMsg =
        err instanceof Error ? err.message : "কোড যাচাই ব্যর্থ হয়েছে।";
      setError(errMsg);
      toast.error(errMsg);
    } finally {
      setLoading(false);
    }
  };

  const handleResendCode = async () => {
    if (resendCooldown > 0 || resending) return;
    setError("");
    setSuccessMessage("");
    setResending(true);
    try {
      const res = await requestPasswordReset(email.trim());
      if (!res.success) {
        throw new Error(res.message || "কোড পুনরায় পাঠানো যায়নি।");
      }
      toast.success("নতুন ৬ ডিজিটের OTP কোড পাঠানো হয়েছে!");
      setSuccessMessage("নতুন কোড আপনার ইমেইলে পাঠানো হয়েছে।");
      setDigits(["", "", "", "", "", ""]);
      setResendCooldown(120);
      inputsRef.current[0]?.focus();
    } catch (err: unknown) {
      const errMsg =
        err instanceof Error ? err.message : "কোড পুনরায় পাঠানো যায়নি।";
      setError(errMsg);
      toast.error(errMsg);
    } finally {
      setResending(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccessMessage("");

    if (password.length < 6) {
      const msg = "নতুন পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।";
      setError(msg);
      toast.error(msg);
      return;
    }
    if (password !== confirmPassword) {
      const msg = "দুইটি পাসওয়ার্ড মেলেনি।";
      setError(msg);
      toast.error(msg);
      return;
    }

    setLoading(true);
    try {
      const res = await resetPasswordWithOtp(
        email.trim(),
        fullCode.trim(),
        password,
        confirmPassword,
      );
      if (!res.success) {
        throw new Error(res.message || "পাসওয়ার্ড রিসেট করা যায়নি।");
      }
      const okMsg =
        res.message ||
        "পাসওয়ার্ড সফলভাবে রিসেট হয়েছে! এখন নতুন পাসওয়ার্ড দিয়ে লগইন করতে পারেন।";
      toast.success(okMsg);
      setSuccessMessage(okMsg);
      setTimeout(() => {
        router.push("/login");
      }, 1200);
    } catch (err: unknown) {
      const errMsg =
        err instanceof Error ? err.message : "পাসওয়ার্ড রিসেট করতে সমস্যা হয়েছে।";
      setError(errMsg);
      toast.error(errMsg);
    } finally {
      setLoading(false);
    }
  };

  const handleDigitChange = (index: number, value: string) => {
    const cleaned = value.replace(/\D/g, "");
    if (!cleaned) {
      const next = [...digits];
      next[index] = "";
      setDigits(next);
      return;
    }

    if (cleaned.length > 1) {
      const chars = cleaned.slice(0, 6).split("");
      const next = ["", "", "", "", "", ""];
      chars.forEach((c, idx) => {
        next[idx] = c;
      });
      setDigits(next);
      const focusIdx = Math.min(chars.length, 5);
      inputsRef.current[focusIdx]?.focus();
      if (chars.length === 6) {
        handleVerifyOtp(next.join(""));
      }
      return;
    }

    const next = [...digits];
    next[index] = cleaned;
    setDigits(next);
    if (index < 5) {
      inputsRef.current[index + 1]?.focus();
    } else if (next.every((d) => d !== "")) {
      handleVerifyOtp(next.join(""));
    }
  };

  const handleDigitKeyDown = (
    index: number,
    e: React.KeyboardEvent<HTMLInputElement>,
  ) => {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      inputsRef.current[index - 1]?.focus();
    }
  };

  const stepBadgeColors =
    step === 1
      ? "bg-[#0F2C59] text-white"
      : step === 2
        ? "bg-[#C8102E] text-white"
        : "bg-emerald-600 text-white";

  const stepTextColor =
    step === 1
      ? "text-[#0F2C59]"
      : step === 2
        ? "text-[#C8102E]"
        : "text-emerald-700";

  const stepTitle =
    step === 1
      ? "ধাপ ১/৩: ইমেইল যাচাই"
      : step === 2
        ? "ধাপ ২/৩: OTP যাচাই"
        : "ধাপ ৩/৩: নতুন পাসওয়ার্ড";

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-gradient-to-b from-[#eef3f9] via-[#f6f8fc] to-[#ffffff] relative overflow-hidden py-8 sm:py-12 px-4 sm:px-6 lg:px-8">
      <div className="pointer-events-none absolute -top-24 -left-24 w-[420px] h-[420px] rounded-full bg-[#0F2C59]/[0.06] blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -right-24 w-[420px] h-[420px] rounded-full bg-[#C8102E]/[0.05] blur-3xl" />

      <div className="max-w-6xl mx-auto relative z-10 flex flex-col lg:flex-row items-stretch gap-8 lg:gap-10">
        {/* Left Showcase Panel (Desktop) — Shikkha Nova Navy Theme */}
        <div className="hidden lg:flex lg:flex-1 flex-col justify-between rounded-3xl p-10 xl:p-12 bg-gradient-to-br from-[#051e36] via-[#092d50] to-[#0f3f6c] text-white shadow-[0_18px_42px_rgba(5,30,54,0.22)] border border-white/15 relative overflow-hidden">
          <div className="pointer-events-none absolute -right-14 -top-14 w-64 h-64 bg-sky-400/15 rounded-full blur-3xl" />
          <div className="pointer-events-none absolute -left-14 -bottom-14 w-56 h-56 bg-[#C8102E]/15 rounded-full blur-3xl" />

          <div className="relative z-10 space-y-6 my-auto">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold bg-white/10 text-sky-200 border border-white/15 tracking-wide">
              <FiShield className="text-emerald-300" />
              <span>শিক্ষানোভা শপ অ্যাকাউন্ট সিকিউরিটি</span>
            </div>

            <h1 className="text-3xl xl:text-4xl font-black tracking-tight leading-snug text-white">
              আপনার অ্যাকাউন্ট{" "}
              <span className="text-amber-300">নিরাপদে পুনরুদ্ধার করুন</span>
            </h1>

            <p className="text-sm text-sky-100/85 leading-relaxed max-w-lg">
              পাসওয়ার্ড ভুলে গেছেন? কোনো চিন্তা নেই! আপনার নিবন্ধিত ইমেইলে আমরা ৬ ডিজিটের একটি সুরক্ষিত ভেরিফিকেশন কোড (OTP) পাঠিয়ে দেব।
            </p>

            <div className="space-y-3.5 pt-2">
              {[
                {
                  icon: FiLock,
                  title: "সুরক্ষিত OTP ভেরিফিকেশন",
                  desc: "২ মিনিটের টাইম-লিমিটসহ এনক্রিপ্টেড ৬ ডিজিটের ভেরিফিকেশন কোড।",
                },
                {
                  icon: FiMail,
                  title: "তাৎক্ষণিক ইমেইল ডেলিভারি",
                  desc: "নিবন্ধিত ইমেইলে সরাসরি শিক্ষানোভা শপের অফিশিয়াল ব্র্যান্ডেড OTP।",
                },
                {
                  icon: FiZap,
                  title: "সহজ ৩ ধাপের রিসেট",
                  desc: "ইমেইল দিন → ৬ ডিজিট কোড যাচাই করুন → নতুন পাসওয়ার্ড সেট করুন।",
                },
              ].map((item) => (
                <div key={item.title} className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center text-sky-200 shrink-0 mt-0.5">
                    <item.icon className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-white">{item.title}</h4>
                    <p className="text-xs text-sky-100/75">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-3 gap-3 pt-4 border-t border-white/15">
              {[
                { value: "২ মিনিট", label: "OTP মেয়াদ" },
                { value: "৬ ডিজিট", label: "সিকিউরিটি কোড" },
                { value: "১০০%", label: "নিরাপদ রিসেট" },
              ].map((m) => (
                <div
                  key={m.label}
                  className="p-3 rounded-2xl bg-white/10 border border-white/10 text-center"
                >
                  <p className="text-base font-black text-white">{m.value}</p>
                  <p className="text-[11px] text-sky-200 font-semibold mt-0.5">
                    {m.label}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="relative z-10 flex items-center justify-between text-xs text-sky-200/70 border-t border-white/15 pt-5 mt-6">
            <span suppressHydrationWarning>
              © {new Date().getFullYear()} শিক্ষানোভা শপ (Shikkha Nova Shop)
            </span>
            <Link
              href="/contact-us"
              className="hover:text-white transition-colors font-semibold"
            >
              সাহায্য প্রয়োজন?
            </Link>
          </div>
        </div>

        {/* Right Interactive Step Card */}
        <div className="w-full max-w-md mx-auto lg:w-[460px] lg:shrink-0 flex flex-col justify-center">
          <div className="rounded-3xl bg-white border border-slate-200/90 shadow-[0_18px_42px_rgba(10,30,60,0.08)] overflow-hidden">
            <div className="h-1.5 w-full bg-gradient-to-r from-[#051e36] via-[#0F2C59] to-[#C8102E]" />

            <div className="p-6 sm:p-8">
              {/* Step Indicator */}
              <div className="flex items-center justify-between gap-2 mb-6">
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-extrabold tracking-wide ${stepBadgeColors}`}
                >
                  <FiKey className="w-3 h-3" />
                  {stepTitle}
                </span>

                <div className="flex items-center gap-1.5">
                  {[1, 2, 3].map((n) => (
                    <span
                      key={n}
                      className={`h-2 rounded-full transition-all ${
                        n === step
                          ? `w-6 ${step === 2 ? "bg-[#C8102E]" : step === 3 ? "bg-emerald-600" : "bg-[#0F2C59]"}`
                          : n < step
                            ? "w-2 bg-emerald-500"
                            : "w-2 bg-slate-200"
                      }`}
                    />
                  ))}
                </div>
              </div>

              {error && (
                <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold flex items-start gap-2">
                  <FiAlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {successMessage && (
                <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold flex items-start gap-2">
                  <FiCheckCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{successMessage}</span>
                </div>
              )}

              {/* STEP 1: EMAIL INPUT */}
              {step === 1 && (
                <>
                  <div className="text-center mb-6">
                    <h2 className="text-xl sm:text-2xl font-black text-[#0A1E3C]">
                      পাসওয়ার্ড ভুলে গেছেন?
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-500 mt-1">
                      আপনার নিবন্ধিত ইমেইল লিখুন, আমরা ৬ ডিজিটের OTP কোড পাঠাব।
                    </p>
                  </div>

                  <form onSubmit={handleSendCode} className="space-y-4">
                    <div>
                      <label
                        htmlFor="reset-email"
                        className="block text-xs font-bold text-slate-700 mb-1.5"
                      >
                        নিবন্ধিত ইমেইল ঠিকানা
                      </label>
                      <div className="relative">
                        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
                          <FiMail className="w-4 h-4" />
                        </span>
                        <input
                          id="reset-email"
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="example@gmail.com"
                          className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-300 bg-slate-50/70 text-sm font-semibold text-slate-800 focus:outline-none focus:border-[#0F2C59] focus:ring-2 focus:ring-[#0F2C59]/10 focus:bg-white transition"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-[#051e36] to-[#0F2C59] hover:from-[#092d50] hover:to-[#163E7A] text-white font-bold text-sm shadow-md transition flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                    >
                      <span>
                        {loading
                          ? "কোড পাঠানো হচ্ছে..."
                          : "ভেরিফিকেশন কোড পাঠান"}
                      </span>
                      {!loading && <FiArrowRight className="w-4 h-4" />}
                    </button>
                  </form>
                </>
              )}

              {/* STEP 2: 6-DIGIT OTP VERIFICATION */}
              {step === 2 && (
                <>
                  <div className="text-center mb-5">
                    <h2 className="text-xl sm:text-2xl font-black text-[#0A1E3C]">
                      OTP কোড যাচাই করুন
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-500 mt-1">
                      <span className="font-bold text-[#0F2C59]">{email}</span>{" "}
                      ইমেইলে পাঠানো ৬ ডিজিটের কোডটি লিখুন।
                    </p>
                  </div>

                  <div className="flex justify-center gap-2 sm:gap-2.5 my-5">
                    {digits.map((digit, idx) => (
                      <input
                        key={idx}
                        ref={(el) => {
                          inputsRef.current[idx] = el;
                        }}
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        value={digit}
                        onChange={(e) => handleDigitChange(idx, e.target.value)}
                        onKeyDown={(e) => handleDigitKeyDown(idx, e)}
                        onPaste={(e) => {
                          e.preventDefault();
                          const pasted = e.clipboardData.getData("text");
                          handleDigitChange(idx, pasted);
                        }}
                        className="w-11 h-13 sm:w-12 sm:h-14 text-center text-xl font-black font-mono text-[#0A1E3C] rounded-xl border-2 border-slate-300 bg-slate-50 focus:border-[#C8102E] focus:bg-white focus:ring-2 focus:ring-[#C8102E]/15 outline-none transition"
                      />
                    ))}
                  </div>

                  <button
                    type="button"
                    disabled={loading || fullCode.length !== 6}
                    onClick={() => handleVerifyOtp()}
                    className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-[#C8102E] to-[#9e0b22] hover:opacity-95 text-white font-bold text-sm shadow-md transition flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                  >
                    <span>
                      {loading ? "যাচাই করা হচ্ছে..." : "কোড যাচাই করুন"}
                    </span>
                    {!loading && <FiArrowRight className="w-4 h-4" />}
                  </button>

                  <div className="mt-4 flex items-center justify-between text-xs font-bold">
                    <button
                      type="button"
                      onClick={() => {
                        setStep(1);
                        setError("");
                        setSuccessMessage("");
                      }}
                      className="inline-flex items-center gap-1 text-slate-500 hover:text-[#0F2C59] cursor-pointer"
                    >
                      <FiEdit3 className="w-3.5 h-3.5" />
                      ইমেইল পরিবর্তন
                    </button>

                    <button
                      type="button"
                      disabled={resendCooldown > 0 || resending}
                      onClick={handleResendCode}
                      className="inline-flex items-center gap-1 text-[#0F2C59] hover:text-[#C8102E] disabled:opacity-50 cursor-pointer"
                    >
                      <FiRotateCw
                        className={`w-3.5 h-3.5 ${resending ? "animate-spin" : ""}`}
                      />
                      {resendCooldown > 0
                        ? `পুনরায় পাঠান (${formatTimer(resendCooldown)})`
                        : resending
                          ? "পাঠানো হচ্ছে..."
                          : "কোড পুনরায় পাঠান"}
                    </button>
                  </div>
                </>
              )}

              {/* STEP 3: NEW PASSWORD */}
              {step === 3 && (
                <>
                  <div className="text-center mb-5">
                    <h2 className="text-xl sm:text-2xl font-black text-[#0A1E3C]">
                      নতুন পাসওয়ার্ড সেট করুন
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-500 mt-1">
                      আপনার অ্যাকাউন্টের জন্য একটি শক্তিশালী পাসওয়ার্ড লিখুন।
                    </p>
                  </div>

                  <form onSubmit={handleResetPassword} className="space-y-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        নতুন পাসওয়ার্ড
                      </label>
                      <div className="relative">
                        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                          <FiLock className="w-4 h-4" />
                        </span>
                        <input
                          type={showPassword ? "text" : "password"}
                          required
                          minLength={6}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="কমপক্ষে ৬ অক্ষরের পাসওয়ার্ড"
                          className="w-full pl-10 pr-10 py-3 rounded-xl border border-slate-300 bg-slate-50/70 text-sm font-semibold text-slate-800 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15 focus:bg-white transition"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                        >
                          {showPassword ? <FiEyeOff size={16} /> : <FiEye size={16} />}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        পাসওয়ার্ড নিশ্চিত করুন
                      </label>
                      <div className="relative">
                        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                          <FiLock className="w-4 h-4" />
                        </span>
                        <input
                          type={showConfirmPassword ? "text" : "password"}
                          required
                          minLength={6}
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="পাসওয়ার্ড পুনরায় লিখুন"
                          className="w-full pl-10 pr-10 py-3 rounded-xl border border-slate-300 bg-slate-50/70 text-sm font-semibold text-slate-800 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15 focus:bg-white transition"
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirmPassword((prev) => !prev)}
                          className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                        >
                          {showConfirmPassword ? (
                            <FiEyeOff size={16} />
                          ) : (
                            <FiEye size={16} />
                          )}
                        </button>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:opacity-95 text-white font-bold text-sm shadow-md transition flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                    >
                      <span>
                        {loading
                          ? "আপডেট হচ্ছে..."
                          : "পাসওয়ার্ড আপডেট করুন"}
                      </span>
                      {!loading && <FiCheckCircle className="w-4 h-4" />}
                    </button>
                  </form>
                </>
              )}

              <div className="mt-6 pt-4 border-t border-slate-100 text-center">
                <Link
                  href="/login"
                  className={`inline-flex items-center gap-1.5 text-xs font-bold ${stepTextColor} hover:text-[#C8102E] transition-colors`}
                >
                  <FiArrowLeft className="w-3.5 h-3.5" />
                  লগইন পেজে ফিরে যান
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
