'use client';

import { useLanguage } from "@/context/LanguageContext";

interface ReturnPoliciesProps {
  content?: string;
}

const ReturnPolicies = ({ content }: ReturnPoliciesProps) => {
  const { dict } = useLanguage();

  if (!content) {
    return (
      <div className="text-gray-600 text-sm">
        {dict.productDetails?.noReturnPolicy || "রিটার্ন নীতিমালা সংক্রান্ত তথ্য এখনই উপলব্ধ নয়।"}
      </div>
    );
  }

  return (
    <div className="prose max-w-none prose-sm sm:prose-base">
      <div dangerouslySetInnerHTML={{ __html: content }} />
    </div>
  );
};

export default ReturnPolicies;

