'use client';
import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useLanguage } from '@/context/LanguageContext';
import { IoGlobeOutline } from 'react-icons/io5';
import { FiChevronDown } from 'react-icons/fi';

interface LanguageSwitcherProps {
  textColor?: string;
}

export default function LanguageSwitcher({ textColor = "text-white" }: LanguageSwitcherProps) {
  const { lang, setLang } = useLanguage();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const changeLang = (next: 'en' | 'bn') => {
    setLang(next);
    setOpen(false);
    router.refresh();
  };

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className={`flex items-center gap-1 px-2 py-1 text-xs font-semibold ${textColor} transition-all cursor-pointer`}
      >
        <IoGlobeOutline size={14} className={textColor} />
        <span>{lang === 'bn' ? 'বাংলা' : 'English'}</span>
        <FiChevronDown size={12} className={`${textColor} transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="absolute right-0 mt-1.5 w-20 rounded-xl border border-gray-200 bg-white shadow-lg z-50 p-1">
          <button
            type="button"
            onClick={() => changeLang('en')}
            className={`flex w-full items-center justify-between px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${lang === 'en' ? 'bg-primary text-white font-bold' : 'text-gray-700 hover:bg-gray-100'
              }`}
          >
            <span>English</span>
            {lang === 'en' && <span>✓</span>}
          </button>
          <button
            type="button"
            onClick={() => changeLang('bn')}
            className={`flex w-full items-center justify-between px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${lang === 'bn' ? 'bg-primary text-white font-bold' : 'text-gray-700 hover:bg-gray-100'
              }`}
          >
            <span>বাংলা</span>
            {lang === 'bn' && <span>✓</span>}
          </button>
        </div>
      )}
    </div>
  );
}


