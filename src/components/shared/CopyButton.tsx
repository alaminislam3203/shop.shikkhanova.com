"use client";

import { useState } from "react";
import { FiCopy } from "react-icons/fi";
import toast from "react-hot-toast";
import { useLanguage } from "@/context/LanguageContext";

interface CopyButtonProps {
  text: string;
  label?: string;
  className?: string;
  size?: number;
}

export default function CopyButton({
  text,
  label,
  className = "",
  size = 16,
}: CopyButtonProps) {
  const { lang } = useLanguage();
  const [copied, setCopied] = useState(false);

  const isBn = lang === "bn";
  const displayLabel = label || (isBn ? "কপি করুন" : "Copy");
  const copiedLabel = isBn ? "কপি হয়েছে" : "Copied";
  const successToast = isBn ? "ট্র্যাকিং আইডি কপি হয়েছে" : "Tracking ID copied";
  const errorToast = isBn ? "কপি করা যায়নি" : "Failed to copy";

  const handleCopy = async () => {
    if (!text?.trim()) return;
    try {
      await navigator.clipboard.writeText(text.trim());
      setCopied(true);
      toast.success(successToast);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error(errorToast);
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      title={displayLabel}
      className={`inline-flex items-center gap-1.5 rounded-full border border-gray-300 bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-700 hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-gray-300 disabled:opacity-60 transition-colors ${className}`}
    >
      <FiCopy size={size} className={copied ? "text-black" : ""} />
      <span>{copied ? copiedLabel : displayLabel}</span>
    </button>
  );
}

