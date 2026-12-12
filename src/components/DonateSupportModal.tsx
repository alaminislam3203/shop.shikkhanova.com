'use client';

import { useState } from 'react';
import { Heart, Copy, CheckCircle2, X, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';
import { useLanguage } from '@/context/LanguageContext';

interface DonateSupportModalProps {
  open: boolean;
  onClose: () => void;
  bookTitle?: string;
  supportPhone?: string;
}

const PRESET_AMOUNTS = [20, 50, 100, 200, 500];

export default function DonateSupportModal({
  open,
  onClose,
  bookTitle,
  supportPhone = '01712592519',
}: DonateSupportModalProps) {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';
  const [amount, setAmount] = useState<number>(50);
  const [customAmount, setCustomAmount] = useState('');
  const [method, setMethod] = useState<'bkash' | 'nagad' | 'rocket'>('bkash');
  const [trxId, setTrxId] = useState('');
  const [submitted, setSubmitted] = useState(false);

  if (!open) return null;

  const finalAmount = customAmount ? Number(customAmount) || amount : amount;

  const handleCopyNumber = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(supportPhone);
      toast.success(
        isBn ? `নম্বর কপি হয়েছে: ${supportPhone}` : `Copied: ${supportPhone}`,
      );
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    toast.success(
      isBn
        ? 'আপনার অনুদান ও ভালোবাসার জন্য অসংখ্য ধন্যবাদ!'
        : 'Thank you so much for supporting the free library!',
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-[#0F2C59] text-white px-6 py-5 flex items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold bg-white/15 px-2.5 py-1 rounded-full mb-2">
              <Heart className="w-3.5 h-3.5 text-rose-300 fill-rose-300" />
              {isBn ? 'ফ্রি ই-বুক লাইব্রেরি সহায়তা' : 'Support Free E-Book Library'}
            </div>
            <h3 className="text-lg font-bold leading-snug">
              {isBn
                ? 'শিক্ষানোভা ফ্রি লাইব্রেরিতে অনুদান দিন'
                : 'Donate to Shikkha Nova Free Library'}
            </h3>
            {bookTitle && (
              <p className="text-xs text-white/80 mt-1 line-clamp-1">
                {bookTitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/15 transition-colors"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6">
          {submitted ? (
            <div className="text-center py-6 space-y-3">
              <div className="w-14 h-14 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h4 className="text-lg font-bold text-slate-900">
                {isBn ? 'অসংখ্য ধন্যবাদ!' : 'Thank You!'}
              </h4>
              <p className="text-sm text-slate-600">
                {isBn
                  ? `আপনার ৳${finalAmount} অনুদান আমাদের ফ্রি শিক্ষামূলক লাইব্রেরি সবার জন্য উন্মুক্ত রাখতে সাহায্য করবে।`
                  : `Your ৳${finalAmount} contribution helps keep free educational books accessible to all students.`}
              </p>
              <button
                type="button"
                onClick={() => {
                  setSubmitted(false);
                  setTrxId('');
                  onClose();
                }}
                className="mt-2 px-5 py-2.5 rounded-xl bg-[#0F2C59] text-white text-sm font-semibold hover:opacity-95"
              >
                {isBn ? 'বন্ধ করুন' : 'Close'}
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <p className="text-xs text-slate-600 leading-relaxed flex items-start gap-2 bg-slate-50 p-3 rounded-xl border border-slate-200">
                <Sparkles className="w-4 h-4 text-[#0d6efd] shrink-0 mt-0.5" />
                <span>
                  {isBn
                    ? 'সকল বই সবার জন্য সম্পূর্ণ ফ্রি। লাইব্রেরি সার্ভার ও নতুন বই যুক্ত করার কাজে সহায়তা করতে চাইলে নিচের যেকোনো পরিমাণ অনুদান দিতে পারেন।'
                    : 'All books here are 100% free. Your voluntary support helps us maintain servers and add more study resources.'}
                </span>
              </p>

              {/* Amount Selection */}
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-2">
                  {isBn ? 'অনুদানের পরিমাণ (BDT)' : 'Select Amount (BDT)'}
                </label>
                <div className="grid grid-cols-5 gap-2 mb-2">
                  {PRESET_AMOUNTS.map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => {
                        setAmount(val);
                        setCustomAmount('');
                      }}
                      className={`py-2 rounded-lg text-xs font-bold border transition-all ${
                        !customAmount && amount === val
                          ? 'bg-[#0F2C59] text-white border-[#0F2C59]'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-[#0F2C59]'
                      }`}
                    >
                      ৳{val}
                    </button>
                  ))}
                </div>
                <input
                  type="number"
                  min={10}
                  value={customAmount}
                  onChange={(e) => setCustomAmount(e.target.value)}
                  placeholder={
                    isBn
                      ? 'অথবা নিজের পছন্দের পরিমাণ লিখুন (৳)'
                      : 'Or enter custom amount (BDT)'
                  }
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2C59]/20"
                />
              </div>

              {/* Payment Method */}
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-2">
                  {isBn ? 'পেমেন্ট মাধ্যম (Send Money)' : 'Payment Method'}
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'bkash', label: 'bKash / বিকাশ' },
                    { id: 'nagad', label: 'Nagad / নগদ' },
                    { id: 'rocket', label: 'Rocket / রকেট' },
                  ].map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setMethod(m.id as any)}
                      className={`py-2 px-2 rounded-lg text-xs font-semibold border transition-all ${
                        method === m.id
                          ? 'bg-rose-50 text-[#C8102E] border-[#C8102E]'
                          : 'bg-white text-slate-600 border-slate-200'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Number Copy Box */}
              <div className="flex items-center justify-between bg-slate-100 rounded-xl px-4 py-3">
                <div>
                  <p className="text-[11px] text-slate-500">
                    {isBn ? 'পার্সোনাল নম্বর (Send Money)' : 'Personal Number (Send Money)'}
                  </p>
                  <p className="text-base font-bold text-slate-900 tracking-wide">
                    {supportPhone}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleCopyNumber}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Copy className="w-3.5 h-3.5" />
                  {isBn ? 'কপি' : 'Copy'}
                </button>
              </div>

              <input
                type="text"
                value={trxId}
                onChange={(e) => setTrxId(e.target.value)}
                placeholder={
                  isBn
                    ? 'ট্রানজেকশন আইডি (TrxID) লিখুন (ঐচ্ছিক)'
                    : 'Transaction ID (optional)'
                }
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2C59]/20"
              />

              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-[#C8102E] text-white font-bold text-sm hover:opacity-95 transition-opacity flex items-center justify-center gap-2"
              >
                <Heart className="w-4 h-4 fill-white" />
                {isBn
                  ? `৳${finalAmount} অনুদান নিশ্চিত করুন`
                  : `Confirm ৳${finalAmount} Donation`}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
