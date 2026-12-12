'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { FiBookOpen } from 'react-icons/fi';
import { useLanguage } from '@/context/LanguageContext';

const CLASS_LEVELS = [
  { value: 'Class 4', bn: '৪র্থ শ্রেণি', en: 'Class 4' },
  { value: 'Class 5', bn: '৫ম শ্রেণি', en: 'Class 5' },
  { value: 'Class 6', bn: '৬ষ্ঠ শ্রেণি', en: 'Class 6' },
  { value: 'Class 7', bn: '৭ম শ্রেণি', en: 'Class 7' },
  { value: 'Class 8', bn: '৮ম শ্রেণি', en: 'Class 8' },
  { value: 'Class 9-10 (SSC)', bn: '৯ম-১০ম (SSC)', en: 'Class 9-10 (SSC)' },
  { value: 'Class 11-12 (HSC)', bn: '১১শ-১২শ (HSC)', en: 'Class 11-12 (HSC)' },
  { value: 'Admission', bn: 'ভর্তি প্রস্তুতি', en: 'Admission' },
  { value: 'Job Preparation', bn: 'চাকরি প্রস্তুতি', en: 'Job Prep' },
];

export default function BookFilters() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { lang } = useLanguage();
  const isBn = lang === 'bn';

  const selectedClass = searchParams.get('classLevel') || '';
  const selectedAuthor = searchParams.get('author') || '';

  const updateParam = (key: string, val: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (val) {
      params.set(key, val);
    } else {
      params.delete(key);
    }
    router.push(`/products?${params.toString()}`);
  };

  return (
    <div className="space-y-3 border-t border-gray-100 pt-4">
      <div className="flex items-center gap-2 text-sm font-bold text-[#0F2C59]">
        <FiBookOpen className="text-[#C8102E]" size={15} />
        <span>{isBn ? 'বই ও শ্রেণি ফিল্টার' : 'Book & Class Filter'}</span>
      </div>

      <div className="space-y-2">
        <label className="block text-xs font-semibold text-gray-600">
          {isBn ? 'শ্রেণি / পর্যায়' : 'Class / Level'}
        </label>
        <select
          value={selectedClass}
          onChange={e => updateParam('classLevel', e.target.value)}
          className="w-full rounded-lg border border-gray-200 bg-gray-50 px-2.5 py-2 text-xs text-gray-800 outline-none focus:border-[#0F2C59]"
        >
          <option value="">
            {isBn ? 'সব শ্রেণি' : 'All Classes'}
          </option>
          {CLASS_LEVELS.map(cls => (
            <option key={cls.value} value={cls.value}>
              {isBn ? cls.bn : cls.en}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-1.5">
        <label className="block text-xs font-semibold text-gray-600">
          {isBn ? 'লেখক / প্রকাশনী' : 'Author / Publisher'}
        </label>
        <input
          type="text"
          value={selectedAuthor}
          onChange={e => updateParam('author', e.target.value)}
          placeholder={isBn ? 'লেখক বা প্রকাশনীর নাম...' : 'Author or publisher...'}
          className="w-full rounded-lg border border-gray-200 bg-gray-50 px-2.5 py-1.5 text-xs text-gray-800 outline-none focus:border-[#0F2C59]"
        />
      </div>
    </div>
  );
}
