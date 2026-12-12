import React from 'react';
import { BookOpen, FileText } from 'lucide-react';

const CLASS_OPTIONS = [
  'Class 4',
  'Class 5',
  'Class 6',
  'Class 7',
  'Class 8',
  'Class 9-10 (SSC)',
  'Class 11-12 (HSC)',
  'Admission',
  'Job Preparation',
  'General / Story',
];

const BINDING_OPTIONS = ['Paperback', 'Hardcover', 'Spiral', 'E-Book'];

export default function ProductBookSection({
  bookMeta = {},
  setBookMeta,
  productType = 'physical',
  setProductType,
  samplePdfUrl = '',
  setSamplePdfUrl,
  ebookUrl = '',
  setEbookUrl,
}) {
  const isBook = Boolean(bookMeta?.isBook);

  const updateField = (key, value) => {
    setBookMeta(prev => ({
      ...(prev || {}),
      [key]: value,
    }));
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-sm space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 flex items-center justify-center">
            <BookOpen className="w-4.5 h-4.5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              বই ও ই-বুক তথ্য (Book & Digital Info)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              লেখক, প্রকাশনী, ISBN, শ্রেণি ও &ldquo;একটু পড়ে দেখুন&rdquo; নমুনা PDF যোগ করুন
            </p>
          </div>
        </div>

        <label className="inline-flex items-center gap-2 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={isBook}
            onChange={e => updateField('isBook', e.target.checked)}
            className="w-4 h-4 accent-blue-600 rounded"
          />
          <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            বই হিসেবে চিহ্নিত করুন
          </span>
        </label>
      </div>

      {/* Product Type */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        {[
          { value: 'physical', label: 'প্রিন্টেড পণ্য / বই' },
          { value: 'ebook', label: 'ডিজিটাল ই-বুক (PDF)' },
          { value: 'both', label: 'প্রিন্টেড + ই-বুক কম্বো' },
        ].map(opt => (
          <button
            key={opt.value}
            type="button"
            onClick={() => setProductType(opt.value)}
            className={`px-3 py-2 rounded-xl border text-xs font-semibold transition text-left cursor-pointer ${
              productType === opt.value
                ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300'
                : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {(isBook || productType !== 'physical') && (
        <div className="space-y-4 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                লেখকের নাম (Author - English)
              </label>
              <input
                type="text"
                value={bookMeta?.author || ''}
                onChange={e => updateField('author', e.target.value)}
                placeholder="e.g. Humayun Ahmed"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                লেখকের নাম (বাংলায়)
              </label>
              <input
                type="text"
                value={bookMeta?.authorBn || ''}
                onChange={e => updateField('authorBn', e.target.value)}
                placeholder="যেমন: হুমায়ূন আহমেদ"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                প্রকাশনী (Publisher)
              </label>
              <input
                type="text"
                value={bookMeta?.publisher || ''}
                onChange={e => updateField('publisher', e.target.value)}
                placeholder="যেমন: শিক্ষানোভা পাবলিকেশন্স"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                ISBN নম্বর
              </label>
              <input
                type="text"
                value={bookMeta?.isbn || ''}
                onChange={e => updateField('isbn', e.target.value)}
                placeholder="978-984-XXXX-XX-X"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                শ্রেণি / পর্যায় (Class / Level)
              </label>
              <select
                value={bookMeta?.classLevel || ''}
                onChange={e => updateField('classLevel', e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm outline-none focus:border-blue-500"
              >
                <option value="">শ্রেণি নির্বাচন করুন</option>
                {CLASS_OPTIONS.map(c => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                বিষয় (Subject)
              </label>
              <input
                type="text"
                value={bookMeta?.subject || ''}
                onChange={e => updateField('subject', e.target.value)}
                placeholder="যেমন: পদার্থবিজ্ঞান, গণিত, বাংলা"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                সংস্করণ (Edition)
              </label>
              <input
                type="text"
                value={bookMeta?.edition || ''}
                onChange={e => updateField('edition', e.target.value)}
                placeholder="যেমন: ২০২৬ সংস্করণ"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm outline-none focus:border-blue-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  পৃষ্ঠা (Pages)
                </label>
                <input
                  type="number"
                  value={bookMeta?.pages || ''}
                  onChange={e => updateField('pages', e.target.value)}
                  placeholder="240"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  বাইন্ডিং
                </label>
                <select
                  value={bookMeta?.binding || ''}
                  onChange={e => updateField('binding', e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm outline-none focus:border-blue-500"
                >
                  <option value="">বাছাই করুন</option>
                  {BINDING_OPTIONS.map(b => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                <FileText className="w-3.5 h-3.5 text-blue-600" />
                একটু পড়ে দেখুন (Sample PDF URL)
              </label>
              <input
                type="url"
                value={samplePdfUrl}
                onChange={e => setSamplePdfUrl(e.target.value)}
                placeholder="https://.../sample-pages.pdf"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm outline-none focus:border-blue-500"
              />
            </div>

            {productType !== 'physical' && (
              <div>
                <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  <FileText className="w-3.5 h-3.5 text-emerald-600" />
                  পূর্ণাঙ্গ E-Book PDF URL (ডিজিটাল ডেলিভারি)
                </label>
                <input
                  type="url"
                  value={ebookUrl}
                  onChange={e => setEbookUrl(e.target.value)}
                  placeholder="https://.../full-ebook.pdf"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm outline-none focus:border-emerald-500"
                />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
