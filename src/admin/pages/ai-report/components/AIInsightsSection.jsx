import React from "react";
import { useTranslation } from "react-i18next";
import { Sparkles, Download, Volume2, Square, Printer, X, FileText, Loader2 } from "lucide-react";
import GlassCard from "./GlassCard";
import { formatDateTime } from "@/admin/utils/banglaFormatter";

const stripMarkdown = (text = "") =>
  String(text)
    .replace(/\*\*(.*?)\*\*/g, "$1")
    .replace(/\*(.*?)\*/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/`([^`]+)`/g, "$1")
    .trim();

const AIInsightsSection = ({
  isLoading,
  isError,
  hasReport,
  paragraphs,
  displayText,
  isTranslating,
  reportLang,
  isSpeaking,
  generatedAt,
  dashboardData,
  showPdfPreview,
  setShowPdfPreview,
  handleTranslate,
  handleSpeak,
  handleStopSpeak,
  handleDownloadReport,
  handlePrintPdf,
}) => {
  const { t, i18n } = useTranslation();
  const currentLang = i18n?.language || "bn";
  const isBn = currentLang.startsWith("bn");
  const overview = dashboardData?.overviewMetrics || {};

  return (
    <div className="grid grid-cols-1">
      <GlassCard className="p-6 sm:p-10 relative overflow-hidden shadow-2xl">
        {/* Decorative background effects */}
        <div className="absolute top-0 right-0 w-[300px] h-[300px] bg-purple-500/10 dark:bg-purple-600/20 rounded-full blur-[100px] -mr-20 -mt-20 pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-[200px] h-[200px] bg-blue-500/10 dark:bg-blue-600/15 rounded-full blur-[80px] -ml-10 -mb-10 pointer-events-none" />

        <div className="relative z-10">
          <div className="flex items-center justify-between gap-3 mb-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-purple-100 dark:bg-purple-900/30 rounded-xl backdrop-blur-md">
                <Sparkles className="w-6 h-6 text-purple-600 dark:text-purple-300" />
              </div>
              <h2 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
                {t("aiReport.aiInsights")}
              </h2>
            </div>
            {isTranslating && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-purple-600 dark:text-purple-300 bg-purple-50 dark:bg-purple-900/30 px-3 py-1.5 rounded-full">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                {isBn ? "অনুবাদ হচ্ছে..." : "Translating..."}
              </span>
            )}
          </div>

          {isLoading && (
            <div className="py-12 text-center text-gray-500 dark:text-gray-400">
              {t("common.loading") || "Loading..."}
            </div>
          )}

          {isError && (
            <div className="py-12 text-center text-rose-500 dark:text-rose-400">
              {t("common.error") || "Failed to load AI report."}
            </div>
          )}

          {!isLoading && !isError && hasReport && (
            <div className="space-y-6">
              <div className="prose dark:prose-invert max-w-none text-gray-700 dark:text-gray-300 space-y-4">
                {paragraphs.length > 0 ? (
                  paragraphs.map((para, idx) => (
                    <p key={idx} className="text-lg leading-relaxed">
                      {stripMarkdown(para)}
                    </p>
                  ))
                ) : (
                  <p className="text-lg leading-relaxed whitespace-pre-wrap">
                    {stripMarkdown(displayText)}
                  </p>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap gap-3 pt-6 border-t border-gray-200 dark:border-white/10">
                <button
                  onClick={() => handleTranslate("bn")}
                  disabled={isTranslating || reportLang === "bn"}
                  className="px-4 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 dark:bg-white/10 dark:hover:bg-white/20 text-gray-900 dark:text-white transition-colors text-sm font-medium disabled:opacity-50 cursor-pointer"
                >
                  {t("aiReport.translateToBengali") || "বাংলায় অনুবাদ করুন"}
                </button>
                <button
                  onClick={() => handleTranslate("en")}
                  disabled={isTranslating || reportLang === "en"}
                  className="px-4 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 dark:bg-white/10 dark:hover:bg-white/20 text-gray-900 dark:text-white transition-colors text-sm font-medium disabled:opacity-50 cursor-pointer"
                >
                  {t("aiReport.translateToEnglish") || "ইংরেজিতে অনুবাদ করুন"}
                </button>
                <button
                  onClick={() => handleTranslate("bn-Latn")}
                  disabled={isTranslating || reportLang === "bn-Latn"}
                  className="px-4 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 dark:bg-white/10 dark:hover:bg-white/20 text-gray-900 dark:text-white transition-colors text-sm font-medium disabled:opacity-50 cursor-pointer"
                >
                  {t("aiReport.translateToMinglish") ||
                    "মিংলিশে অনুবাদ করুন (ইংরেজি অক্ষরে বাংলা)"}
                </button>

                {isSpeaking ? (
                  <button
                    onClick={handleStopSpeak}
                    className="px-4 py-2 rounded-xl bg-rose-500 hover:bg-rose-600 text-white transition-colors text-sm font-medium flex items-center gap-2 cursor-pointer"
                  >
                    <Square className="w-4 h-4" /> {t("aiReport.stopSpeaking")}
                  </button>
                ) : (
                  <>
                    <button
                      onClick={() => handleSpeak("en")}
                      disabled={isTranslating}
                      className="px-4 py-2 rounded-xl bg-purple-500 hover:bg-purple-600 text-white transition-colors text-sm font-medium flex items-center gap-2 disabled:opacity-50 cursor-pointer"
                    >
                      <Volume2 className="w-4 h-4" />{" "}
                      {t("aiReport.listenEnglish") || t("aiReport.listen")}
                    </button>
                    <button
                      onClick={() => handleSpeak("bn")}
                      disabled={isTranslating}
                      className="px-4 py-2 rounded-xl bg-indigo-500 hover:bg-indigo-600 text-white transition-colors text-sm font-medium flex items-center gap-2 disabled:opacity-50 cursor-pointer"
                    >
                      <Volume2 className="w-4 h-4" />{" "}
                      {t("aiReport.listenBengali") || t("aiReport.listen")}
                    </button>
                  </>
                )}

                <button
                  onClick={handleDownloadReport}
                  className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white transition-colors text-sm font-medium flex items-center gap-2 ml-auto cursor-pointer"
                >
                  <Download className="w-4 h-4" /> {t("aiReport.downloadPdf")}
                </button>
              </div>
            </div>
          )}
        </div>
      </GlassCard>

      {/* Beautiful PDF Preview Modal */}
      {showPdfPreview && (
        <div className="fixed inset-0 z-[1000] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white dark:bg-[#161b22] w-full max-w-3xl rounded-3xl shadow-2xl border border-gray-200 dark:border-gray-800 overflow-hidden my-6">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 dark:border-gray-800">
              <div className="flex items-center gap-2.5">
                <FileText className="w-5 h-5 text-indigo-600" />
                <h3 className="font-bold text-gray-900 dark:text-white">
                  {isBn ? "PDF প্রিভিউ — AI দৈনিক রিপোর্ট" : "PDF Preview — AI Daily Report"}
                </h3>
              </div>
              <button
                onClick={() => setShowPdfPreview(false)}
                className="p-1.5 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* A4 Preview Sheet */}
            <div className="p-6 bg-gray-50 dark:bg-[#0d1117] max-h-[70vh] overflow-y-auto">
              <div className="bg-white text-slate-900 rounded-2xl shadow-md border border-gray-200 p-6 sm:p-8 space-y-6">
                <div className="bg-gradient-to-r from-indigo-600 to-violet-600 text-white rounded-2xl p-6">
                  <h4 className="text-xl font-bold">
                    Shikkha Nova Shop — {t("nav.aiDailyReport") || "AI Daily Report"}
                  </h4>
                  <p className="text-xs text-white/85 mt-1">
                    {t("aiReport.generatedAt") || "Generated"}:{" "}
                    {generatedAt
                      ? formatDateTime(generatedAt, currentLang)
                      : formatDateTime(new Date(), currentLang)}
                  </p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                    <p className="text-[11px] text-slate-500 uppercase">
                      {isBn ? "মোট পণ্য" : "Total Products"}
                    </p>
                    <p className="text-lg font-bold text-slate-900 mt-0.5">
                      {overview.totalProducts ?? 0}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                    <p className="text-[11px] text-slate-500 uppercase">
                      {isBn ? "মোট অর্ডার" : "Total Orders"}
                    </p>
                    <p className="text-lg font-bold text-slate-900 mt-0.5">
                      {overview.totalSales ?? 0}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                    <p className="text-[11px] text-slate-500 uppercase">
                      {isBn ? "মোট আয়" : "Total Revenue"}
                    </p>
                    <p className="text-lg font-bold text-slate-900 mt-0.5">
                      ৳{Number(overview.totalRevenue ?? 0).toLocaleString()}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                    <p className="text-[11px] text-slate-500 uppercase">
                      {isBn ? "মোট ক্রেতা" : "Customers"}
                    </p>
                    <p className="text-lg font-bold text-slate-900 mt-0.5">
                      {overview.totalStoreViews ?? 0}
                    </p>
                  </div>
                </div>

                <div className="space-y-3 border-t border-slate-100 pt-4">
                  <h5 className="text-sm font-bold text-indigo-600 uppercase tracking-wider">
                    {t("aiReport.aiInsights") || "AI Insights"}
                  </h5>
                  {paragraphs.map((para, idx) => (
                    <p key={idx} className="text-sm leading-relaxed text-slate-700">
                      {stripMarkdown(para)}
                    </p>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 px-6 py-4 border-t border-gray-100 dark:border-gray-800 bg-white dark:bg-[#161b22]">
              <button
                onClick={() => setShowPdfPreview(false)}
                className="px-4 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 text-sm font-medium cursor-pointer"
              >
                {t("common.close") || (isBn ? "বন্ধ করুন" : "Close")}
              </button>
              <button
                onClick={handlePrintPdf}
                className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-sm font-semibold flex items-center gap-2 shadow-sm cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                {isBn ? "PDF সেভ / প্রিন্ট করুন" : "Save / Print PDF"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AIInsightsSection;
