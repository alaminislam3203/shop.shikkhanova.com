'use client';
import {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
} from 'react';
import { Lang, LANGUAGE_COOKIE } from '@/lib/language';
import { getDictionary } from '@/i18n';

interface LanguageContextType {
  lang: Lang;
  dict: any;
  setLang: (lang: Lang) => void;
}

const LanguageContext = createContext<LanguageContextType>({
  lang: 'en',
  dict: getDictionary('en'),
  setLang: () => {},
});

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>('en');

  useEffect(() => {
    const match = document.cookie.match(
      new RegExp(`${LANGUAGE_COOKIE}=([^;]+)`),
    );
    setLangState(match?.[1] === 'bn' ? 'bn' : 'en');
  }, []);

  const setLang = (next: Lang) => {
    document.cookie = `${LANGUAGE_COOKIE}=${next}; path=/; max-age=${60 * 60 * 24 * 365}`;
    setLangState(next);
  };

  const dict = getDictionary(lang);

  return (
    <LanguageContext.Provider value={{ lang, dict, setLang }}>
      {children}
    </LanguageContext.Provider>
  );
}

export const useLanguage = () => useContext(LanguageContext);

