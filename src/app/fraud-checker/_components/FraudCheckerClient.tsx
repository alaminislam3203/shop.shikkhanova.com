"use client";

import { useEffect, useState } from "react";
import { FiPhone, FiInfo, FiCheckCircle } from "react-icons/fi";
import { IoShieldCheckmark } from "react-icons/io5";
import { useLanguage } from "@/context/LanguageContext";

interface ProviderStats {
  total_deliveries?: number;
  total?: number;
  success?: number;
  returned?: number;
}

interface PhoneInfoSafe {
  original?: string;
  number?: string;
  operator?: string;
  operator_name?: string;
  e164?: string;
  international?: string;
  [key: string]: unknown;
}

interface FraudCheckerResult {
  phone_info?: PhoneInfoSafe;
  phone?: PhoneInfoSafe;
  summary?: Record<string, unknown>;
  providers?: Record<string, ProviderStats | undefined>;
  [key: string]: unknown;
}

function toStr(value: unknown): string {
  if (value == null) return "";
  if (typeof value === "string") return value;
  if (typeof value === "number") return String(value);
  return String(value);
}

const FraudCheckerClient = () => {
  const { dict } = useLanguage();
  const fc = dict?.fraudChecker;

  const [mobile, setMobile] = useState("");
  const [status, setStatus] = useState<"idle" | "error" | "success">("idle");
  const [message, setMessage] = useState("");
  const [phoneToCheck, setPhoneToCheck] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<FraudCheckerResult | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const isValid = /^01\d{9}$/.test(mobile.trim());
    if (!isValid) {
      setStatus("error");
      setMessage(fc?.errorInvalidPhone ?? "সঠিক বাংলাদেশি মোবাইল নম্বর লিখুন (যেমন: 01712592519)");
      return;
    }
    setPhoneToCheck(mobile.trim());
    setStatus("idle");
    setMessage("");
  };

  useEffect(() => {
    const checkFraud = async () => {
      if (!phoneToCheck) { setLoading(false); return; }
      setLoading(true);
      setResult(null);
      try {
        const response = await fetch(
          `https://fraudchecker.link/free-fraud-checker-bd/api/search.php?phone=${encodeURIComponent(phoneToCheck)}`,
        );
        const data = await response.json();
        if (data?.success && data?.data) {
          setResult(data.data);
          setStatus("success");
          setMessage(fc?.errorSuccessMsg ?? "ফ্রড চেক সফলভাবে সম্পন্ন হয়েছে।");
        } else {
          setStatus("error");
          setMessage(fc?.errorNoData ?? "কোনো ডেটা পাওয়া যায়নি।");
        }
      } catch {
        setStatus("error");
        setMessage(fc?.errorFetchFailed ?? "ফ্রড স্ট্যাটাস চেক করা যায়নি, পরে আবার চেষ্টা করুন।");
      } finally {
        setLoading(false);
      }
    };
    checkFraud();
  }, [phoneToCheck, fc]);

  const phoneInfo = result?.phone_info || result?.phone || null;
  const summary = result?.summary ?? result ?? null;
  const totalOrders = Number((summary as Record<string, unknown> | null)?.total_orders ?? (summary as Record<string, unknown> | null)?.totalOrders ?? (summary as Record<string, unknown> | null)?.total ?? 0);
  const successfulOrders = Number((summary as Record<string, unknown> | null)?.successful_orders ?? (summary as Record<string, unknown> | null)?.successOrders ?? (summary as Record<string, unknown> | null)?.success ?? 0);
  const returnedOrders = Number((summary as Record<string, unknown> | null)?.returned_orders ?? (summary as Record<string, unknown> | null)?.returnOrders ?? (summary as Record<string, unknown> | null)?.returned ?? 0);
  const successRate = totalOrders > 0 ? Math.round((successfulOrders / totalOrders) * 100) : 0;

  const providers = (result?.providers ?? result ?? {}) as Record<string, ProviderStats | undefined>;
  const pathao = providers?.pathao || providers?.Pathao || null;
  const steadfast = providers?.steadfast || providers?.Steadfast || null;
  const redx = providers?.redx || providers?.Redx || providers?.RedX || null;

  const pathaoTotal = pathao?.total_deliveries ?? pathao?.total ?? 0;
  const pathaoSuccess = pathao?.success ?? 0;
  const pathaoReturned = pathao?.returned ?? 0;
  const steadfastTotal = steadfast?.total_deliveries ?? steadfast?.total ?? 0;
  const steadfastSuccess = steadfast?.success ?? 0;
  const steadfastReturned = steadfast?.returned ?? 0;
  const redxTotal = redx?.total_deliveries ?? redx?.total ?? 0;
  const redxSuccess = redx?.success ?? 0;
  const redxReturned = redx?.returned ?? 0;

  return (
    <div className="min-h-screen bg-white py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex flex-col items-center text-center space-y-4">
          <div className="h-16 w-16 rounded-3xl bg-black flex items-center justify-center text-white text-3xl shadow-lg shadow-gray-300/50">
            <IoShieldCheckmark />
          </div>
          <div>
            <h1 className="text-3xl sm:text-4xl font-bold text-gray-900">{fc?.heading}</h1>
            <p className="mt-2 text-sm sm:text-base text-gray-600 max-w-2xl">{fc?.description}</p>
          </div>
        </div>

        {/* Form */}
        <div className="bg-white rounded-2xl shadow-premium border border-slate-200/80 p-5 sm:p-6 space-y-4">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-800">{fc?.mobileLabel}</label>
              <div className="flex items-center gap-3 px-3 py-3 rounded-full border border-slate-200 bg-[#F4F6F9] focus-within:border-[#0d6efd] focus-within:bg-white transition-all">
                <FiPhone className="text-[#0F2C59] text-xl" />
                <input
                  type="tel"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  placeholder="01XXXXXXXXX"
                  className="flex-1 bg-transparent outline-none text-sm sm:text-base text-slate-900 placeholder:text-slate-400"
                />
              </div>
            </div>
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center px-6 py-3 rounded-full text-sm sm:text-base font-semibold text-white bg-[#0F2C59] hover:bg-[#0A1E3C] shadow-brand transition-all duration-150"
            >
              {fc?.checkBtn}
            </button>
          </form>

          {status !== "idle" && (
            <div className={`mt-4 rounded-xl px-4 py-3 text-sm flex items-start gap-2 ${status === "success" ? "bg-gray-100 text-gray-700 border border-gray-300" : "bg-gray-100 text-gray-600 border border-gray-300"}`}>
              <span className="mt-0.5">
                {status === "success" ? <FiCheckCircle className="text-gray-600" /> : <FiInfo className="text-gray-600" />}
              </span>
              <p>{message}</p>
            </div>
          )}

          {loading && (
            <div className="mt-3 text-sm text-slate-600">{fc?.loadingText}</div>
          )}

          {result && (
            <div className="mt-6 space-y-5">
              {/* Phone Info */}
              <div className="rounded-2xl border border-slate-100 bg-gradient-to-r from-slate-50 via-white to-slate-50 px-4 py-4 sm:px-6 sm:py-5">
                <h2 className="text-sm font-semibold text-slate-900 mb-3">{fc?.phoneInfoTitle}</h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 text-sm">
                  <div className="rounded-xl bg-white border border-slate-100 px-4 py-3">
                    <p className="text-xs text-slate-500 mb-1">{fc?.customerPhone}</p>
                    <p className="text-sm font-semibold text-slate-900 break-words">
                      {phoneInfo?.original ?? phoneInfo?.number ?? phoneToCheck}
                    </p>
                  </div>
                  <div className="rounded-xl bg-white border border-slate-100 px-4 py-3">
                    <p className="text-xs text-slate-500 mb-1">{fc?.operator}</p>
                    <p className="text-sm font-semibold text-gray-700">
                      {phoneInfo?.operator ?? phoneInfo?.operator_name ?? fc?.unknown}
                    </p>
                  </div>
                  <div className="rounded-xl bg-white border border-slate-100 px-4 py-3">
                    <p className="text-xs text-slate-500 mb-1">{fc?.internationalNumber}</p>
                    <p className="text-sm font-semibold text-gray-700 break-words">
                      {phoneInfo?.e164 ?? phoneInfo?.international ?? ""}
                    </p>
                  </div>
                </div>
              </div>

              {/* Risk Assessment */}
              <div className="rounded-2xl border border-slate-100 bg-gradient-to-r from-slate-50 via-white to-slate-50 px-4 py-4 sm:px-6 sm:py-5">
                <div className="flex items-center justify-between gap-3 mb-4">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900">{fc?.riskTitle}</h2>
                    <p className="text-xs text-slate-500">{fc?.riskSubtitle}</p>
                  </div>
                  <span className="inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-700">
                    {fc?.totalOrders} {totalOrders}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 text-sm">
                  <div className="rounded-xl bg-white border border-slate-100 px-4 py-3">
                    <p className="text-xs text-slate-500 mb-1">{fc?.successfulDeliveries}</p>
                    <p className="text-xl font-bold text-gray-700">{successfulOrders}</p>
                  </div>
                  <div className="rounded-xl bg-white border border-slate-100 px-4 py-3">
                    <p className="text-xs text-slate-500 mb-1">{fc?.returnedOrders}</p>
                    <p className="text-xl font-bold text-gray-700">{returnedOrders}</p>
                  </div>
                  <div className="rounded-xl bg-white border border-slate-100 px-4 py-3">
                    <p className="text-xs text-slate-500 mb-1">{fc?.overallSuccessRate}</p>
                    <p className="text-xl font-bold text-gray-700">{successRate}%</p>
                  </div>
                </div>
                <div className="mt-4">
                  <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div className="h-full rounded-full bg-gray-300" style={{ width: `${successRate}%` }} />
                  </div>
                </div>
              </div>

              {/* Courier Providers */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Pathao */}
                <div className="rounded-2xl border border-gray-200 bg-gray-50 px-4 py-4 sm:px-5 sm:py-5">
                  <h3 className="text-sm font-semibold text-slate-900 mb-2">Pathao</h3>
                  <p className="text-xs text-gray-700 mb-3">{fc?.courierReport}</p>
                  <p className="text-xs text-slate-600 mb-1">{fc?.totalDeliveries} <span className="text-gray-700 font-semibold">{pathaoTotal}</span></p>
                  <p className="text-xs text-slate-600 mb-1">{fc?.success} <span className="text-gray-700 font-semibold">{pathaoSuccess}</span></p>
                  <p className="text-xs text-slate-600 mb-1">{fc?.returned} <span className="text-gray-600 font-semibold">{pathaoReturned}</span></p>
                </div>

                {/* Steadfast */}
                <div className="rounded-2xl border border-gray-200 bg-gray-50 px-4 py-4 sm:px-5 sm:py-5">
                  <h3 className="text-sm font-semibold text-slate-900 mb-2">Steadfast</h3>
                  {steadfast ? (
                    <>
                      <p className="text-xs text-gray-700 mb-3">{fc?.courierReport}</p>
                      <p className="text-xs text-slate-600 mb-1">{fc?.totalDeliveries} <span className="text-gray-700 font-semibold">{steadfastTotal}</span></p>
                      <p className="text-xs text-slate-600 mb-1">{fc?.success} <span className="text-gray-700 font-semibold">{steadfastSuccess}</span></p>
                      <p className="text-xs text-slate-600 mb-1">{fc?.returned} <span className="text-gray-600 font-semibold">{steadfastReturned}</span></p>
                    </>
                  ) : (
                    <p className="text-xs text-gray-700">{fc?.noApiData}</p>
                  )}
                </div>

                {/* RedX */}
                <div className="rounded-2xl border border-gray-200 bg-gray-50 px-4 py-4 sm:px-5 sm:py-5">
                  <h3 className="text-sm font-semibold text-slate-900 mb-2">RedX</h3>
                  {redx ? (
                    <>
                      <p className="text-xs text-rose-700 mb-3">{fc?.courierReport}</p>
                      <p className="text-xs text-slate-600 mb-1">{fc?.totalDeliveries} <span className="text-rose-700 font-semibold">{redxTotal}</span></p>
                      <p className="text-xs text-slate-600 mb-1">{fc?.success} <span className="text-gray-700 font-semibold">{redxSuccess}</span></p>
                      <p className="text-xs text-slate-600 mb-1">{fc?.returned} <span className="text-gray-600 font-semibold">{redxReturned}</span></p>
                    </>
                  ) : (
                    <p className="text-xs text-rose-700">{fc?.noDeliveryHistory}</p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* How to use */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2 text-violet-600">
              <FiInfo />
              <span className="text-sm font-semibold tracking-wide">{fc?.howToUseTitle}</span>
            </div>
            <div className="space-y-3">
              {[fc?.howToUse1, fc?.howToUse2, fc?.howToUse3].map((tip, i) => (
                <div key={i} className="flex items-center gap-3 px-3 py-3 rounded-xl bg-slate-50 border border-slate-100">
                  <div className="h-7 w-7 rounded-full bg-violet-100 flex items-center justify-center text-violet-600">
                    <FiCheckCircle />
                  </div>
                  <p className="text-sm text-slate-800">{tip}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FraudCheckerClient;

