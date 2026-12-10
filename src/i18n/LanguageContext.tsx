import { createContext, useContext, useLayoutEffect, useMemo, useState, type ReactNode } from 'react';
import english from './en.json';

export type Language = 'fr' | 'en';
export function translate(text: string, language: Language): string {
  return language === 'en' ? (english as Record<string, string>)[text] ?? text : text;
}
const LanguageContext = createContext({
  language: 'fr' as Language,
  locale: 'fr-FR',
  setLanguage: (_language: Language) => {},
  t: (text: string) => text,
  countryName: (iso2: string, fallback: string) => fallback || iso2,
});

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>('fr');
  useLayoutEffect(() => { document.documentElement.lang = language; }, [language]);
  const value = useMemo(() => {
    const names = new Intl.DisplayNames([language], { type: 'region' });
    return { language, setLanguage, locale: language === 'fr' ? 'fr-FR' : 'en-GB',
      t: (text: string) => translate(text, language),
      countryName: (iso2: string, fallback: string) => names.of(iso2) || fallback };
  }, [language]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}
export function useLanguage() { return useContext(LanguageContext); }
