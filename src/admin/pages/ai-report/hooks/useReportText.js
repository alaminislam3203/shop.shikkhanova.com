import { useState, useRef, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useTranslateReportMutation } from "@/admin/features/dashboard/dashboardApiSlice";
import { getApiUrl } from "@/lib/api-config";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import toast from "react-hot-toast";
import { formatDateTime } from "@/admin/utils/banglaFormatter";

const splitTtsChunks = (text = "", maxLen = 160) => {
  const sentences = text
    .split(/(?<=[।.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const chunks = [];
  for (const sentence of sentences) {
    if (sentence.length <= maxLen) {
      chunks.push(sentence);
    } else {
      const words = sentence.split(/\s+/);
      let current = "";
      for (const w of words) {
        if ((current + " " + w).trim().length > maxLen) {
          if (current) chunks.push(current.trim());
          current = w;
        } else {
          current = (current + " " + w).trim();
        }
      }
      if (current) chunks.push(current.trim());
    }
  }
  return chunks;
};

const stripMarkdown = (text = "") =>
  String(text)
    .replace(/\*\*(.*?)\*\*/g, "$1")
    .replace(/\*(.*?)\*/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/`([^`]+)`/g, "$1")
    .trim();

const getAvailableVoices = () =>
  new Promise((resolve) => {
    if (typeof window === "undefined" || !window.speechSynthesis) {
      resolve([]);
      return;
    }
    const existing = window.speechSynthesis.getVoices();
    if (existing && existing.length > 0) {
      resolve(existing);
      return;
    }
    let resolved = false;
    const done = () => {
      if (!resolved) {
        resolved = true;
        resolve(window.speechSynthesis.getVoices() || []);
      }
    };
    window.speechSynthesis.addEventListener("voiceschanged", done, { once: true });
    setTimeout(done, 500);
  });

export function useReportText(data, currentLang, dashboardData = null) {
  const { t } = useTranslation();
  const [reportLang, setReportLang] = useState("original");
  const [translatedText, setTranslatedText] = useState(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [showPdfPreview, setShowPdfPreview] = useState(false);
  const speechSynthRef = useRef(null);
  const audioRef = useRef(null);
  const isUserStoppedRef = useRef(false);

  const [translateReport, { isLoading: isTranslating }] =
    useTranslateReportMutation();

  const reportText = data?.report ?? (typeof data === "string" ? data : null);
  const generatedAt = data?.generatedAt;
  const hasReport = Boolean(reportText && reportText.trim().length > 0);

  const displayText =
    reportLang === "original" ? reportText : (translatedText ?? reportText);

  const paragraphs = displayText
    ? displayText
        .trim()
        .split(/\n\n+/)
        .filter((p) => p.trim())
    : [];

  const getTextForLang = (targetLang) => {
    if (targetLang === "en") {
      if (reportLang === "en") return translatedText ?? reportText;
      if (reportLang === "original" && reportText && !/[\u0980-\u09FF]/.test(reportText)) {
        return reportText;
      }
      return null;
    }
    if (targetLang === "bn") {
      if (reportLang === "bn") return translatedText ?? reportText;
      if (reportLang === "original" && reportText && /[\u0980-\u09FF]/.test(reportText)) {
        return reportText;
      }
      return null;
    }
    return null;
  };

  const handleTranslate = async (targetLang) => {
    if (!reportText?.trim()) return;
    try {
      const res = await translateReport({
        text: reportText,
        targetLang,
      }).unwrap();
      setTranslatedText(res?.translatedText ?? reportText);
      setReportLang(targetLang);
      toast.success(
        {
          bn: t("aiReport.translatedToBengali") || "বাংলায় অনুবাদ সম্পন্ন হয়েছে",
          "bn-Latn": t("aiReport.translatedToMinglish") || "মিংলিশে অনুবাদ সম্পন্ন হয়েছে",
          en: t("aiReport.translatedToEnglish") || "Translated to English",
        }[targetLang],
      );
    } catch (err) {
      toast.error(t("aiReport.translateFailed") || "Translation failed");
    }
  };

  const handleSpeak = async (targetLang) => {
    if (!reportText?.trim()) return;

    let textToSpeak = getTextForLang(targetLang);
    if (!textToSpeak) {
      try {
        const res = await translateReport({
          text: reportText,
          targetLang,
        }).unwrap();
        textToSpeak = res?.translatedText ?? reportText;
        setTranslatedText(textToSpeak);
        setReportLang(targetLang);
      } catch (err) {
        toast.error(t("aiReport.translateFailed") || "Translation failed");
        return;
      }
    }

    const cleanSpeechText = stripMarkdown(textToSpeak);
    const chunks = splitTtsChunks(cleanSpeechText, 160);
    if (chunks.length === 0) return;

    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    isUserStoppedRef.current = false;

    const speakWithBrowserFallback = async () => {
      if (typeof window === "undefined" || !window.speechSynthesis) {
        setIsSpeaking(false);
        toast.error(
          t("aiReport.speakNotSupported") ||
            "Text-to-speech is not supported in your browser.",
        );
        return;
      }
      const voices = await getAvailableVoices();
      const matchedVoice =
        targetLang === "bn"
          ? voices.find((v) => v.lang?.toLowerCase().startsWith("bn-bd")) ||
            voices.find((v) => v.lang?.toLowerCase().startsWith("bn")) ||
            voices.find((v) => /bengali|bangla|বাংলা/i.test(v.name || ""))
          : voices.find((v) => v.lang?.toLowerCase().startsWith("en-us")) ||
            voices.find((v) => v.lang?.toLowerCase().startsWith("en-gb")) ||
            voices.find((v) => v.lang?.toLowerCase().startsWith("en"));

      const speakChunk = (idx) => {
        if (isUserStoppedRef.current || idx >= chunks.length) {
          setIsSpeaking(false);
          isUserStoppedRef.current = false;
          return;
        }
        const utterance = new SpeechSynthesisUtterance(chunks[idx]);
        if (matchedVoice) {
          utterance.voice = matchedVoice;
          utterance.lang = matchedVoice.lang;
        } else {
          utterance.lang = targetLang === "bn" ? "bn-BD" : "en-US";
        }
        utterance.rate = 0.95;
        utterance.onend = () => speakChunk(idx + 1);
        utterance.onerror = () => {
          setIsSpeaking(false);
          isUserStoppedRef.current = false;
        };
        speechSynthRef.current = utterance;
        window.speechSynthesis.speak(utterance);
      };
      speakChunk(0);
    };

    const playAudioChunk = (idx) => {
      if (isUserStoppedRef.current || idx >= chunks.length) {
        setIsSpeaking(false);
        audioRef.current = null;
        isUserStoppedRef.current = false;
        return;
      }
      const ttsSrc = getApiUrl(
        `/dashboard/tts?lang=${targetLang === "bn" ? "bn" : "en"}&text=${encodeURIComponent(chunks[idx])}`,
      );
      const audio = new Audio(ttsSrc);
      audioRef.current = audio;
      audio.onended = () => playAudioChunk(idx + 1);
      audio.onerror = () => {
        audioRef.current = null;
        speakWithBrowserFallback();
      };
      audio.play().catch(() => {
        audioRef.current = null;
        speakWithBrowserFallback();
      });
    };

    setIsSpeaking(true);
    toast.success(
      targetLang === "bn"
        ? t("aiReport.listeningBengali") || "বাংলায় শোনানো হচ্ছে"
        : t("aiReport.listeningEnglish") || "Listening in English",
    );
    playAudioChunk(0);
  };

  const handleStopSpeak = () => {
    isUserStoppedRef.current = true;
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
    toast.success(t("aiReport.speakStopped") || "Stopped speaking");
  };

  useEffect(() => {
    return () => {
      isUserStoppedRef.current = true;
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      if (typeof window !== "undefined" && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const handleDownloadReport = () => {
    if (!displayText) return;
    setShowPdfPreview(true);
  };

  const handlePrintPdf = () => {
    if (!displayText || typeof window === "undefined") return;
    const overview = dashboardData?.overviewMetrics || {};
    const generatedDate = generatedAt
      ? formatDateTime(generatedAt, currentLang)
      : formatDateTime(new Date(), currentLang);

    const paragraphsHtml = paragraphs
      .map(
        (p) =>
          `<p style="margin:0 0 12px 0;line-height:1.75;font-size:14px;color:#1e293b;">${stripMarkdown(p)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")}</p>`,
      )
      .join("");

    const printWin = window.open("", "_blank", "width=900,height=700");
    if (!printWin) {
      toast.error("Please allow popups to export PDF");
      return;
    }

    printWin.document.write(`<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Shikkha Nova Shop - AI Daily Report</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link href="https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;600;700&family=Inter:wght@400;600;700&display=swap" rel="stylesheet">
  <style>
    @page { size: A4; margin: 16mm; }
    body { font-family: 'Hind Siliguri', 'Inter', system-ui, sans-serif; color: #0f172a; margin: 0; padding: 24px; background: #fff; }
    .header { background: linear-gradient(135deg, #4f46e5, #7c3aed); color: #fff; padding: 24px 28px; border-radius: 16px; margin-bottom: 20px; }
    .header h1 { margin: 0; font-size: 22px; font-weight: 700; }
    .header p { margin: 6px 0 0; font-size: 12px; opacity: 0.9; }
    .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 22px; }
    .kpi { border: 1px solid #e2e8f0; border-radius: 12px; padding: 12px 14px; background: #f8fafc; }
    .kpi .label { font-size: 11px; color: #64748b; text-transform: uppercase; letter-spacing: 0.04em; }
    .kpi .val { font-size: 18px; font-weight: 700; color: #0f172a; margin-top: 4px; }
    .card { border: 1px solid #e2e8f0; border-radius: 16px; padding: 22px 24px; background: #fff; }
    .card h2 { margin: 0 0 14px; font-size: 16px; color: #4f46e5; border-bottom: 1px solid #f1f5f9; padding-bottom: 8px; }
    .footer { margin-top: 24px; text-align: center; font-size: 11px; color: #94a3b8; }
  </style>
</head>
<body>
  <div class="header">
    <h1>Shikkha Nova Shop — AI Business Report</h1>
    <p>Generated: ${generatedDate}</p>
  </div>
  <div class="kpis">
    <div class="kpi"><div class="label">Total Products</div><div class="val">${overview.totalProducts ?? 0}</div></div>
    <div class="kpi"><div class="label">Total Orders</div><div class="val">${overview.totalSales ?? 0}</div></div>
    <div class="kpi"><div class="label">Total Revenue</div><div class="val">৳${Number(overview.totalRevenue ?? 0).toLocaleString()}</div></div>
    <div class="kpi"><div class="label">Customers</div><div class="val">${overview.totalStoreViews ?? 0}</div></div>
  </div>
  <div class="card">
    <h2>AI Insights &amp; Recommendations</h2>
    ${paragraphsHtml}
  </div>
  <div class="footer">Shikkha Nova Shop • Automated Executive Analytics</div>
  <script>
    window.onload = function() { setTimeout(function() { window.print(); }, 400); };
  </script>
</body>
</html>`);
    printWin.document.close();
  };

  const handleDirectJsPdf = () => {
    if (!displayText) return;
    try {
      const doc = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
      });
      const pageWidth = doc.internal.pageSize.getWidth();
      const margin = 16;
      const maxWidth = pageWidth - margin * 2;
      const overview = dashboardData?.overviewMetrics || {};

      doc.setFillColor(79, 70, 229);
      doc.roundedRect(margin, 14, maxWidth, 24, 3, 3, "F");
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(16);
      doc.setFont("helvetica", "bold");
      doc.text("Shikkha Nova Shop - AI Daily Report", margin + 6, 25);

      const generatedDate = generatedAt
        ? formatDateTime(generatedAt, "en")
        : formatDateTime(new Date(), "en");
      doc.setFontSize(9);
      doc.setFont("helvetica", "normal");
      doc.text(`Generated: ${generatedDate}`, margin + 6, 33);

      autoTable(doc, {
        startY: 44,
        margin: { left: margin, right: margin },
        head: [["Total Products", "Total Orders", "Total Revenue", "Customers"]],
        body: [
          [
            String(overview.totalProducts ?? 0),
            String(overview.totalSales ?? 0),
            `BDT ${Number(overview.totalRevenue ?? 0).toLocaleString()}`,
            String(overview.totalStoreViews ?? 0),
          ],
        ],
        theme: "grid",
        headStyles: { fillColor: [79, 70, 229] },
      });

      const startY = (doc.lastAutoTable?.finalY || 64) + 10;
      doc.setFontSize(11);
      doc.setTextColor(30, 41, 59);
      const clean = stripMarkdown(displayText);
      const lines = doc.splitTextToSize(clean, maxWidth);
      let y = startY;
      lines.forEach((line) => {
        if (y > 275) {
          doc.addPage();
          y = 20;
        }
        doc.text(line, margin, y);
        y += 6.5;
      });

      const dateStr = new Date().toISOString().split("T")[0];
      doc.save(`AI_Report_${dateStr}.pdf`);
      toast.success(t("aiReport.downloadSuccess") || "Report downloaded");
    } catch (err) {
      console.error(err);
      toast.error(t("aiReport.downloadFailed") || "Download failed");
    }
  };

  return {
    displayText,
    paragraphs,
    hasReport,
    reportLang,
    isTranslating,
    isSpeaking,
    generatedAt,
    showPdfPreview,
    setShowPdfPreview,
    handleTranslate,
    handleSpeak,
    handleStopSpeak,
    handleDownloadReport,
    handlePrintPdf,
    handleDirectJsPdf,
  };
}
